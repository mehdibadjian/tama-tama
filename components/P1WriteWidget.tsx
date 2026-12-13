'use client';
import { useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import type { WriteHanziPayload } from '@/lib/p1-curriculum-types';
import { WRONG_COOLDOWN_MS, type RunPhase } from '@/lib/p1-session';
import { writingPassed } from '@/lib/p1-curriculum-logic';
import { playP1Audio } from '@/hooks/useSpeech';
import { playChime, playRetry } from '@/lib/sfx';

interface Props {
  write: WriteHanziPayload;
  phase: RunPhase;
  locked: boolean;
  onResult: (correct: boolean) => void;
  /** Leave this question out when the stroke data cannot load. Never scores. */
  onSkip: () => void;
}

const SIZE = 220;

type Stage = 'watching' | 'writing';

/**
 * 写一写, built on hanzi-writer (the same stroke-order engine as the trace page).
 *
 * Taught for a child who does not speak Chinese at home:
 *   1. Watch — Tama writes the character stroke by stroke first (level 1).
 *   2. Trace — the child writes over a faint outline; each stroke is checked
 *      for shape, direction and order, and after two slips the next stroke is
 *      highlighted.
 *   3. Remember — at challenge level there is no demo and no outline.
 *
 * Watching again is always allowed while tracing, but slips made before it are
 * carried over, so re-watching never wipes out a shaky try.
 */
export function P1WriteWidget({ write, phase, locked, onResult, onSkip }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const writerRef = useRef<HanziWriter | null>(null);
  const [attempt, setAttempt] = useState(0);   // a fresh board per try
  const [replays, setReplays] = useState(0);   // "watch again" within a try
  // Level 1 opens with a demo; the widget is re-mounted for every question.
  const [stage, setStage] = useState<Stage>((write.outline ?? true) ? 'watching' : 'writing');
  const [mistakes, setMistakes] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const carried = useRef(0);                   // slips from a quiz abandoned to re-watch
  const onResultRef = useRef(onResult);
  const phaseRef = useRef(phase);
  useEffect(() => {
    onResultRef.current = onResult;
    phaseRef.current = phase;
  });

  const outline = write.outline ?? true;
  // Level 1 always watches first; challenge only watches when asked after a miss.
  const watchFirst = outline ? attempt === 0 || replays > 0 : replays > 0;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.innerHTML = '';
    const writer = HanziWriter.create(host, write.char, {
      width: SIZE,
      height: SIZE,
      padding: 14,
      showCharacter: false,
      showOutline: outline || replays > 0,
      strokeColor: '#2D2A45',
      outlineColor: '#DDD6FE',
      drawingColor: '#A855F7',
      drawingWidth: 24,
      highlightColor: '#FF8EAF',
      strokeAnimationSpeed: 0.7,
      delayBetweenStrokes: 450,
      // Stroke data comes from a CDN; offline or behind a firewall it fails.
      onLoadCharDataError: () => setLoadFailed(true),
    });
    writerRef.current = writer;
    let cancelled = false;

    const startQuiz = () => {
      if (cancelled || phaseRef.current !== 'answering') return;
      writer.hideCharacter();
      if (!outline) writer.hideOutline();
      setStage('writing');
      let strokes = 0;
      writer.quiz({
        showHintAfterMisses: 2,
        onCorrectStroke: ({ strokeNum, strokesRemaining }) => {
          strokes++;
          setProgress({ done: strokeNum + 1, total: strokeNum + 1 + strokesRemaining });
        },
        onMistake: () => setMistakes(m => m + 1),
        onComplete: ({ totalMistakes }) => {
          if (phaseRef.current !== 'answering') return;
          const passed = writingPassed(carried.current + totalMistakes, strokes);
          carried.current = 0;
          if (passed) {
            playChime();
          } else {
            playRetry();
            // A fresh board for the second try, after the runner's short pause.
            setTimeout(() => {
              if (phaseRef.current === 'answering') {
                setMistakes(0);
                setProgress(null);
                setStage(outline ? 'watching' : 'writing');
                setReplays(0);
                setAttempt(a => a + 1);
              }
            }, WRONG_COOLDOWN_MS);
          }
          onResultRef.current(passed);
        },
      });
    };

    if (watchFirst) {
      playP1Audio(write.char, 'zh-CN');
      writer.animateCharacter({ onComplete: () => setTimeout(startQuiz, 500) });
    } else {
      startQuiz();
    }

    return () => {
      cancelled = true;
      try { writer.cancelQuiz(); } catch { /* empty */ }
      host.innerHTML = '';
      writerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [write.char, outline, attempt, replays]);

  // Two misses: Tama shows the right stroke order.
  useEffect(() => {
    if (phase !== 'revealed') return;
    const writer = writerRef.current;
    if (!writer) return;
    try { writer.cancelQuiz(); } catch { /* empty */ }
    writer.showOutline();
    writer.hideCharacter();
    writer.animateCharacter();
  }, [phase]);

  function watchAgain() {
    if (locked || phase !== 'answering' || stage === 'watching') return;
    // `mistakes` keeps counting across re-watches; it is cleared only for a new try.
    carried.current = mistakes;
    setProgress(null);
    setStage('watching');
    setReplays(r => r + 1);
  }

  // At challenge level, help is only offered after a first miss.
  const canWatch = phase === 'answering' && stage === 'writing' && (outline || attempt > 0);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-2 flex-wrap justify-center">
        <button
          onClick={() => playP1Audio(write.char, 'zh-CN')}
          className="bg-tama-pink/15 text-tama-pink rounded-2xl px-3 py-2 font-black text-base"
        >
          🔊 {write.pinyin}
        </button>
        <span className="text-sm font-bold text-tama-ink/70">“{write.meaning}”</span>
      </div>

      <div
        className="relative rounded-2xl bg-white shadow-inner border-4 border-tama-purple/15"
        style={{ width: SIZE + 8, height: SIZE + 8, touchAction: 'none' }}
      >
        {/* 田字格 guide lines, like a Singapore P1 writing book */}
        <svg className="absolute inset-0 pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <line x1="50" y1="0" x2="50" y2="100" stroke="#FCA5A5" strokeWidth="0.5" strokeDasharray="2 2" />
          <line x1="0" y1="50" x2="100" y2="50" stroke="#FCA5A5" strokeWidth="0.5" strokeDasharray="2 2" />
        </svg>
        <div ref={hostRef} className="relative" style={{ width: SIZE, height: SIZE, margin: 4, opacity: locked ? 0.5 : 1 }} />
        {stage === 'watching' && phase === 'answering' && (
          <span className="absolute top-2 left-2 bg-tama-purple text-white text-[11px] font-black px-2 py-1 rounded-full">
            👀 Watch Tama first
          </span>
        )}
      </div>

      <div className="flex items-center gap-3 min-h-[36px]">
        {progress && phase === 'answering' && stage === 'writing' && (
          <span className="text-sm font-black text-tama-purple">Stroke {Math.min(progress.done + 1, progress.total)} of {progress.total}</span>
        )}
        {canWatch && (
          <button
            onClick={watchAgain}
            disabled={locked}
            className="text-tama-purple font-bold text-sm bg-tama-purple/10 px-4 py-2 rounded-xl disabled:opacity-40"
          >
            👀 Watch again
          </button>
        )}
      </div>

      <p className="text-xs font-bold text-tama-ink/60 text-center max-w-xs">
        {phase === 'revealed'
          ? 'Watch how Tama writes it, stroke by stroke. We will write it again soon!'
          : phase === 'solved'
            ? '✓ Beautiful writing!'
            : stage === 'watching'
              ? 'Watch the order: top to bottom, left to right. Then it is your turn!'
              : outline
                ? 'Your turn! Trace each stroke in the same order. If you slip, Tama will show the next stroke.'
                : 'Challenge: no outline — write it from memory!'}
      </p>
      {loadFailed && phase === 'answering' && (
        <div className="flex flex-col items-center gap-1">
          <p className="text-sm font-bold text-amber-700 text-center">Tama could not load this character. Check the internet.</p>
          <button onClick={onSkip} className="text-xs font-black text-tama-ink/60 underline">Skip this one</button>
        </div>
      )}
      {phase === 'answering' && mistakes > 0 && stage === 'writing' && (
        <p className="text-xs font-bold text-amber-700">Slow down and follow the order — you can do it!</p>
      )}
    </div>
  );
}
