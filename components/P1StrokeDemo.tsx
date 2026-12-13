'use client';
import { useEffect, useRef } from 'react';
import HanziWriter from 'hanzi-writer';
import { playP1Audio } from '@/hooks/useSpeech';

interface Props {
  char: string;
  pinyin?: string;
  meaning?: string;
  size?: number;
}

/**
 * Teacher Tama writes a character slowly, stroke by stroke, on a 田字格 grid,
 * and keeps looping it so the child can watch the order as often as needed.
 */
export function P1StrokeDemo({ char, pinyin, meaning, size = 180 }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.innerHTML = '';
    const writer = HanziWriter.create(host, char, {
      width: size,
      height: size,
      padding: 12,
      showCharacter: false,
      showOutline: true,
      strokeColor: '#A855F7',
      outlineColor: '#EDE9FE',
      strokeAnimationSpeed: 0.6,
      delayBetweenStrokes: 500,
      delayBetweenLoops: 1500,
    });
    writer.loopCharacterAnimation();
    return () => {
      try { writer.pauseAnimation(); } catch { /* empty */ }
      host.innerHTML = '';
    };
  }, [char, size]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative rounded-2xl bg-white border-4 border-tama-purple/15" style={{ width: size + 8, height: size + 8 }}>
        <svg className="absolute inset-0 pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <line x1="50" y1="0" x2="50" y2="100" stroke="#FCA5A5" strokeWidth="0.5" strokeDasharray="2 2" />
          <line x1="0" y1="50" x2="100" y2="50" stroke="#FCA5A5" strokeWidth="0.5" strokeDasharray="2 2" />
        </svg>
        <div ref={hostRef} className="relative" style={{ width: size, height: size, margin: 4 }} />
      </div>
      {(pinyin || meaning) && (
        <button
          onClick={() => playP1Audio(char, 'zh-CN')}
          className="text-sm font-black text-tama-ink bg-tama-pink/10 rounded-xl px-3 py-1.5"
        >
          🔊 {pinyin}{pinyin && meaning ? ' · ' : ''}<span className="font-bold text-tama-ink/60">{meaning}</span>
        </button>
      )}
    </div>
  );
}
