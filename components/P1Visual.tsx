'use client';
import { motion } from 'framer-motion';
import type { P1ShapeName, P1Visual as Visual } from '@/lib/p1-curriculum-types';
import { formatCents, isNote } from '@/lib/p1-curriculum-logic';
import { Emoji } from '@/components/Emoji';
import { P1StrokeDemo } from '@/components/P1StrokeDemo';

// Everything a P1 question can show above its answers: a picture, a word, a
// clock, a picture graph, tens-and-ones blocks, shapes, lengths, or money.

const PURPLE = '#A855F7';
/** Pixel sizes grow with the tablet UI scale (see globals.css). */
const px = (n: number) => `calc(${n}px * var(--ui-scale, 1))`;
const INK = '#334155';

function ShapeIcon({ name, size = 48 }: { name: P1ShapeName | '?'; size?: number }) {
  const s = size;
  const common = { fill: '#FDE68A', stroke: PURPLE, strokeWidth: 4 };
  return (
    <svg style={{ width: px(s), height: px(s) }} viewBox="0 0 60 60" role="img" aria-label={name === '?' ? 'missing shape' : name}>
      {name === 'circle' && <circle cx={30} cy={30} r={24} {...common} />}
      {name === 'square' && <rect x={8} y={8} width={44} height={44} {...common} />}
      {name === 'rectangle' && <rect x={3} y={16} width={54} height={28} {...common} />}
      {name === 'triangle' && <polygon points="30,6 55,52 5,52" {...common} />}
      {name === 'half-circle' && <path d="M6 42 A24 24 0 0 1 54 42 Z" {...common} />}
      {name === 'quarter-circle' && <path d="M10 52 L10 10 A42 42 0 0 1 52 52 Z" {...common} />}
      {name === '?' && (
        <>
          <rect x={6} y={6} width={48} height={48} rx={10} fill="#FFF1F5" stroke="#FF8EAF" strokeWidth={4} strokeDasharray="6 5" />
          <text x={30} y={32} textAnchor="middle" dominantBaseline="central" fontSize={30} fontWeight={900} fill="#FF8EAF">?</text>
        </>
      )}
    </svg>
  );
}

function Clock({ hour, minute }: { hour: number; minute: number }) {
  const minAngle = (minute / 60) * 360;
  const hourAngle = ((hour % 12) / 12) * 360 + (minute / 60) * 30;
  const hand = (angle: number, len: number) => {
    const rad = ((angle - 90) * Math.PI) / 180;
    return { x2: 60 + len * Math.cos(rad), y2: 60 + len * Math.sin(rad) };
  };
  return (
    <svg viewBox="0 0 120 120" className="w-40 h-40" role="img" aria-label="Clock face">
      <circle cx={60} cy={60} r={54} fill="#fff" stroke={PURPLE} strokeWidth={6} />
      {Array.from({ length: 60 }).map((_, i) => {
        const big = i % 5 === 0;
        const rad = ((i * 6 - 90) * Math.PI) / 180;
        const r1 = big ? 44 : 47;
        return (
          <line
            key={i}
            x1={60 + r1 * Math.cos(rad)} y1={60 + r1 * Math.sin(rad)}
            x2={60 + 50 * Math.cos(rad)} y2={60 + 50 * Math.sin(rad)}
            stroke={INK} strokeWidth={big ? 2 : 0.8} opacity={big ? 0.8 : 0.4}
          />
        );
      })}
      {Array.from({ length: 12 }).map((_, i) => {
        const n = i + 1;
        const rad = ((n * 30 - 90) * Math.PI) / 180;
        return (
          <text key={n} x={60 + 36 * Math.cos(rad)} y={60 + 36 * Math.sin(rad)} textAnchor="middle" dominantBaseline="central" fontSize={10} fontWeight={900} fill={INK}>
            {n}
          </text>
        );
      })}
      <line x1={60} y1={60} {...hand(hourAngle, 24)} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <line x1={60} y1={60} {...hand(minAngle, 40)} stroke="#FF8EAF" strokeWidth={4} strokeLinecap="round" />
      <circle cx={60} cy={60} r={4} fill={INK} />
    </svg>
  );
}

function TensOnes({ tens, ones }: { tens: number; ones: number }) {
  return (
    <div className="flex items-end gap-3 flex-wrap justify-center">
      <div className="flex gap-1">
        {Array.from({ length: tens }).map((_, i) => (
          <div key={i} className="w-4 flex flex-col gap-[2px] bg-tama-purple/20 p-[2px] rounded" aria-hidden>
            {Array.from({ length: 10 }).map((__, j) => (
              <div key={j} className="w-3 h-3 bg-tama-purple rounded-[2px]" />
            ))}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-[3px]">
        {Array.from({ length: ones }).map((_, i) => (
          <div key={i} className="w-3 h-3 bg-amber-400 rounded-[2px]" aria-hidden />
        ))}
      </div>
      <span className="sr-only">{tens} tens and {ones} ones</span>
    </div>
  );
}

export function MoneyPiece({ cents, scale = 1 }: { cents: number; scale?: number }) {
  if (isNote(cents)) {
    const color = cents === 200 ? '#C4A7E7' : cents === 500 ? '#86EFAC' : cents === 1000 ? '#FCA5A5' : '#FDE68A';
    return (
      <div
        className="rounded-md border-2 border-black/15 shadow flex items-center justify-center font-black text-tama-ink"
        style={{ width: px(78 * scale), height: px(40 * scale), backgroundColor: color, fontSize: px(15 * scale) }}
      >
        {formatCents(cents).replace('.00', '')}
      </div>
    );
  }
  const VIS: Record<number, { size: number; face: string; ring: string }> = {
    5: { size: 44, face: '#E7C77A', ring: '#B8963E' },   // gold-coloured
    10: { size: 48, face: '#D6DBE0', ring: '#9AA5B1' },
    20: { size: 54, face: '#CBD3DA', ring: '#8D99A6' },
    50: { size: 60, face: '#C2CCD6', ring: '#83919F' },
    100: { size: 66, face: '#E8C87A', ring: '#B7C0C9' }, // brass centre, silver ring
  };
  const v = VIS[cents] ?? { size: 52, face: '#D6DBE0', ring: '#9AA5B1' };
  return (
    <div
      className="rounded-full flex items-center justify-center font-black text-tama-ink shadow-inner border-4"
      style={{ width: px(v.size * scale), height: px(v.size * scale), backgroundColor: v.face, borderColor: v.ring, fontSize: px(v.size * 0.3 * scale) }}
    >
      {formatCents(cents).replace('.00', '')}
    </div>
  );
}

export function P1Visual({ visual }: { visual: Visual }) {
  switch (visual.kind) {
    case 'emoji':
      return (
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.5 }}>
          <Emoji emoji={visual.emoji} size={64} />
        </motion.div>
      );

    case 'text':
      return (
        <div
          className={`bg-tama-purple/10 text-tama-ink font-black rounded-2xl px-4 py-3 text-center leading-snug whitespace-pre-line ${
            visual.text.length <= 4 ? 'text-5xl' : visual.text.length <= 40 ? 'text-xl' : 'text-base text-left'
          }`}
          lang={visual.lang === 'zh-CN' ? 'zh' : undefined}
        >
          {visual.text}
        </div>
      );

    case 'count':
      return (
        <div className="grid grid-cols-5 gap-2 bg-tama-blue/10 rounded-2xl p-3" aria-label={`${visual.count} pictures`}>
          {Array.from({ length: visual.count }).map((_, i) => (
            <Emoji key={i} emoji={visual.emoji} size={visual.count > 15 ? 26 : 32} />
          ))}
        </div>
      );

    case 'row':
      return (
        <div className="flex items-end gap-1.5 flex-wrap justify-center bg-tama-blue/10 rounded-2xl px-3 py-2">
          <span className="text-xs font-black text-tama-ink/50 self-center mr-1">front →</span>
          {visual.emojis.map((e, i) => (
            <Emoji key={i} emoji={e} size={34} />
          ))}
        </div>
      );

    case 'groups':
      return (
        <div className="flex gap-2 flex-wrap justify-center">
          {Array.from({ length: visual.groups }).map((_, g) => (
            <div key={g} className="border-4 border-dashed border-tama-purple/30 rounded-2xl p-1.5 flex flex-wrap gap-0.5 max-w-[5.75rem] justify-center">
              {Array.from({ length: visual.each }).map((__, i) => (
                <Emoji key={i} emoji={visual.emoji} size={20} />
              ))}
            </div>
          ))}
        </div>
      );

    case 'tensOnes':
      return <TensOnes tens={visual.tens} ones={visual.ones} />;

    case 'clock':
      return <Clock hour={visual.hour} minute={visual.minute} />;

    case 'shapes':
      return (
        <div className="flex gap-1.5 flex-wrap justify-center">
          {visual.items.map((s, i) => (
            <ShapeIcon key={i} name={s} size={visual.items.length === 1 ? 110 : visual.items.length > 5 ? 42 : 64} />
          ))}
        </div>
      );

    case 'pictureGraph':
      return (
        <div className="bg-white border-4 border-tama-purple/15 rounded-2xl p-3 w-full max-w-sm">
          <p className="text-center text-sm font-black text-tama-ink mb-2">{visual.title}</p>
          <div className="flex flex-col gap-1.5">
            {visual.rows.map(r => (
              <div key={r.label} className="flex items-center gap-2">
                <span className="w-16 text-xs font-black text-tama-ink/70 text-right leading-tight">{r.label}</span>
                <div className="flex gap-0.5 flex-wrap flex-1 border-l-2 border-tama-ink/20 pl-1.5">
                  {Array.from({ length: r.count }).map((_, i) => (
                    <Emoji key={i} emoji={r.emoji} size={20} />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="text-center text-xs font-bold text-tama-ink/40 mt-2">Each picture stands for 1</p>
        </div>
      );

    case 'lengths': {
      const max = Math.max(...visual.items.map(i => i.units));
      return (
        <div className="flex flex-col gap-2 w-full max-w-sm">
          {visual.items.map(item => (
            <div key={item.label} className="flex items-center gap-2">
              <span className="w-16 text-xs font-black text-tama-ink/70 text-right">{item.label}</span>
              <div className="flex-1">
                <div className="h-5 rounded-full" style={{ width: `${(item.units / max) * 100}%`, backgroundColor: item.color }} />
                {visual.unitEmoji && (
                  <div className="flex mt-0.5" style={{ width: `${(item.units / max) * 100}%` }}>
                    {Array.from({ length: item.units }).map((_, i) => (
                      <div key={i} className="flex-1 flex justify-center border-r border-tama-ink/15 last:border-r-0">
                        <Emoji emoji={visual.unitEmoji!} size={14} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      );
    }

    case 'strokeOrder':
      return <P1StrokeDemo char={visual.char} pinyin={visual.pinyin} meaning={visual.meaning} />;

    case 'money':
      return (
        <div className="flex gap-2 flex-wrap justify-center items-center bg-tama-blue/10 rounded-2xl p-3">
          {visual.cents.map((c, i) => (
            <MoneyPiece key={i} cents={c} scale={0.8} />
          ))}
        </div>
      );
  }
}
