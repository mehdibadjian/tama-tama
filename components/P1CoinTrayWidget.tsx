'use client';
import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { MoneyCanteenPayload } from '@/lib/p1-curriculum-types';
import type { RunPhase } from '@/lib/p1-session';
import { coinsTotal, formatCents, judgePayment, oneWayToPay } from '@/lib/p1-curriculum-logic';
import { P1Draggable } from '@/components/P1Draggable';
import { Emoji } from '@/components/Emoji';
import { MoneyPiece } from '@/components/P1Visual';
import { playChime, playRetry } from '@/lib/sfx';

interface Props {
  order: MoneyCanteenPayload;
  visual?: string;
  phase: RunPhase;
  locked: boolean;
  onResult: (correct: boolean) => void;
}

/**
 * Canteen / shop counter: put coins and notes on the tray, then pay. The
 * running total is hidden until the child pays — counting the money is the
 * skill, so the widget must not do it for them.
 */
export function P1CoinTrayWidget({ order, visual = '🍽️', phase, locked, onResult }: Props) {
  const [tray, setTray] = useState<number[]>([]);
  const [verdict, setVerdict] = useState<'exact' | 'short' | 'over' | null>(null);
  const [shaking, setShaking] = useState(false);
  const [carrying, setCarrying] = useState(false);
  const trayRef = useRef<HTMLDivElement>(null);

  const paid = coinsTotal(tray);
  const done = phase !== 'answering';
  const frozen = locked || done;
  const solution = phase === 'revealed' ? oneWayToPay(order.itemPriceCents, order.availableCoins) : null;

  function addCoin(cent: number) {
    if (frozen) return;
    setTray(t => [...t, cent]);
    setVerdict(null);
  }

  function removeCoin(index: number) {
    if (frozen) return;
    setTray(t => t.filter((_, i) => i !== index));
    setVerdict(null);
  }

  function pay() {
    if (frozen || tray.length === 0) return;
    const result = judgePayment(paid, order.itemPriceCents);
    setVerdict(result);
    if (result === 'exact') {
      playChime();
    } else {
      setShaking(true);
      playRetry();
    }
    onResult(result === 'exact');
  }

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      {/* The order */}
      <div className="flex items-center gap-3 bg-tama-blue/15 rounded-2xl px-4 py-2">
        <Emoji emoji={visual} size={30} />
        <div>
          <p className="font-black text-tama-ink leading-tight">{order.itemName}</p>
          <p className="text-tama-ink font-black text-lg leading-tight">{formatCents(order.itemPriceCents)}</p>
        </div>
      </div>

      {/* Tray */}
      <motion.div
        ref={trayRef}
        className="w-full max-w-xs min-h-[92px] bg-white rounded-2xl border-4 border-dashed p-3 flex flex-wrap gap-2 items-center justify-center"
        style={{ borderColor: carrying ? '#FF8EAF' : 'rgba(168, 85, 247, 0.3)' }}
        animate={shaking ? { x: [-8, 8, -6, 6, 0] } : carrying ? { scale: 1.02 } : { scale: 1 }}
        onAnimationComplete={() => setShaking(false)}
      >
        {tray.length === 0 && (
          <span className="text-tama-ink/30 text-sm font-bold">Tray is empty — drag money here, or tap it</span>
        )}
        {tray.map((cent, i) => (
          <motion.button
            key={`${cent}-${i}`}
            onClick={() => removeCoin(i)}
            initial={{ scale: 0, y: -14 }}
            animate={{ scale: 1, y: 0 }}
            whileTap={{ scale: 0.85 }}
            aria-label={`Remove ${formatCents(cent)} from tray`}
          >
            <MoneyPiece cents={cent} scale={0.62} />
          </motion.button>
        ))}
      </motion.div>

      <p className="text-tama-ink/60 text-sm font-bold text-center">
        {verdict === 'short' && `You put ${formatCents(paid)}. That is not enough — add more.`}
        {verdict === 'over' && `You put ${formatCents(paid)}. That is too much — tap one to take it back.`}
        {verdict === 'exact' && <span className="text-tama-purple font-black">Thank you! Exactly {formatCents(order.itemPriceCents)}! 🎉</span>}
        {verdict === null && !done && 'Count your money carefully, then pay.'}
      </p>

      {/* Purse */}
      <div className="flex gap-2 flex-wrap justify-center items-center">
        {order.availableCoins.map(cent => (
          <P1Draggable
            key={cent}
            targetRef={trayRef}
            onDrop={() => addCoin(cent)}
            onTap={() => addCoin(cent)}
            onCarryChange={setCarrying}
            disabled={frozen}
            className="disabled:opacity-40"
            ariaLabel={`Add ${formatCents(cent)} — drag onto the tray or tap`}
          >
            <MoneyPiece cents={cent} />
          </P1Draggable>
        ))}
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => { setTray([]); setVerdict(null); }}
          disabled={frozen || tray.length === 0}
          className="bg-white text-tama-ink/60 font-black px-4 py-2.5 rounded-2xl shadow disabled:opacity-40"
        >
          ↺ Reset Tray
        </button>
        <motion.button
          onClick={pay}
          disabled={frozen || tray.length === 0}
          className="bg-tama-pink text-white font-black px-5 py-2.5 rounded-2xl shadow disabled:opacity-40"
          whileTap={{ scale: 0.93 }}
        >
          {phase === 'solved' ? '✓ Paid!' : 'Pay Uncle / Auntie'}
        </motion.button>
      </div>

      {solution && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-amber-100 rounded-2xl px-4 py-3 flex flex-col items-center gap-2"
        >
          <p className="text-sm font-black text-tama-ink">One way to pay {formatCents(order.itemPriceCents)}:</p>
          <div className="flex gap-1.5 flex-wrap justify-center items-center">
            {solution.map((c, i) => (
              <MoneyPiece key={i} cents={c} scale={0.6} />
            ))}
          </div>
          <p className="text-xs font-bold text-tama-ink/60">Start with the biggest one that fits. We will try this again soon!</p>
        </motion.div>
      )}
    </div>
  );
}
