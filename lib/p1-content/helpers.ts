import type {
  P1ActivityType,
  P1AudioLang,
  P1Lesson,
  P1LessonStep,
  P1QuestionItem,
  P1Visual,
} from '../p1-curriculum-types';
import type { Rng } from '../p1-session';

// Authoring helpers for the P1 question banks.
//
// Write the correct answer first: `answer` becomes option 0 in the bank, and
// `prepareQuestion` reshuffles every option each time the question is played,
// so the stored position never reaches the child.

export interface McSpec {
  id: string;
  topic: string;
  prompt: string;
  answer: string;
  wrong: string[];
  explain: string;
  /** What TTS reads. Defaults to the prompt. */
  audio?: string;
  lang?: P1AudioLang;
  /** English lead-in spoken before a Mandarin `audio`, for non-Chinese-speaking children. */
  intro?: string;
  type?: P1ActivityType;
  visual?: P1Visual;
  /** Shorthand for an emoji visual. */
  emoji?: string;
}

export function mc(spec: McSpec): P1QuestionItem {
  return {
    id: spec.id,
    type: spec.type ?? 'multiple_choice',
    topic: spec.topic,
    prompt: spec.prompt,
    audioPromptText: spec.audio,
    audioLang: spec.lang,
    audioIntro: spec.intro,
    visual: spec.visual ?? (spec.emoji ? { kind: 'emoji', emoji: spec.emoji } : undefined),
    payload: {
      multipleChoice: {
        options: [spec.answer, ...spec.wrong],
        correctIndex: 0,
        explanation: spec.explain,
      },
    },
  };
}

export function lesson(topic: string, steps: P1LessonStep[]): P1Lesson {
  return { topic, steps };
}

export const randInt = (rng: Rng, min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;

/**
 * Plausible wrong numbers near the answer (off-by-one, off-by-ten, swapped
 * digits) — the mistakes a P1 child actually makes, not random noise.
 */
export function nearNumbers(answer: number, count: number, rng: Rng, min = 0, max = 100): number[] {
  const candidates = new Set<number>();
  const swapped = answer >= 10 && answer % 10 !== 0 ? Number(String(answer).split('').reverse().join('')) : null;
  const ideas = [answer + 1, answer - 1, answer + 2, answer - 2, answer + 10, answer - 10, swapped, answer + 3, answer - 3];
  for (const n of ideas) {
    if (n !== null && n !== answer && n >= min && n <= max) candidates.add(n);
  }
  const pool = [...candidates];
  const out: number[] = [];
  while (out.length < count && pool.length > 0) {
    out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  }
  let k = 4;
  while (out.length < count) {
    const n = answer + (rng() < 0.5 ? -k : k);
    if (n >= min && n <= max && n !== answer && !out.includes(n)) out.push(n);
    k++;
  }
  return out;
}

export const pad = (n: number) => String(n).padStart(3, '0');
