import type { P1SessionResult, P1TrackRecord, P1UserProgress } from './p1-curriculum-types';
import { RECENT_MEMORY, TOPIC_RECENT_WINDOW } from './p1-session';
import { readStore, subscribeStore, writeStore } from './local-store';

export const P1_PROGRESS_KEY = 'tama-tama-p1-progress';

export const EMPTY_P1_PROGRESS: P1UserProgress = {
  completedActivityIds: {},
  dailyStreak: 0,
  lastActiveDate: '',
};

/** Local YYYY-MM-DD — the child's day, not UTC. */
export function todayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function dayDifference(from: string, to: string): number {
  const a = new Date(`${from}T00:00:00`);
  const b = new Date(`${to}T00:00:00`);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

/** +1 if the child played yesterday, reset to 1 after a skipped day, unchanged same-day. */
export function nextStreak(prevStreak: number, lastActiveDate: string, today: string): number {
  if (!lastActiveDate) return 1;
  if (lastActiveDate === today) return Math.max(prevStreak, 1);
  return dayDifference(lastActiveDate, today) === 1 ? prevStreak + 1 : 1;
}

export function getP1Progress(): P1UserProgress {
  return readStore<P1UserProgress>(
    P1_PROGRESS_KEY,
    parsed => ({ ...EMPTY_P1_PROGRESS, ...(parsed as P1UserProgress) }),
    EMPTY_P1_PROGRESS,
  );
}

export function saveP1Progress(progress: P1UserProgress): void {
  writeStore(P1_PROGRESS_KEY, progress);
}

export function subscribeP1Progress(listener: () => void): () => void {
  return subscribeStore(P1_PROGRESS_KEY, listener);
}

export interface SeenQuestion {
  id: string;
  topic: string;
  firstTry: boolean;
}

export const HISTORY_LIMIT = 20;

/**
 * Pure: fold one finished session into a track record. Keeps the best stars,
 * the play count, a capped history, per-topic first-try stats, the recently
 * seen question ids, and how many Star Coins this track has paid today.
 */
export function foldSession(
  previous: P1TrackRecord | undefined,
  result: P1SessionResult,
  seen: SeenQuestion[],
  coinsPaid: number,
  today: string,
): P1TrackRecord {
  const prev: P1TrackRecord = previous ?? { count: 0, starsEarned: 0, lastPlayedTimestamp: 0 };

  const topicStats = { ...(prev.topicStats ?? {}) };
  for (const q of seen) {
    const stat = topicStats[q.topic] ?? { seen: 0, firstTry: 0 };
    topicStats[q.topic] = {
      seen: stat.seen + 1,
      firstTry: stat.firstTry + (q.firstTry ? 1 : 0),
      recent: [q.firstTry ? 1 : 0, ...(stat.recent ?? [])].slice(0, TOPIC_RECENT_WINDOW),
    };
  }

  const seenIds = seen.map(q => q.id);
  const recent = [...seenIds, ...(prev.recentQuestionIds ?? []).filter(id => !seenIds.includes(id))];

  const sameDay = prev.coinsDay === today;
  return {
    count: prev.count + 1,
    starsEarned: Math.max(prev.starsEarned, result.stars),
    lastPlayedTimestamp: result.at,
    history: [result, ...(prev.history ?? [])].slice(0, HISTORY_LIMIT),
    topicStats,
    recentQuestionIds: recent.slice(0, RECENT_MEMORY),
    coinsDay: today,
    coinsPaidToday: (sameDay ? prev.coinsPaidToday ?? 0 : 0) + coinsPaid,
  };
}

/**
 * Pure: fold a session the child left part-way. Answered questions still
 * count — misses included — and are remembered as seen, so quitting after a
 * bad answer cannot bring the same question back as "new". No stars or coins,
 * and the play count does not change; the parent still sees the attempt.
 */
export function foldPartialSession(
  previous: P1TrackRecord | undefined,
  result: P1SessionResult,
  seen: SeenQuestion[],
  today: string,
): P1TrackRecord | undefined {
  if (seen.length === 0) return previous;
  const folded = foldSession(previous, { ...result, stars: 0 }, seen, 0, today);
  const prev = previous ?? { count: 0, starsEarned: 0, lastPlayedTimestamp: 0 };
  return {
    ...folded,
    count: prev.count,
    starsEarned: prev.starsEarned,
    coinsDay: prev.coinsDay,
    coinsPaidToday: prev.coinsPaidToday,
  };
}

export function recordPartialSession(
  trackId: string,
  result: P1SessionResult,
  seen: SeenQuestion[],
  now: Date = new Date(),
): void {
  if (seen.length === 0) return;
  const progress = getP1Progress();
  const record = foldPartialSession(progress.completedActivityIds[trackId], result, seen, todayKey(now));
  if (!record) return;
  saveP1Progress({
    ...progress,
    completedActivityIds: { ...progress.completedActivityIds, [trackId]: record },
  });
}

/** Star Coins this track has already paid on `today`. */
export function coinsPaidOn(record: P1TrackRecord | undefined, today: string): number {
  return record && record.coinsDay === today ? record.coinsPaidToday ?? 0 : 0;
}

/** Called when a track session is finished; persists and returns the new progress. */
export function recordTrackCompletion(
  trackId: string,
  result: P1SessionResult,
  seen: SeenQuestion[],
  coinsPaid: number,
  now: Date = new Date(),
): P1UserProgress {
  const progress = getP1Progress();
  const today = todayKey(now);

  const next: P1UserProgress = {
    completedActivityIds: {
      ...progress.completedActivityIds,
      [trackId]: foldSession(progress.completedActivityIds[trackId], result, seen, coinsPaid, today),
    },
    dailyStreak: nextStreak(progress.dailyStreak, progress.lastActiveDate, today),
    lastActiveDate: today,
  };

  saveP1Progress(next);
  return next;
}
