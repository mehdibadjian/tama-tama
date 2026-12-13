import type { P1ActivityTrack } from './p1-curriculum-types';
import { ENGLISH_LESSONS, ENGLISH_QUESTIONS, ENGLISH_TOPICS } from './p1-content/english';
import { MATH_LESSONS, MATH_QUESTIONS, MATH_TOPICS } from './p1-content/math';
import { CHINESE_LESSONS, CHINESE_QUESTIONS, CHINESE_TOPICS } from './p1-content/chinese';
import { PAL_LESSONS, PAL_QUESTIONS, PAL_TOPICS } from './p1-content/pal';

// Singapore MOE Primary 1 curriculum, one track per subject a P1 child meets:
//   English  — STELLAR / EL Syllabus 2020: phonics, sight words, grammar, reading
//   Math     — MOE 2021 Primary Mathematics P1 strands, CPA number bonds, SG money
//   Chinese  — 《欢乐伙伴2.0》一年级 characters, Hanyu Pinyin, speaking and writing
//   PAL/CCE  — school routines, CCE 2021 values, National Education, health, PAL
// No Science track: the MOE Primary Science syllabus begins at P3.
//
// Each track is a question bank. A session draws a balanced, mostly-new set of
// questions from it (see lib/p1-session.ts), so replaying never repeats a
// memorised sequence.

export const P1_CURRICULUM_DATA: P1ActivityTrack[] = [
  {
    id: 'sg_p1_english',
    subject: 'english',
    title: 'English Explorer',
    icon: '📘',
    description: 'Phonics, sight words, grammar and reading (STELLAR)',
    accentColor: '#3B82F6',
    topics: [...ENGLISH_TOPICS],
    lessons: ENGLISH_LESSONS,
    questions: ENGLISH_QUESTIONS,
    sessionSize: 10,
  },
  {
    id: 'sg_p1_math',
    subject: 'mathematics',
    title: 'Math Champion',
    icon: '🔢',
    description: 'Numbers to 100, bonds, money, time, shapes and graphs',
    accentColor: '#10B981',
    topics: [...MATH_TOPICS],
    lessons: MATH_LESSONS,
    questions: MATH_QUESTIONS,
    sessionSize: 10,
  },
  {
    id: 'sg_p1_chinese',
    subject: 'chinese',
    title: '华文小达人 (Mother Tongue)',
    titleChinese: '华文小达人',
    icon: '🀄',
    description: '拼音, 识字, writing, speaking and 华文数学',
    accentColor: '#EF4444',
    topics: [...CHINESE_TOPICS],
    lessons: CHINESE_LESSONS,
    questions: CHINESE_QUESTIONS,
    sessionSize: 10,
  },
  {
    id: 'sg_p1_pal',
    subject: 'pal_life',
    title: 'School Life, PAL & CCE',
    icon: '🎒',
    description: 'Routines, values, feelings, health, safety and Our Singapore',
    accentColor: '#8B5CF6',
    topics: [...PAL_TOPICS],
    lessons: PAL_LESSONS,
    questions: PAL_QUESTIONS,
    sessionSize: 8,
  },
];

export function getP1Track(trackId: string): P1ActivityTrack | undefined {
  return P1_CURRICULUM_DATA.find(t => t.id === trackId);
}
