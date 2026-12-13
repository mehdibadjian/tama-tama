'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { SpeakPayload } from '@/lib/p1-curriculum-types';
import type { RunPhase } from '@/lib/p1-session';
import { heardTarget } from '@/lib/p1-curriculum-logic';
import { playP1Audio, setP1MicOpen } from '@/hooks/useSpeech';
import { playChime, playRetry } from '@/lib/sfx';

// Minimal typing for the Web Speech recogniser (not in TypeScript's DOM lib everywhere).
interface RecognitionAlternative { transcript: string }
interface RecognitionResultEvent { results: ArrayLike<ArrayLike<RecognitionAlternative>> }
interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
}
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Speaking questions are only drawn on devices that can listen. */
export function speechRecognitionSupported(): boolean {
  return recognitionCtor() !== null;
}

interface Props {
  speak: SpeakPayload;
  phase: RunPhase;
  locked: boolean;
  onResult: (correct: boolean) => void;
  /** Leave this question out when the device cannot listen. Never scores. */
  onSkip: () => void;
}

const HARD_ERRORS = ['not-allowed', 'service-not-allowed', 'network', 'audio-capture', 'language-not-supported'];

/**
 * 说一说: Tama says a Mandarin word or phrase, the child repeats it into the
 * microphone, and the browser's zh-CN recogniser checks it. A recogniser
 * hiccup (silence, no permission) is never counted as a wrong answer.
 */
export function P1SpeakWidget({ speak, phase, locked, onResult, onSkip }: Props) {
  const [listening, setListening] = useState(false);
  const [failures, setFailures] = useState(0);
  const [hardFailure, setHardFailure] = useState(false);
  const [heard, setHeard] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const recRef = useRef<Recognition | null>(null);

  useEffect(() => () => {
    recRef.current?.abort();
    setP1MicOpen(false);
  }, []);

  function model() {
    if (listening) return;
    playP1Audio(speak.text, 'zh-CN');
  }

  function listen() {
    if (locked || phase !== 'answering' || listening) return;
    const Ctor = recognitionCtor();
    if (!Ctor) {
      setProblem('This device cannot listen. Ask a grown-up to use Chrome or Safari.');
      setHardFailure(true);
      return;
    }
    const rec = new Ctor();
    rec.lang = 'zh-CN';
    rec.interimResults = false;
    rec.maxAlternatives = 5;
    rec.continuous = false;
    let gotResult = false;

    rec.onresult = e => {
      gotResult = true;
      const alts = Array.from(e.results[0] ?? []).map(a => a.transcript);
      setHeard(alts[0] ?? '');
      const ok = heardTarget(alts, speak.text);
      if (ok) playChime();
      else playRetry();
      onResult(ok);
    };
    rec.onerror = e => {
      if (HARD_ERRORS.includes(e.error)) setHardFailure(true);
      setProblem(
        e.error === 'not-allowed' || e.error === 'service-not-allowed'
          ? 'Tama needs the microphone. Ask a grown-up to allow it.'
          : e.error === 'no-speech'
            ? 'Tama did not hear anything. Tap the mic and speak a bit louder!'
            : 'Hmm, Tama could not hear clearly. Try again!',
      );
    };
    rec.onend = () => {
      setP1MicOpen(false);
      setListening(false);
      if (!gotResult) {
        setFailures(f => f + 1);
        setProblem(p => p ?? 'Tama did not hear anything. Tap the mic and try again!');
      }
    };

    setProblem(null);
    setHeard(null);
    setListening(true);
    setP1MicOpen(true); // Tama stays quiet so the mic only hears the child
    recRef.current = rec;
    try {
      rec.start();
    } catch {
      setP1MicOpen(false);
      setListening(false);
      setFailures(f => f + 1);
      setProblem('Hmm, the microphone is busy. Try again!');
    }
  }

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div className="bg-tama-pink/10 rounded-3xl px-6 py-4 flex flex-col items-center gap-1">
        <p className="text-4xl font-black text-tama-ink" lang="zh">{speak.text}</p>
        <p className="text-lg font-black text-tama-pink">{speak.pinyin}</p>
        <p className="text-sm font-bold text-tama-ink/60">{speak.meaning}</p>
      </div>

      <div className="flex gap-3 items-center">
        <button
          onClick={model}
          disabled={listening}
          className="bg-white shadow rounded-2xl px-4 py-3 font-black text-tama-purple disabled:opacity-40"
        >
          🔊 Tama says
        </button>
        <motion.button
          onClick={listen}
          disabled={locked || phase !== 'answering'}
          className={`w-20 h-20 rounded-full shadow-xl text-3xl flex items-center justify-center text-white disabled:opacity-40 ${
            listening ? 'bg-rose-500' : 'bg-tama-pink'
          }`}
          animate={listening ? { scale: [1, 1.12, 1] } : {}}
          transition={listening ? { repeat: Infinity, duration: 0.9 } : {}}
          whileTap={{ scale: 0.9 }}
          aria-label="Tap and say it"
        >
          🎤
        </motion.button>
      </div>

      <p className="text-xs font-bold text-tama-ink/50 text-center">
        {listening ? 'Listening… say it now!' : 'Listen to Tama, then tap 🎤 and say it in Mandarin.'}
      </p>
      {heard !== null && (
        <p className="text-sm font-bold text-tama-ink/70" lang="zh">Tama heard: “{heard || '…'}”</p>
      )}
      {problem && <p className="text-sm font-bold text-amber-700 text-center">{problem}</p>}
      {phase === 'answering' && !listening && (hardFailure || failures >= 2) && (
        <button onClick={onSkip} className="text-xs font-black text-tama-ink/60 underline">
          The microphone is not working — skip this one
        </button>
      )}
      {phase === 'revealed' && (
        <p className="bg-amber-100 text-tama-ink text-sm font-bold rounded-2xl px-4 py-3 text-center">
          Listen again: {speak.text} ({speak.pinyin}). Say it slowly with Tama — we will try again soon!
        </p>
      )}
    </div>
  );
}
