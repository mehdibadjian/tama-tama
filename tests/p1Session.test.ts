import { describe, expect, test } from 'vitest';
import { P1_CURRICULUM_DATA } from '../lib/p1-curriculum-data';
import type { P1QuestionItem } from '../lib/p1-curriculum-types';
import {
  CHALLENGE_MIN_ANSWERS,
  MAX_TRIES,
  advanceRun,
  answerRun,
  buildSession,
  coinsToPay,
  answeredSoFar,
  isRunDone,
  prepareQuestion,
  skipRun,
  seededRng,
  starsForAccuracy,
  startRun,
  summariseRun,
  topicLevel,
} from '../lib/p1-session';
import { coinsPaidOn, foldPartialSession, foldSession } from '../lib/p1-progress';
import { heardTarget, writingPassed } from '../lib/p1-curriculum-logic';

const math = P1_CURRICULUM_DATA.find(t => t.id === 'sg_p1_math')!;
const allQuestions = (): P1QuestionItem[] => P1_CURRICULUM_DATA.flatMap(t => t.questions);
const answerOf = (q: P1QuestionItem) => q.payload.multipleChoice!.options[q.payload.multipleChoice!.correctIndex];

describe('No fixed answer position to learn', () => {
  test('the same question lands its answer in different positions across plays', () => {
    const q = allQuestions().find(x => x.payload.multipleChoice)!;
    const rng = seededRng(1);
    const positions = new Set<number>();
    for (let i = 0; i < 40; i++) {
      const played = prepareQuestion(q, rng);
      expect(answerOf(played)).toBe(answerOf(q)); // the answer itself never changes
      positions.add(played.payload.multipleChoice!.correctIndex);
    }
    expect(positions.size).toBe(4);
  });

  test('number bond options are reshuffled too', () => {
    const q = math.questions.find(x => x.payload.numberBond)!;
    const rng = seededRng(2);
    const orders = new Set(Array.from({ length: 20 }, () => prepareQuestion(q, rng).payload.numberBond!.options.join(',')));
    expect(orders.size).toBeGreaterThan(1);
  });
});

describe('Every replay brings new questions', () => {
  test('three plays in one day see 3 × 10 different questions in every track', () => {
    for (const track of P1_CURRICULUM_DATA) {
      let seen: string[] = [];
      const ids: string[] = [];
      for (let play = 0; play < 3; play++) {
        const s = buildSession(track, { rng: seededRng(play + 10), avoidIds: seen });
        expect(s).toHaveLength(track.sessionSize);
        ids.push(...s.map(q => q.id));
        seen = [...s.map(q => q.id), ...seen];
      }
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  test('a track cycles through its whole level-1 bank before anything repeats', () => {
    const track = P1_CURRICULUM_DATA.find(t => t.id === 'sg_p1_pal')!;
    const bank = track.questions.filter(q => (q.level ?? 1) === 1).length;
    let seen: string[] = [];
    const ids: string[] = [];
    for (let play = 0; ids.length + track.sessionSize <= bank; play++) {
      const s = buildSession(track, { rng: seededRng(play), avoidIds: seen });
      ids.push(...s.map(q => q.id));
      seen = [...s.map(q => q.id), ...seen];
    }
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('once the bank runs out, the questions seen longest ago come back first', () => {
    const track = P1_CURRICULUM_DATA.find(t => t.id === 'sg_p1_pal')!;
    const topic = track.topics[0];
    const inTopic = track.questions.filter(q => q.topic === topic && (q.level ?? 1) === 1).map(q => q.id);
    const seen = [...inTopic]; // newest first: the last id was seen longest ago
    const s = buildSession(track, { topic, size: 2, rng: seededRng(3), avoidIds: seen });
    expect(s.map(q => q.id).sort()).toEqual(inTopic.slice(-2).sort());
  });

  test('mixed practice spreads across topics', () => {
    const s = buildSession(math, { rng: seededRng(4) });
    expect(new Set(s.map(q => q.topic)).size).toBe(math.topics.length);
  });
});

describe('Tapping every option is never a way through', () => {
  const qs = buildSession(math, { rng: seededRng(5), size: 3 });

  test('two misses reveal the answer and the question comes back at the end', () => {
    let run = startRun(qs);
    for (let i = 0; i < MAX_TRIES; i++) run = answerRun(run, false);
    expect(run.phase).toBe('revealed');
    run = answerRun(run, true); // tapping after the reveal does nothing
    expect(run.phase).toBe('revealed');
    run = advanceRun(run, seededRng(6));
    expect(run.queue).toHaveLength(3);
    expect(run.queue[2].id).toBe(qs[0].id);
    expect(run.requeuedIds).toContain(qs[0].id);
  });

  test('a miss then a correct answer is not a first-try answer', () => {
    let run = startRun(qs);
    run = answerRun(run, false);
    run = answerRun(run, true);
    expect(run.phase).toBe('solved');
    expect(run.firstTryIds).toHaveLength(0);
  });

  test('guessing through every question earns zero stars', () => {
    let run = startRun(qs);
    while (!isRunDone(run)) {
      run = answerRun(run, false);
      run = answerRun(run, run.phase === 'answering'); // second try right, or revealed
      run = advanceRun(run, seededRng(7));
    }
    const result = summariseRun(run, null, 0);
    expect(result.firstTry).toBe(0);
    expect(result.stars).toBe(0);
    expect(result.wrongTaps).toBeGreaterThanOrEqual(3);
  });

  test('a revealed question comes back only once, so a session always ends', () => {
    let run = startRun(qs.slice(0, 1));
    let steps = 0;
    while (!isRunDone(run) && steps++ < 10) {
      run = answerRun(answerRun(run, false), false);
      run = advanceRun(run, seededRng(8));
    }
    expect(isRunDone(run)).toBe(true);
    expect(steps).toBe(2);
  });

  test('stars follow first-try accuracy', () => {
    expect(starsForAccuracy(10, 10)).toBe(3);
    expect(starsForAccuracy(9, 10)).toBe(3);
    expect(starsForAccuracy(7, 10)).toBe(2);
    expect(starsForAccuracy(5, 10)).toBe(1);
    expect(starsForAccuracy(4, 10)).toBe(0);
    expect(starsForAccuracy(0, 0)).toBe(0);
  });
});

describe('Quitting and skipping are not escape hatches', () => {
  const today = '2026-12-13';
  const qs = () => buildSession(math, { rng: seededRng(9), size: 4 });

  test('leaving after a miss still records the miss and marks the question as seen', () => {
    const run = answerRun(answerRun(startRun(qs()), false), false); // revealed
    const missed = run.queue[0];
    expect(answeredSoFar(run)).toEqual([missed.id]);
    const record = foldPartialSession(
      undefined,
      { at: 1, topic: null, total: 1, firstTry: 0, wrongTaps: 2, stars: 3 },
      [{ id: missed.id, topic: missed.topic, firstTry: false }],
      today,
    )!;
    expect(record.recentQuestionIds).toContain(missed.id);
    expect(record.topicStats?.[missed.topic]).toMatchObject({ seen: 1, firstTry: 0 });
    expect(record.history?.[0]).toMatchObject({ wrongTaps: 2, stars: 0 }); // parent sees it; no stars
    expect(record.count).toBe(0);
    expect(record.starsEarned).toBe(0);
    expect(record.coinsPaidToday ?? 0).toBe(0);
  });

  test('leaving before answering anything records nothing', () => {
    expect(foldPartialSession(undefined, { at: 1, topic: null, total: 0, firstTry: 0, wrongTaps: 0, stars: 0 }, [], today))
      .toBeUndefined();
  });

  test('a device skip on an untouched question drops it from scoring', () => {
    const run = skipRun(startRun(qs()));
    expect(run.total).toBe(3);
    expect(run.queue).toHaveLength(3);
    expect(run.skippedIds).toHaveLength(1);
  });

  test('skipping after a miss keeps the miss counted', () => {
    const run = skipRun(answerRun(startRun(qs()), false));
    expect(run.total).toBe(4);
    expect(run.missedIds).toHaveLength(1);
    expect(run.skippedIds).toHaveLength(0);
  });
});

describe('Replaying cannot farm coins', () => {
  const result = (stars: number, at = 1) => ({ at, topic: null, total: 10, firstTry: 9, wrongTaps: 1, stars });

  test('coins are capped at 3 per track per day', () => {
    expect(coinsToPay(3, 0)).toBe(3);
    expect(coinsToPay(3, 3)).toBe(0);
    expect(coinsToPay(3, 1)).toBe(2);
    expect(coinsToPay(0, 0)).toBe(0);
  });

  test('the record tracks coins paid today and resets the next day', () => {
    let rec = foldSession(undefined, result(2), [], 2, '2026-12-13');
    rec = foldSession(rec, result(3), [], coinsToPay(3, coinsPaidOn(rec, '2026-12-13')), '2026-12-13');
    expect(coinsPaidOn(rec, '2026-12-13')).toBe(3);
    expect(coinsPaidOn(rec, '2026-12-14')).toBe(0);
    expect(rec.history).toHaveLength(2);
    expect(rec.starsEarned).toBe(3);
  });
});

describe('Patient first, then pushed harder', () => {
  test('a topic starts at level 1 and unlocks challenge only after consistent first-try answers', () => {
    expect(topicLevel(undefined)).toBe(1);
    expect(topicLevel({ seen: 5, firstTry: 5, recent: [1, 1, 1, 1, 1] })).toBe(1);
    expect(topicLevel({ seen: 6, firstTry: 6, recent: Array(CHALLENGE_MIN_ANSWERS).fill(1) })).toBe(2);
    expect(topicLevel({ seen: 10, firstTry: 6, recent: [1, 0, 1, 0, 1, 1, 0, 1, 1, 0] })).toBe(1);
  });

  test('level-1 topics never draw challenge questions; level-2 topics draw them first', () => {
    const easy = buildSession(math, { rng: seededRng(9), size: 40 });
    expect(easy.every(q => (q.level ?? 1) === 1)).toBe(true);
    const topic = 'Groups & sharing';
    const hard = buildSession(math, { topic, rng: seededRng(9), size: 6, levelFor: () => 2 });
    expect(hard.every(q => q.level === 2)).toBe(true);
  });

  test('the recent window drives the level, so a strong week unlocks challenge', () => {
    const seen = Array.from({ length: 8 }, (_, i) => ({ id: `q${i}`, topic: 'T', firstTry: true }));
    const rec = foldSession(undefined, result10(), seen, 0, '2026-12-13');
    expect(topicLevel(rec.topicStats!.T)).toBe(2);
  });

  test('every track offers challenge questions to push a fast learner', () => {
    for (const track of P1_CURRICULUM_DATA.filter(t => t.id !== 'sg_p1_english' && t.id !== 'sg_p1_pal')) {
      expect(track.questions.some(q => q.level === 2)).toBe(true);
    }
  });
});

function result10() {
  return { at: 1, topic: null, total: 8, firstTry: 8, wrongTaps: 0, stars: 3 };
}

describe('Speaking and writing checks', () => {
  test('speech is accepted when the target phrase is heard, even inside a longer sentence', () => {
    expect(heardTarget(['老师好'], '老师好')).toBe(true);
    expect(heardTarget(['老师，好！'], '老师好')).toBe(true);
    expect(heardTarget(['嗯老师好呀'], '老师好')).toBe(true);
    expect(heardTarget(['我喜欢吃鸡饭'], '我喜欢吃鸡饭')).toBe(true);
    expect(heardTarget(['再见'], '老师好')).toBe(false);
    expect(heardTarget([''], '谢谢')).toBe(false);
  });

  test('writing passes with a few slips but not with many', () => {
    expect(writingPassed(0, 3)).toBe(true);
    expect(writingPassed(2, 3)).toBe(true);
    expect(writingPassed(5, 3)).toBe(false);
    expect(writingPassed(4, 12)).toBe(true);
  });
});
