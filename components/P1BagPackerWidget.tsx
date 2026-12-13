'use client';
import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { BagPackerPayload } from '@/lib/p1-curriculum-types';
import type { RunPhase } from '@/lib/p1-session';
import { bagShelfItems, isAnswerCorrect } from '@/lib/p1-curriculum-logic';
import { BAG_ITEM_EMOJI as ITEM_EMOJI } from '@/lib/p1-bag-items';
import { P1Draggable } from '@/components/P1Draggable';
import { Emoji } from '@/components/Emoji';
import { playChime, playRetry } from '@/lib/sfx';

interface Props {
  bag: BagPackerPayload;
  phase: RunPhase;
  locked: boolean;
  onResult: (correct: boolean) => void;
}

/**
 * PAL: read the timetable, pack the bag, leave the silly things at home.
 * Anything can go in the bag; it is only checked when the child closes it, so
 * tapping every item to see which one "bounces" no longer gives the answer away.
 */
export function P1BagPackerWidget({ bag, phase, locked, onResult }: Props) {
  const shelf = useMemo(() => bagShelfItems(bag), [bag]);
  const [packed, setPacked] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [carrying, setCarrying] = useState(false);
  const bagRef = useRef<HTMLDivElement>(null);

  const needed = bag.validItems.length;
  const done = phase !== 'answering';
  const frozen = locked || done;

  function tap(item: string) {
    if (frozen) return;
    setFeedback(null);
    setPacked(p => (p.includes(item) ? p.filter(x => x !== item) : [...p, item]));
  }

  function checkBag() {
    if (frozen || packed.length === 0) return;
    const fakeQuestion = { id: 'bag', type: 'school_bag_packer' as const, topic: '', prompt: '', payload: { bagPacker: bag } };
    const correct = isAnswerCorrect(fakeQuestion, packed);
    if (correct) {
      playChime();
      setFeedback(null);
    } else {
      playRetry();
      const extra = packed.filter(i => !bag.validItems.includes(i)).length;
      const missing = bag.validItems.filter(i => !packed.includes(i)).length;
      setFeedback(
        extra > 0
          ? `Something in your bag is not needed today. Check the timetable again!`
          : `You still need ${missing} more thing${missing === 1 ? '' : 's'}.`,
      );
    }
    onResult(correct);
  }

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      {/* Timetable strip */}
      <div className="flex items-center gap-2 bg-tama-blue/15 rounded-2xl px-4 py-2">
        <span className="text-xs font-black text-tama-ink/50">TODAY</span>
        {bag.targetSubjects.map(s => (
          <span key={s} className="bg-white text-tama-ink font-black text-sm px-3 py-1 rounded-xl shadow">
            {s}
          </span>
        ))}
      </div>

      {/* The bag — the drop target */}
      <div ref={bagRef} className={`relative p-3 rounded-3xl transition-colors ${carrying ? 'bg-tama-pink/25' : ''}`}>
        <svg viewBox="0 0 120 130" className="w-28" role="img" aria-label="School bag">
          <path d="M40 22 Q60 4 80 22" fill="none" stroke="#A855F7" strokeWidth={7} strokeLinecap="round" />
          <rect x={14} y={22} width={92} height={96} rx={26} fill="#FF8EAF" stroke="#A855F7" strokeWidth={6} />
          <rect x={34} y={66} width={52} height={34} rx={12} fill="#FAFAFA" stroke="#A855F7" strokeWidth={4} />
          <rect x={52} y={88} width={16} height={12} rx={4} fill="#A855F7" />
        </svg>
        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 bg-tama-purple text-white text-xs font-black px-3 py-1 rounded-full shadow">
          {packed.length} / {needed}
        </div>
      </div>

      {/* Packed items */}
      <div className="flex gap-2 flex-wrap justify-center min-h-[44px]">
        {packed.map(item => (
          <motion.div
            key={item}
            initial={{ scale: 0, y: -20 }}
            animate={{ scale: 1, y: 0 }}
            className="bg-tama-purple/10 rounded-xl px-3 py-1.5 flex items-center gap-1.5 text-xs font-black text-tama-purple"
          >
            <Emoji emoji={ITEM_EMOJI[item] ?? '🎒'} size={16} /> {item}
          </motion.div>
        ))}
      </div>

      {/* Shelf */}
      <div className="grid grid-cols-2 gap-2 w-full max-w-sm">
        {shelf.map(item => {
          const isPacked = packed.includes(item);
          return (
            <div key={item}>
              <P1Draggable
                targetRef={bagRef}
                onDrop={() => tap(item)}
                onTap={() => tap(item)}
                onCarryChange={setCarrying}
                disabled={frozen}
                className={`w-full flex items-center gap-2 rounded-2xl px-3 py-3 shadow border-4 text-left transition-colors ${
                  phase === 'revealed' && bag.validItems.includes(item)
                    ? 'bg-amber-100 text-tama-ink border-amber-400'
                    : isPacked
                      ? 'bg-tama-purple text-white border-tama-purple'
                      : 'bg-white text-tama-ink border-transparent'
                } disabled:opacity-60`}
                ariaLabel={`${item} — drag into the bag or tap`}
              >
                <Emoji emoji={ITEM_EMOJI[item] ?? '🎒'} size={26} />
                <span className="text-sm font-black leading-tight">{item}</span>
              </P1Draggable>
            </div>
          );
        })}
      </div>

      <p className="text-tama-ink/40 text-xs font-bold">Drag an item into the bag, or tap it. Tap again to take it out.</p>

      <motion.button
        onClick={checkBag}
        disabled={frozen || packed.length === 0}
        className="bg-tama-pink text-white font-black px-6 py-3 rounded-2xl shadow text-lg disabled:opacity-40"
        whileTap={{ scale: 0.93 }}
      >
        {phase === 'solved' ? '✓ Bag Packed!' : 'Close My Bag'}
      </motion.button>

      {feedback && phase === 'answering' && (
        <p className="text-tama-ink/60 text-sm font-bold text-center">{feedback}</p>
      )}
      {phase === 'revealed' && (
        <p className="bg-amber-100 text-tama-ink text-sm font-bold rounded-2xl px-4 py-3 text-center">
          For {bag.targetSubjects.join(' and ')} you need: {bag.validItems.join(', ')}. We will pack again soon!
        </p>
      )}
    </div>
  );
}
