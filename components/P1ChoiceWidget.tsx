'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import type { MultipleChoicePayload, P1ActivityType } from '@/lib/p1-curriculum-types';
import type { RunPhase } from '@/lib/p1-session';
import { playChime, playRetry } from '@/lib/sfx';

interface Props {
  choices: MultipleChoicePayload;
  activityType: P1ActivityType;
  /** answering → solved (right) or revealed (two misses: answer shown). */
  phase: RunPhase;
  /** True during the short pause after a wrong answer. */
  locked: boolean;
  onResult: (correct: boolean) => void;
}

/**
 * Options as balloons or cards. A wrong card is crossed out and cannot be
 * tapped again, and the runner reveals the answer after the second miss — so
 * tapping every card in turn is never a way through.
 */
export function P1ChoiceWidget({ choices, activityType, phase, locked, onResult }: Props) {
  const [wrong, setWrong] = useState<number[]>([]);
  const [shake, setShake] = useState<number | null>(null);

  const balloon = activityType === 'sight_word_audio';
  const done = phase !== 'answering';

  function tap(index: number) {
    if (locked || done || wrong.includes(index)) return;
    const correct = index === choices.correctIndex;
    if (correct) {
      playChime();
    } else {
      playRetry();
      setWrong(w => [...w, index]);
      setShake(index);
    }
    onResult(correct);
  }

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="grid grid-cols-2 gap-3 w-full max-w-sm">
        {choices.options.map((option, i) => {
          const isAnswer = i === choices.correctIndex;
          const showCorrect = phase === 'solved' && isAnswer;
          const showReveal = phase === 'revealed' && isAnswer;
          const crossed = wrong.includes(i);

          return (
            <motion.button
              key={`${i}-${option}`}
              onClick={() => tap(i)}
              disabled={locked || done || crossed}
              className={`relative min-h-[72px] rounded-2xl px-3 py-3 shadow-lg border-4 font-black flex items-center justify-center gap-2 text-center leading-tight transition-colors ${
                showCorrect
                  ? 'bg-tama-purple border-tama-purple text-white'
                  : showReveal
                    ? 'bg-amber-100 border-amber-400 text-tama-ink'
                    : crossed
                      ? 'bg-gray-100 border-gray-200 text-tama-ink/30 line-through'
                      : 'bg-white border-tama-purple/15 text-tama-ink'
              } ${locked && !crossed && !done ? 'opacity-60' : ''}`}
              style={balloon && !showCorrect && !showReveal && !crossed ? { borderRadius: '50% 50% 45% 45%', minHeight: 92 } : {}}
              animate={shake === i ? { x: [-8, 8, -6, 6, 0] } : showCorrect || showReveal ? { scale: [1, 1.1, 1] } : {}}
              onAnimationComplete={() => { if (shake === i) setShake(null); }}
              whileTap={{ scale: 0.93 }}
            >
              {balloon && !crossed && <span className="text-lg">🎈</span>}
              <span className={option.length > 14 ? 'text-sm' : 'text-xl'}>{option}</span>
              {crossed && <span className="absolute top-1 right-2 text-base no-underline">✗</span>}
            </motion.button>
          );
        })}
      </div>

      {phase === 'answering' && wrong.length > 0 && (
        <p className="text-tama-ink/60 text-sm font-bold text-center">
          {locked ? 'Hmm, not that one… listen and think 🤔' : 'One more try — think carefully!'}
        </p>
      )}
      {phase === 'revealed' && (
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-amber-100 text-tama-ink text-sm font-bold rounded-2xl px-4 py-3 text-center"
        >
          The answer is <b>{choices.options[choices.correctIndex]}</b>.
          {choices.explanation ? ` ${choices.explanation}` : ''} We will try this one again soon!
        </motion.p>
      )}
      {phase === 'solved' && choices.explanation && (
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-tama-purple/10 text-tama-purple text-sm font-bold rounded-2xl px-4 py-3 text-center"
        >
          {choices.explanation}
        </motion.p>
      )}
    </div>
  );
}
