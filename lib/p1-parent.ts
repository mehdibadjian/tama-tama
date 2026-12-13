import type { P1ActivityTrack, P1UserProgress, P1Subject } from './p1-curriculum-types';
import { dayDifference, todayKey } from './p1-progress';
import { topicLevel } from './p1-session';

// Read-only reporting for the Parent Dashboard. Nothing here writes to storage,
// so a parent can see what their child actually did without touching it.

export interface P1TrackSummaryRow {
  trackId: string;
  title: string;
  icon: string;
  subject: P1Subject;
  stars: number;       // best stars earned, 0-3
  plays: number;       // how many times the track was finished
  questionCount: number;
  lastPlayed: string;  // "Today" | "Yesterday" | "18 Oct 2026" | "Not yet"
  /** First-try accuracy over the last few sessions, 0-100, or null if never played. */
  recentAccuracy: number | null;
  /** Average wrong taps per question recently — a high number suggests guessing. */
  wrongTapsPerQuestion: number | null;
  /** Practised topics with the lowest first-try accuracy (below 70%), weakest first. */
  weakTopics: string[];
  /** Topics where the child has moved on to challenge (P2 preview) questions. */
  challengeTopics: string[];
}

/** Sessions that count as "recent" for the parent's accuracy figure. */
export const RECENT_SESSIONS = 5;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Local YYYY-MM-DD for a stored timestamp, matching the streak key format. */
export function dateKeyFrom(timestamp: number): string {
  if (!timestamp) return '';
  return todayKey(new Date(timestamp));
}

/** Dates a parent can read at a glance; a clock ahead of today never reads backwards. */
export function describePlayedOn(dateKey: string, today: string): string {
  if (!dateKey) return 'Not yet';
  const age = dayDifference(dateKey, today);
  if (age <= 0) return 'Today';
  if (age === 1) return 'Yesterday';
  const [y, m, d] = dateKey.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** One row per track, in syllabus order, whether or not it has been played. */
export function p1ParentSummary(
  progress: P1UserProgress,
  tracks: P1ActivityTrack[],
  today: string,
): P1TrackSummaryRow[] {
  return tracks.map(track => {
    const record = progress.completedActivityIds[track.id];
    return {
      trackId: track.id,
      title: track.title,
      icon: track.icon,
      subject: track.subject,
      stars: record?.starsEarned ?? 0,
      plays: record?.count ?? 0,
      questionCount: track.questions.length,
      lastPlayed: describePlayedOn(dateKeyFrom(record?.lastPlayedTimestamp ?? 0), today),
      ...accuracyFor(track, record),
    };
  });
}

function accuracyFor(track: P1ActivityTrack, record: P1UserProgress['completedActivityIds'][string] | undefined) {
  const recent = (record?.history ?? []).slice(0, RECENT_SESSIONS);
  const total = recent.reduce((s, r) => s + r.total, 0);
  const firstTry = recent.reduce((s, r) => s + r.firstTry, 0);
  const wrong = recent.reduce((s, r) => s + r.wrongTaps, 0);
  const stats = record?.topicStats ?? {};

  const weakTopics = track.topics
    .filter(t => (stats[t]?.seen ?? 0) >= 3)
    .map(t => ({ t, pct: stats[t].firstTry / stats[t].seen }))
    .filter(x => x.pct < 0.7)
    .sort((a, b) => a.pct - b.pct)
    .map(x => x.t);

  return {
    recentAccuracy: total > 0 ? Math.round((firstTry / total) * 100) : null,
    wrongTapsPerQuestion: total > 0 ? Math.round((wrong / total) * 10) / 10 : null,
    weakTopics,
    challengeTopics: track.topics.filter(t => topicLevel(stats[t]) === 2),
  };
}
