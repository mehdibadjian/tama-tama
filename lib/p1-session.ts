import type { P1ActivityTrack, P1QuestionItem, P1SessionResult, P1TopicStat } from './p1-curriculum-types';

// How a P1 session is drawn and played, kept pure so the anti-guessing rules
// are unit-tested rather than living inside a React component.
//
// The rules, and the shortcut each one closes:
//   • Options are reshuffled every session  → "the answer is always the 2nd card"
//   • A session draws from a bank, preferring
//     questions not seen recently           → memorising a fixed sequence on "Again"
//   • Two tries per question, then the answer
//     is shown and the question comes back
//     at the end of the session              → tapping every card until one is right
//   • A short lock after each wrong answer   → rapid-fire tapping
//   • Stars and coins come from FIRST-TRY
//     answers only, and coins are capped per
//     track per day                          → finishing = full reward, replay farming

export const MAX_TRIES = 2;
export const WRONG_COOLDOWN_MS = 1200;
/**
 * How many seen question ids a track remembers. Larger than any bank, so a
 * child cycles through every question in a track before anything repeats.
 */
export const RECENT_MEMORY = 400;

export type Rng = () => number;

// ── Adaptive level ───────────────────────────────────────────────────────────
// Patient by default: everyone starts on Primary 1 core questions. A child who
// is answering a topic right first time, again and again, is pushed on to the
// challenge questions (P1 stretch / P2 preview) for that topic.

/** How many recent answers per topic are remembered for the level decision. */
export const TOPIC_RECENT_WINDOW = 10;
/** Recent answers needed before challenge can unlock. */
export const CHALLENGE_MIN_ANSWERS = 6;
/** Share of those right on the first try needed to unlock challenge. */
export const CHALLENGE_ACCURACY = 0.85;

export type TopicLevel = 1 | 2;

export function topicLevel(stat: P1TopicStat | undefined): TopicLevel {
  const recent = stat?.recent ?? [];
  if (recent.length < CHALLENGE_MIN_ANSWERS) return 1;
  const right = recent.reduce((a, b) => a + b, 0);
  return right / recent.length >= CHALLENGE_ACCURACY ? 2 : 1;
}

/** Small deterministic PRNG (mulberry32) for generated content and tests. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWith<T>(arr: readonly T[], rng: Rng = Math.random): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * A playable copy of a question: multiple-choice options and number-bond
 * options in a fresh order, with the correct index remapped to match.
 */
export function prepareQuestion(q: P1QuestionItem, rng: Rng = Math.random): P1QuestionItem {
  const { multipleChoice, numberBond } = q.payload;
  const payload = { ...q.payload };

  if (multipleChoice) {
    const order = shuffleWith(multipleChoice.options.map((_, i) => i), rng);
    payload.multipleChoice = {
      ...multipleChoice,
      options: order.map(i => multipleChoice.options[i]),
      correctIndex: order.indexOf(multipleChoice.correctIndex),
    };
  }
  if (numberBond) {
    payload.numberBond = { ...numberBond, options: shuffleWith(numberBond.options, rng) };
  }
  return { ...q, payload };
}

export interface SessionOptions {
  /** Restrict to one topic; null or omitted = mixed practice across all topics. */
  topic?: string | null;
  rng?: Rng;
  /**
   * Ids already seen, newest first. Unseen questions are always drawn first;
   * once a topic runs out, the ones seen longest ago come back first.
   */
  avoidIds?: readonly string[];
  size?: number;
  /** Level per topic (see `topicLevel`). Level-1 topics never see challenge questions. */
  levelFor?: (topic: string) => TopicLevel;
  /** Skip questions this device cannot play (e.g. speaking without a microphone). */
  include?: (q: P1QuestionItem) => boolean;
}

/**
 * Draw a session: balanced round-robin across topics, fresh questions first,
 * every question prepared with shuffled options.
 */
export function buildSession(track: P1ActivityTrack, opts: SessionOptions = {}): P1QuestionItem[] {
  const rng = opts.rng ?? Math.random;
  const size = opts.size ?? track.sessionSize;
  const seenRank = new Map<string, number>();
  (opts.avoidIds ?? []).forEach((id, i) => { if (!seenRank.has(id)) seenRank.set(id, i); });
  const levelFor = opts.levelFor ?? (() => 1 as TopicLevel);
  const include = opts.include ?? (() => true);
  const pool = track.questions.filter(
    q =>
      (!opts.topic || q.topic === opts.topic) &&
      (q.level ?? 1) <= levelFor(q.topic) &&
      include(q),
  );

  const byTopic = new Map<string, P1QuestionItem[]>();
  for (const q of pool) {
    if (!byTopic.has(q.topic)) byTopic.set(q.topic, []);
    byTopic.get(q.topic)!.push(q);
  }

  const topics = shuffleWith([...byTopic.values()], rng);
  // Never-seen questions per topic, in random order — challenge ones first
  // when the topic is at challenge level, to push a fast learner on.
  const fresh = topics.map(qs => {
    const unseen = shuffleWith(qs.filter(q => !seenRank.has(q.id)), rng);
    if (levelFor(qs[0].topic) < 2) return unseen;
    return [...unseen.filter(q => q.level === 2), ...unseen.filter(q => q.level !== 2)];
  });
  // Seen questions, the one seen longest ago first (higher rank = older).
  const stale = topics.map(qs =>
    qs.filter(q => seenRank.has(q.id)).sort((x, y) => seenRank.get(y.id)! - seenRank.get(x.id)!),
  );

  // Round-robin across topics so a session stays balanced, but only fall back
  // to a seen question once no topic has anything new left.
  const picked: P1QuestionItem[] = [];
  for (const lanes of [fresh, stale]) {
    while (picked.length < size && lanes.some(l => l.length > 0)) {
      for (const lane of lanes) {
        const q = lane.shift();
        if (q) picked.push(q);
        if (picked.length >= size) break;
      }
    }
  }

  return shuffleWith(picked, rng).map(q => prepareQuestion(q, rng));
}

// ── Play-through state ───────────────────────────────────────────────────────

export type RunPhase = 'answering' | 'solved' | 'revealed';

export interface RunState {
  queue: P1QuestionItem[];  // queue[0] is on screen
  total: number;            // distinct questions in the session
  tries: number;            // wrong answers on the current appearance
  phase: RunPhase;
  firstTryIds: string[];    // right on the very first try
  missedIds: string[];      // wrong on the first appearance
  requeuedIds: string[];    // came back at the end after being revealed
  skippedIds: string[];     // dropped because the device could not run them
  wrongTaps: number;
  appearance: number;       // bumps on every new question, for React keys
}

export function startRun(questions: P1QuestionItem[]): RunState {
  return {
    queue: questions,
    total: questions.length,
    tries: 0,
    phase: 'answering',
    firstTryIds: [],
    missedIds: [],
    requeuedIds: [],
    skippedIds: [],
    wrongTaps: 0,
    appearance: 0,
  };
}

export function answerRun(state: RunState, correct: boolean): RunState {
  const q = state.queue[0];
  if (!q || state.phase !== 'answering') return state;
  const firstAppearance = !state.requeuedIds.includes(q.id);

  if (correct) {
    const clean = firstAppearance && state.tries === 0;
    return {
      ...state,
      phase: 'solved',
      firstTryIds: clean ? [...state.firstTryIds, q.id] : state.firstTryIds,
    };
  }

  const tries = state.tries + 1;
  return {
    ...state,
    tries,
    wrongTaps: state.wrongTaps + 1,
    missedIds: firstAppearance && !state.missedIds.includes(q.id) ? [...state.missedIds, q.id] : state.missedIds,
    phase: tries >= MAX_TRIES ? 'revealed' : 'answering',
  };
}

/** Move on. A revealed question returns once at the end, reshuffled. */
export function advanceRun(state: RunState, rng: Rng = Math.random): RunState {
  const [q, ...rest] = state.queue;
  if (!q || state.phase === 'answering') return state;

  const comeBack = state.phase === 'revealed' && !state.requeuedIds.includes(q.id);
  return {
    ...state,
    queue: comeBack ? [...rest, prepareQuestion(q, rng)] : rest,
    requeuedIds: comeBack ? [...state.requeuedIds, q.id] : state.requeuedIds,
    tries: 0,
    phase: 'answering',
    appearance: state.appearance + 1,
  };
}

/**
 * Drop the question on screen because the device cannot run it (no
 * microphone, stroke data failed to load). An untouched question leaves the
 * session and is not scored; one already missed stays counted as missed, so
 * skipping can never wipe out a wrong answer.
 */
export function skipRun(state: RunState): RunState {
  const [q, ...rest] = state.queue;
  if (!q || state.phase !== 'answering') return state;
  const untouched = state.tries === 0 && !state.requeuedIds.includes(q.id) && !state.missedIds.includes(q.id);
  return {
    ...state,
    queue: rest,
    total: untouched ? state.total - 1 : state.total,
    skippedIds: untouched ? [...state.skippedIds, q.id] : state.skippedIds,
    tries: 0,
    phase: 'answering',
    appearance: state.appearance + 1,
  };
}

/**
 * Questions the child has actually answered so far (right or wrong), for
 * saving a session she leaves early.
 */
export function answeredSoFar(state: RunState): string[] {
  return [...state.firstTryIds, ...state.missedIds];
}

export function isRunDone(state: RunState): boolean {
  return state.queue.length === 0;
}

/**
 * Stars from first-try accuracy. Zero is possible: finishing by guessing is
 * not a win. Nothing is ever taken away either — zero simply earns nothing.
 */
export function starsForAccuracy(firstTry: number, total: number): number {
  if (total <= 0) return 0;
  const ratio = firstTry / total;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.7) return 2;
  if (ratio >= 0.5) return 1;
  return 0;
}

/** Star Coins a session pays: stars, minus what this track already paid today. */
export function coinsToPay(stars: number, alreadyPaidToday: number): number {
  return Math.max(0, stars - Math.max(0, alreadyPaidToday));
}

export function summariseRun(state: RunState, topic: string | null, now: number): P1SessionResult {
  const firstTry = state.firstTryIds.length;
  return {
    at: now,
    topic,
    total: state.total,
    firstTry,
    wrongTaps: state.wrongTaps,
    stars: starsForAccuracy(firstTry, state.total),
  };
}
