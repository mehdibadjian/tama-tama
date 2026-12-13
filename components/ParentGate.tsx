'use client';
import { useRef, useState, useSyncExternalStore } from 'react';
import { motion } from 'framer-motion';
import {
  MAX_PIN_TRIES,
  PIN_LENGTH,
  PIN_LOCKOUT_MS,
  adultQuestion,
  getParentPin,
  setParentPin,
  type AdultQuestion,
} from '@/lib/parent-lock';

type Flow = 'question' | 'choose' | 'confirm';

const noSubscribe = () => () => {};
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

interface Props {
  onUnlock: () => void;
  onBack: () => void;
}

/**
 * Keeps the Parent Area (difficulty settings, reports) away from the child.
 * First visit: a grown-up question, then the parent chooses a PIN.
 * Later visits: the PIN, with "Forgot PIN?" going back through the question.
 */
export function ParentGate({ onUnlock, onBack }: Props) {
  // null on the server; the stored PIN is only known in the browser.
  const hasPin = useSyncExternalStore(noSubscribe, () => getParentPin() !== null, () => null);
  const [flow, setFlow] = useState<Flow | null>(null);
  const [entry, setEntry] = useState('');
  const [chosen, setChosen] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [question, setQuestion] = useState<AdultQuestion>(() => adultQuestion());
  const wrong = useRef(0);

  if (hasPin === null) return <main className="min-h-screen bg-tama-blue" />;
  const mode = flow ?? (hasPin ? 'enter' : 'question');

  function fail(message: string) {
    setError(message);
    setEntry('');
  }

  function askQuestion() {
    setQuestion(adultQuestion());
    setFlow('question');
    setEntry('');
    setError(null);
  }

  function submit(value: string) {
    if (mode === 'enter') {
      if (value === getParentPin()) {
        wrong.current = 0;
        onUnlock();
        return;
      }
      wrong.current += 1;
      if (wrong.current >= MAX_PIN_TRIES) {
        wrong.current = 0;
        setLocked(true);
        setTimeout(() => { setLocked(false); setError(null); }, PIN_LOCKOUT_MS);
        fail('Too many tries. Please wait 30 seconds.');
      } else {
        fail('Wrong PIN — try again');
      }
      return;
    }
    if (mode === 'question') {
      if (Number(value) === question.answer) {
        setFlow('choose');
        setEntry('');
        setError(null);
      } else {
        setQuestion(adultQuestion());
        fail('Not quite. Here is another one.');
      }
      return;
    }
    if (mode === 'choose') {
      setChosen(value);
      setFlow('confirm');
      setEntry('');
      setError(null);
      return;
    }
    // confirm
    if (value === chosen) {
      setParentPin(value);
      onUnlock();
    } else {
      setFlow('choose');
      fail('The PINs did not match. Choose again.');
    }
  }

  function press(d: string) {
    if (locked) return;
    if (d === '⌫') {
      setEntry(e => e.slice(0, -1));
      return;
    }
    const maxLength = mode === 'question' ? 3 : PIN_LENGTH;
    if (entry.length >= maxLength) return;
    const next = entry + d;
    setEntry(next);
    setError(null);
    if (mode !== 'question' && next.length === PIN_LENGTH) submit(next);
  }

  const title = {
    enter: 'Enter your parent PIN',
    question: 'Grown-ups only',
    choose: 'Choose a 4-digit parent PIN',
    confirm: 'Type the same PIN again',
  }[mode];

  return (
    <main className="min-h-screen bg-tama-blue flex flex-col items-center justify-center gap-5 p-8">
      <button onClick={onBack} className="self-start text-white text-2xl font-black" aria-label="Back home">
        ←
      </button>
      <h1 className="text-2xl md:text-3xl font-black text-white">Parent Area</h1>
      <p className="text-white/80 font-semibold text-center">{title}</p>

      {mode === 'question' ? (
        <div className="flex flex-col items-center gap-2">
          <p className="text-white text-3xl font-black">{question.text} = ?</p>
          <div className="bg-white/90 rounded-2xl min-w-[120px] px-5 py-2 text-center text-2xl font-black text-tama-ink min-h-[48px]">
            {entry}
          </div>
        </div>
      ) : (
        <div className="flex gap-3 mb-1">
          {Array.from({ length: PIN_LENGTH }, (_, i) => (
            <div
              key={i}
              className={`w-5 h-5 rounded-full border-2 border-white transition-colors ${
                entry.length > i ? 'bg-tama-pink' : 'bg-transparent'
              }`}
            />
          ))}
        </div>
      )}

      {error && (
        <motion.p initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="text-red-100 font-bold text-sm">
          {error}
        </motion.p>
      )}

      <div className={`grid grid-cols-3 gap-3 w-full max-w-[260px] ${locked ? 'opacity-40' : ''}`}>
        {KEYS.map((d, i) => (
          <button
            key={i}
            onClick={() => (d ? press(d) : undefined)}
            disabled={locked || !d}
            className={`py-4 rounded-2xl text-xl font-black shadow transition-transform active:scale-95 ${
              d ? 'bg-white text-tama-ink' : 'invisible'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      {mode === 'question' && (
        <button
          onClick={() => submit(entry)}
          disabled={!entry || locked}
          className="bg-tama-purple text-white font-black px-8 py-3 rounded-2xl shadow disabled:opacity-40"
        >
          OK
        </button>
      )}
      {mode === 'enter' && (
        <button onClick={askQuestion} className="text-white/70 text-sm font-bold underline">
          Forgot PIN?
        </button>
      )}
      {mode === 'question' && (
        <p className="text-white/60 text-xs text-center max-w-xs">
          {hasPin ? 'Answer this to set a new PIN.' : 'First time here? Answer this, then choose your own PIN.'}
        </p>
      )}
    </main>
  );
}
