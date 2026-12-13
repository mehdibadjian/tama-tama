'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { P1Lesson } from '@/lib/p1-curriculum-types';
import { playP1Sequence, stopP1Audio, SLOW_RATE, type SpeechPart } from '@/hooks/useSpeech';
import { TamaCharacter } from '@/components/TamaCharacter';
import { P1Visual } from '@/components/P1Visual';

interface Props {
  lesson: P1Lesson;
  accentColor: string;
  onDone: () => void;
  onBack: () => void;
}

function partsFor(step: P1Lesson['steps'][number], rate?: number): SpeechPart[] {
  const parts: SpeechPart[] = [{ text: step.say, lang: 'en-SG', rate }];
  if (step.zh) parts.push({ text: step.zh, lang: 'zh-CN', rate: rate ?? 0.7 });
  return parts;
}

/**
 * Teacher Tama: glasses on, pointer out, explaining one idea at a time. Each
 * step is spoken aloud while Tama's mouth moves, with a picture to look at.
 */
export function P1LessonPlayer({ lesson, accentColor, onDone, onBack }: Props) {
  const [index, setIndex] = useState(0);
  const [talking, setTalking] = useState(false);
  const step = lesson.steps[index];
  const last = index === lesson.steps.length - 1;

  function speak(rate?: number) {
    playP1Sequence(partsFor(step, rate), {
      onStart: () => setTalking(true),
      onEnd: () => setTalking(false),
    });
  }

  useEffect(() => {
    const t = setTimeout(() => speak(), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => () => stopP1Audio(), []);

  return (
    <main className="h-dvh flex flex-col p-6 overflow-hidden" style={{ background: '#7DD3FC' }}>
      <div className="flex items-center gap-3 mb-3">
        <button
          onClick={() => { stopP1Audio(); onBack(); }}
          className="text-white text-2xl font-black w-10 h-10 flex items-center justify-center"
          aria-label="Back"
        >
          ←
        </button>
        <h1 className="text-lg font-black text-white flex-1">📖 Teacher Tama: {lesson.topic}</h1>
      </div>

      <div className="flex gap-1.5 justify-center mb-3">
        {lesson.steps.map((_, i) => (
          <div
            key={i}
            className="h-2 rounded-full transition-all"
            style={{ width: i === index ? 28 : 10, backgroundColor: i <= index ? accentColor : 'rgba(255,255,255,0.4)' }}
          />
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pb-4 flex flex-col items-center gap-3">
        <div className="flex items-end gap-2 w-full max-w-sm md:max-w-xl">
          <TamaCharacter size={110} uniform teacher mood={talking ? 'talking' : 'idle'} className="flex-shrink-0" />
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 0.9, x: -10 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0 }}
              className="bg-white text-tama-ink font-bold rounded-3xl rounded-bl-none px-4 py-3 shadow-lg flex-1 text-base leading-snug mb-6"
            >
              {step.say}
            </motion.div>
          </AnimatePresence>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-white rounded-3xl shadow-2xl p-5 flex flex-col items-center gap-3 w-full max-w-sm md:max-w-xl"
          >
            {step.zh && (
              <p className="text-4xl font-black text-tama-ink text-center" lang="zh">{step.zh}</p>
            )}
            {step.visual && <P1Visual visual={step.visual} />}
            {!step.zh && !step.visual && <p className="text-5xl">💡</p>}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex gap-3 max-w-sm md:max-w-xl mx-auto w-full flex-shrink-0">
        <button
          onClick={() => speak()}
          className="bg-white text-tama-purple font-black px-4 py-4 rounded-2xl shadow-lg"
          aria-label="Say it again"
        >
          🔁
        </button>
        <button
          onClick={() => speak(SLOW_RATE)}
          className="bg-white text-tama-purple font-black px-4 py-4 rounded-2xl shadow-lg"
          aria-label="Say it slowly"
        >
          🐢
        </button>
        {index > 0 && (
          <button
            onClick={() => setIndex(i => i - 1)}
            className="bg-white text-tama-ink font-black px-4 py-4 rounded-2xl shadow-lg"
            aria-label="Previous"
          >
            ◀
          </button>
        )}
        <motion.button
          onClick={() => (last ? (stopP1Audio(), onDone()) : setIndex(i => i + 1))}
          className="flex-1 text-white font-black py-4 rounded-2xl shadow-2xl text-xl"
          style={{ backgroundColor: last ? '#FF8EAF' : accentColor }}
          whileTap={{ scale: 0.94 }}
        >
          {last ? "Let's practise! ✏️" : 'Next ▶'}
        </motion.button>
      </div>
    </main>
  );
}
