// Singapore MOE Primary 1 (P1) Readiness Hub — domain models.
//
// Scope note: the four tracks below are the ones a child meets entering P1 in
// Singapore. Science is intentionally absent — MOE Primary Science starts in P3.

export type P1Subject = 'english' | 'mathematics' | 'chinese' | 'pal_life';

export type P1ActivityType =
  | 'number_bond'        // Singapore CPA part-part-whole tree
  | 'singapore_money'    // Pay with SG coins (5¢–$1) and notes ($2, $5, $10)
  | 'sight_word_audio'   // Audio playback + balloon/card selection
  | 'phonics_blend'      // Missing digraph/blend (e.g. sh, ch, th)
  | 'pinyin_tone_match'  // Spoken syllable to tone match (mā, má, mǎ, mà)
  | 'chinese_char_match' // Tap the character / word for a picture or meaning
  | 'multiple_choice'    // Any other single-answer question
  | 'speak_repeat'       // Say a Mandarin word/phrase aloud; speech recognition checks it
  | 'write_hanzi'        // Write a character stroke by stroke (hanzi-writer quiz)
  | 'school_bag_packer'; // Timetable-based bag packing

/** Language the TTS engine should use when reading a prompt aloud. */
export type P1AudioLang = 'en-SG' | 'zh-CN';

export interface NumberBondPayload {
  whole: number | null;   // null = the '?' slot the child must solve
  partA: number | null;
  partB: number | null;
  options: number[];
  correctAnswer: number;
}

/**
 * Pay the canteen / bookshop. Denominations are in cents. In Singapore 5¢–$1
 * are coins and $2, $5, $10 are notes (there is no $2 coin in circulation).
 */
export interface MoneyCanteenPayload {
  itemName: string;
  itemPriceCents: number;
  availableCoins: number[];
}

export interface MultipleChoicePayload {
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface BagPackerPayload {
  targetSubjects: string[]; // e.g. ['English', 'Math']
  validItems: string[];     // ['English Workbook', 'Pencil Case', ...]
  decoyItems: string[];     // ['Video Game Console', 'Giant Pillow', ...]
}

/** Say it in Mandarin: Tama models it, the child repeats into the microphone. */
export interface SpeakPayload {
  text: string;     // Hanzi the recogniser should hear, e.g. '老师好'
  pinyin: string;
  meaning: string;
}

/** Write one character with the correct stroke order. */
export interface WriteHanziPayload {
  char: string;
  pinyin: string;
  meaning: string;
  /** Show a faint outline to trace (default true). Challenge writing turns it off. */
  outline?: boolean;
}

export interface P1QuestionPayload {
  speak?: SpeakPayload;
  writeHanzi?: WriteHanziPayload;
  numberBond?: NumberBondPayload;
  moneyCanteen?: MoneyCanteenPayload;
  multipleChoice?: MultipleChoicePayload;
  bagPacker?: BagPackerPayload;
}

export type P1ShapeName = 'circle' | 'square' | 'rectangle' | 'triangle' | 'half-circle' | 'quarter-circle';

/** What the child looks at above the answers. Rendered by `P1Visual`. */
export type P1Visual =
  | { kind: 'emoji'; emoji: string }
  | { kind: 'text'; text: string; lang?: P1AudioLang }
  | { kind: 'count'; emoji: string; count: number }
  | { kind: 'row'; emojis: string[] }
  | { kind: 'groups'; emoji: string; groups: number; each: number }
  | { kind: 'tensOnes'; tens: number; ones: number }
  | { kind: 'clock'; hour: number; minute: number }
  | { kind: 'shapes'; items: (P1ShapeName | '?')[] }
  | { kind: 'pictureGraph'; title: string; rows: { label: string; emoji: string; count: number }[] }
  | { kind: 'lengths'; items: { label: string; units: number; color: string }[]; unitEmoji?: string }
  | { kind: 'money'; cents: number[] }
  /** Animated stroke-order demo of one Chinese character (hanzi-writer), looping. */
  | { kind: 'strokeOrder'; char: string; pinyin?: string; meaning?: string };

export interface P1QuestionItem {
  id: string;
  type: P1ActivityType;
  /** The syllabus strand this item practises — sessions are balanced across topics. */
  topic: string;
  prompt: string;
  audioPromptText?: string;
  /** Defaults to en-SG; the Chinese track sets zh-CN. */
  audioLang?: P1AudioLang;
  /**
   * Spoken in English before a Mandarin `audioPromptText`, so a child who does
   * not speak Chinese at home always knows what is being asked.
   */
  audioIntro?: string;
  /** Shorthand for an emoji visual. */
  targetVisual?: string;
  visual?: P1Visual;
  /**
   * 1 = Primary 1 core (default). 2 = challenge: P1 stretch / P2 preview,
   * unlocked per topic once the child is answering most questions right first time.
   */
  level?: 1 | 2;
  payload: P1QuestionPayload;
}

/** One thing Teacher Tama says and shows during a lesson. */
export interface P1LessonStep {
  /** Spoken in English (en-SG) and shown in Tama's speech bubble. */
  say: string;
  /** Optional Mandarin word or sentence, shown big and spoken in a zh-CN voice after `say`. */
  zh?: string;
  visual?: P1Visual;
}

/** Teacher Tama's short lesson for one topic, played before practising it. */
export interface P1Lesson {
  topic: string;
  steps: P1LessonStep[];
}

export interface P1ActivityTrack {
  id: string;
  subject: P1Subject;
  title: string;
  titleChinese?: string;
  icon: string;
  description: string;
  accentColor: string;
  /** Topics in syllabus order, for the topic picker and the parent report. */
  topics: string[];
  /** One lesson per topic. */
  lessons: P1Lesson[];
  /** The question bank. A session draws `sessionSize` items from it. */
  questions: P1QuestionItem[];
  sessionSize: number;
  /** A picture for each topic, so a child who cannot read the name yet can still find it. */
  topicIcons?: Record<string, string>;
}

/** One finished session, as the parent sees it. */
export interface P1SessionResult {
  at: number;          // timestamp
  topic: string | null; // null = mixed practice
  total: number;       // questions in the session
  firstTry: number;    // answered right on the first try
  wrongTaps: number;   // every wrong answer, including second tries
  stars: number;       // 0-3, from first-try accuracy
}

export interface P1TopicStat {
  seen: number;
  firstTry: number;
  /** Last few answers in this topic, newest first: 1 = right first try. Drives challenge level. */
  recent?: number[];
}

export interface P1TrackRecord {
  count: number;
  starsEarned: number;
  lastPlayedTimestamp: number;
  /** Newest first, capped. Optional so records saved by older builds still load. */
  history?: P1SessionResult[];
  topicStats?: Record<string, P1TopicStat>;
  /** Questions seen in recent sessions, so the next session prefers new ones. */
  recentQuestionIds?: string[];
  /** Star Coins paid for this track on `coinsDay` — caps replay farming. */
  coinsDay?: string;
  coinsPaidToday?: number;
}

export interface P1UserProgress {
  completedActivityIds: Record<string, P1TrackRecord>;
  dailyStreak: number;
  lastActiveDate: string; // YYYY-MM-DD
}

/** The pet's core state loop, which P1 rewards feed into. */
export interface PetState {
  wisdom: number;    // 0-100
  happiness: number; // 0-100
  energy: number;    // 0-100, learning uses a little
  starCoins: number; // in-game currency
  speech: string;    // what the pet says next
}
