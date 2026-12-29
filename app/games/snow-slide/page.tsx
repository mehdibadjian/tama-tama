'use client';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import type { MountedStage } from 'claymation';
import { ClayStageCanvas } from '@/components/ClayStageCanvas';
import { Emoji } from '@/components/Emoji';
import { useWardrobe } from '@/hooks/useGamification';
import { claySound } from '@/lib/clay/clay-sound';
import type { SnowSlideSceneLive } from '@/lib/clay/scenes/snow-slide-scene';
import { getColorItem } from '@/lib/gamification-catalog';
import { doRecordGameRun } from '@/lib/gamification-store';

export default function SnowSlideGamePage() {
  const router = useRouter();
  const wardrobe = useWardrobe();
  const color = getColorItem(wardrobe.equippedColor);

  const liveRef = useRef<SnowSlideSceneLive | null>(null);
  const endedRef = useRef(false);
  const lastScoreRef = useRef(0);
  const lastStarsRef = useRef(0);

  const [score, setScore] = useState(0);
  const [stars, setStars] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'over'>('ready');
  const [bonusCoins, setBonusCoins] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const muted = useSyncExternalStore(
    cb => claySound.subscribe(cb),
    () => claySound.muted,
    () => false,
  );

  const sceneKey = `snowslide-${wardrobe.equippedColor}`;

  const loadScene = useCallback(async () => {
    const { createSnowSlideScene } = await import('@/lib/clay/scenes/snow-slide-scene');
    return createSnowSlideScene({ colorHex: color.hex, seed: 7 });
  }, [color.hex]);

  const handleReady = useCallback((stage: MountedStage) => {
    liveRef.current = stage.live as SnowSlideSceneLive;
  }, []);

  const triggerJump = useCallback(() => {
    claySound.unlock();
    const live = liveRef.current;
    if (!live) return;
    if (live.game.state === 'over') {
      if (live.game.overAt != null && live.game.t - live.game.overAt > 0.5) {
        live.restart();
        endedRef.current = false;
        lastScoreRef.current = 0;
        lastStarsRef.current = 0;
        setScore(0);
        setStars(0);
        setPhase('ready');
        setBonusCoins(0);
        setIsNewBest(false);
      }
      return;
    }
    if (live.press('jump')) {
      claySound.jump();
      setPhase('playing');
    }
  }, []);

  const handleRestart = useCallback(() => {
    claySound.unlock();
    const live = liveRef.current;
    if (!live) return;
    live.restart();
    endedRef.current = false;
    lastScoreRef.current = 0;
    lastStarsRef.current = 0;
    setScore(0);
    setStars(0);
    setPhase('ready');
    setBonusCoins(0);
    setIsNewBest(false);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyM' && !e.repeat) {
        claySound.toggle();
        return;
      }
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) triggerJump();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [triggerJump]);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const live = liveRef.current;
      if (!live) return;
      const g = live.game;
      if (g.score !== lastScoreRef.current) {
        lastScoreRef.current = g.score;
        setScore(g.score);
      }
      if (g.stars !== lastStarsRef.current) {
        if (g.stars > lastStarsRef.current) claySound.coin();
        lastStarsRef.current = g.stars;
        setStars(g.stars);
      }
      if (g.state === 'over' && !endedRef.current) {
        endedRef.current = true;
        claySound.thud();
        const res = doRecordGameRun('snowSlide', g.score);
        setBonusCoins(res.coinsEarned);
        setIsNewBest(res.isNewBest);
        setPhase('over');
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#d3e4ee] select-none">
      <div
        className="w-full h-full"
        onPointerDown={() => {
          triggerJump();
        }}
      >
        <ClayStageCanvas
          sceneKey={sceneKey}
          loadScene={loadScene}
          onReady={handleReady}
          interactive
          maxPixels={1.5e6}
          ariaLabel="Clay Snow Slide 3D snowy mountain game"
          className="w-full h-full"
        />
      </div>

      {/* HUD */}
      <div className="pointer-events-none fixed top-3 left-3 right-3 flex items-center justify-between gap-2 z-10">
        <button
          onClick={() => router.push('/games')}
          className="pointer-events-auto clay-pill bg-white/90 text-tama-ink font-black px-3.5 py-2 rounded-2xl text-sm"
          aria-label="Back to Free Games"
        >
          ← Games
        </button>

        <div className="flex items-center gap-2" aria-live="polite">
          <span className="clay-pill bg-white/95 text-tama-ink font-black px-3.5 py-2 rounded-2xl text-sm">
            {score} <span className="text-tama-ink/50 text-xs">pts</span>
          </span>
          <span className="clay-pill bg-amber-100/95 text-tama-ink font-black px-3 py-2 rounded-2xl text-sm flex items-center gap-1">
            <Emoji emoji="⭐" size={14} /> {stars}
          </span>
          <span className="hidden sm:inline-flex clay-pill bg-amber-200/95 text-tama-ink font-black px-3 py-2 rounded-2xl text-sm">
            <span className="text-tama-ink/50 text-xs mr-1">BEST</span>
            {wardrobe.gameStats.snowSlideBest}
          </span>
        </div>

        <button
          onClick={() => claySound.toggle()}
          className="pointer-events-auto clay-pill bg-white/90 text-tama-ink font-black w-10 h-10 rounded-full text-sm flex items-center justify-center"
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
        >
          {muted ? '🔇' : '🔊'}
        </button>
      </div>

      {phase === 'ready' && (
        <div className="pointer-events-none fixed inset-x-0 top-20 flex justify-center px-4 z-10">
          <div className="clay-card bg-white/95 rounded-3xl px-6 py-4 text-center max-w-xs">
            <h1 className="text-2xl font-black text-tama-ink flex items-center justify-center gap-2">
              <Emoji emoji="⛷️" size={26} /> Clay Snow Slide
            </h1>
            <p className="text-tama-ink/70 text-xs font-bold mt-1">
              Tap anywhere or press Space to slide and jump clay rocks!
            </p>
          </div>
        </div>
      )}

      {phase === 'over' && (
        <div className="fixed inset-0 flex items-center justify-center px-4 z-20 pointer-events-none">
          <div className="pointer-events-auto clay-card bg-white rounded-3xl p-6 text-center max-w-xs w-full flex flex-col items-center gap-3">
            <Emoji emoji="⛄" size={48} />
            <h2 className="text-2xl font-black text-tama-ink">Tumble in the snow!</h2>
            <p className="text-tama-ink/75 font-bold text-sm">
              Score <span className="font-black text-sky-600">{score}</span> ·{' '}
              <span className="font-black text-amber-600">{stars} ⭐</span>
              {isNewBest ? ' — new best! 🎉' : ''}
            </p>
            {bonusCoins > 0 && (
              <div className="clay-pill bg-amber-200 text-tama-ink font-black px-4 py-1.5 rounded-full text-xs">
                🪙 +{bonusCoins} Bonus Star Coin!
              </div>
            )}
            <div className="flex gap-2.5 w-full pt-1">
              <button
                onClick={handleRestart}
                className="clay-btn flex-1 bg-sky-500 text-white font-black py-3 rounded-2xl text-base"
              >
                Slide Again
              </button>
              <button
                onClick={() => router.push('/games')}
                className="clay-btn bg-slate-100 text-tama-ink font-black px-4 py-3 rounded-2xl text-base"
              >
                Arcade
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Big friendly Jump button */}
      <div className="fixed bottom-5 right-5 z-10">
        <button
          type="button"
          onPointerDown={e => {
            e.stopPropagation();
            triggerJump();
          }}
          className="clay-btn h-16 px-8 rounded-2xl bg-sky-500 text-white font-black text-xl flex items-center gap-2"
          aria-label="Jump"
        >
          {phase === 'ready' ? 'SLIDE! ▶' : 'JUMP! ↑'}
        </button>
      </div>
    </main>
  );
}
