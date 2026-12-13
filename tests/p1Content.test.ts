import { describe, expect, test } from 'vitest';
import { P1_CURRICULUM_DATA } from '../lib/p1-curriculum-data';
import { BAG_ITEM_EMOJI } from '../lib/p1-bag-items';

describe('P1 content banks are complete and well-formed', () => {
  test('question ids are unique across all tracks', () => {
    const ids = P1_CURRICULUM_DATA.flatMap(t => t.questions.map(q => q.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const track of P1_CURRICULUM_DATA) {
    describe(track.title, () => {
      test('every topic has a Teacher Tama lesson and every question belongs to a listed topic', () => {
        for (const topic of track.topics) {
          const l = track.lessons.find(x => x.topic === topic);
          expect(l, `lesson for ${topic}`).toBeDefined();
          expect(l!.steps.length).toBeGreaterThanOrEqual(3);
        }
        for (const q of track.questions) expect(track.topics).toContain(q.topic);
      });

      test('the level-1 bank holds at least three full sessions, and each topic six questions', () => {
        const core = track.questions.filter(q => (q.level ?? 1) === 1);
        expect(core.length).toBeGreaterThanOrEqual(track.sessionSize * 3);
        for (const topic of track.topics) {
          expect(core.filter(q => q.topic === topic).length, topic).toBeGreaterThanOrEqual(6);
        }
      });

      test('every multiple-choice question has 4 distinct options and an explanation', () => {
        for (const q of track.questions) {
          const m = q.payload.multipleChoice;
          if (!m) continue;
          expect(m.options, q.id).toHaveLength(4);
          expect(new Set(m.options).size, q.id).toBe(4);
          expect(m.options[m.correctIndex], q.id).toBeTruthy();
          expect(m.explanation, q.id).toBeTruthy();
        }
      });

      test('every question has exactly one kind of answer to give', () => {
        for (const q of track.questions) {
          const kinds = Object.values(q.payload).filter(Boolean);
          expect(kinds, q.id).toHaveLength(1);
        }
      });
    });
  }

  test('no number answer or option in Math is negative', () => {
    const math = P1_CURRICULUM_DATA.find(t => t.subject === 'mathematics')!;
    for (const q of math.questions) {
      for (const o of q.payload.multipleChoice?.options ?? []) {
        expect(o.startsWith('-'), `${q.id}: ${o}`).toBe(false);
      }
    }
  });

  test('bag items all have a picture, and the prompt says how many to pack', () => {
    for (const q of P1_CURRICULUM_DATA.flatMap(t => t.questions)) {
      const b = q.payload.bagPacker;
      if (!b) continue;
      for (const item of [...b.validItems, ...b.decoyItems]) expect(BAG_ITEM_EMOJI[item], item).toBeDefined();
      expect(q.prompt).toContain(String(b.validItems.length));
    }
  });

  test('every topic has a picture, for a child who cannot read its name yet', () => {
    for (const t of P1_CURRICULUM_DATA) {
      for (const topic of t.topics) expect(t.topicIcons?.[topic], `${t.id}: ${topic}`).toBeTruthy();
    }
  });

  test('every Mandarin prompt is introduced in English, for a child who does not speak Chinese at home', () => {
    for (const q of P1_CURRICULUM_DATA.flatMap(t => t.questions)) {
      if (q.audioLang !== 'zh-CN') continue;
      expect(q.audioIntro, q.id).toBeTruthy();
      expect(/[\u4e00-\u9fff]/.test(q.audioIntro!), `${q.id} intro should be English`).toBe(false);
    }
  });

  test('the writing lesson demonstrates real stroke order before any writing question', () => {
    const chinese = P1_CURRICULUM_DATA.find(t => t.subject === 'chinese')!;
    const writeTopic = chinese.questions.find(q => q.payload.writeHanzi)!.topic;
    const lesson = chinese.lessons.find(l => l.topic === writeTopic)!;
    const demos = lesson.steps.filter(st => st.visual?.kind === 'strokeOrder');
    expect(demos.length).toBeGreaterThanOrEqual(3);
  });

  test('level-1 writing traces over an outline; only challenge writing hides it', () => {
    for (const q of P1_CURRICULUM_DATA.flatMap(t => t.questions)) {
      const w = q.payload.writeHanzi;
      if (!w) continue;
      expect(w.outline === false, q.id).toBe(q.level === 2);
      expect(w.pinyin && w.meaning, q.id).toBeTruthy();
    }
  });

  test('times-table rhymes drop 得 once the product reaches ten (二五一十, 三四十二)', () => {
    const rhymes = P1_CURRICULUM_DATA.flatMap(t => t.questions).filter(q => q.prompt.startsWith('乘法口诀'));
    expect(rhymes.length).toBeGreaterThan(0);
    for (const q of rhymes) {
      const explain = q.payload.multipleChoice!.explanation!;
      const [, product] = explain.match(/= (\d+)\.$/)!;
      expect(explain.includes('得'), q.id).toBe(Number(product) < 10);
    }
  });

  test('Chinese track covers writing and speaking, with Mandarin audio', () => {
    const chinese = P1_CURRICULUM_DATA.find(t => t.subject === 'chinese')!;
    const write = chinese.questions.filter(q => q.payload.writeHanzi);
    const speak = chinese.questions.filter(q => q.payload.speak);
    expect(write.length).toBeGreaterThanOrEqual(20);
    expect(speak.length).toBeGreaterThanOrEqual(12);
    for (const q of write) expect([...q.payload.writeHanzi!.char]).toHaveLength(1);
    for (const q of [...write, ...speak]) expect(q.audioLang).toBe('zh-CN');
  });
});
