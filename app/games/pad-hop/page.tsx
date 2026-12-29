'use client';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import type { MountedStage } from 'claymation';
import { ClayStageCanvas } from '@/components/ClayStageCanvas';
import { Emoji } from '@/components/Emoji';
import { useWardrobe } from '@/hooks/useGamification';
import { claySound } from '@/lib/clay/clay-sound';
import type { PadHopSceneLive } from '@/lib/clay/scenes/pad-hop-scene';
import { getColorItem } from '@/lib/gamification-catalog';
import { doRecordGameRun } from '@/lib/gamification-store';
import type { HopCmd } from '@/lib/games/pad-hop-logic';

const KEY_MAP: Record<string, HopCmd> = {
  ArrowUp: 'up',
  KeyW: 'up',
  Space: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

export default function PadHopGamePage() {
  const router = useRouter();
  const wardrobe = useWardrobe();
  const color = getColorItem(wardrobe.equippedColor);

  const liveRef = useRef<PadHopSceneLive | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const endedRef = useRef(false);
  const lastScoreRef = useRef(0);

  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'over'>('ready');
  const [cause, setCause] = useState<'splash' | 'reeds' | null>(null);
  const [bonusCoins, setBonusCoins] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const muted = useSyncExternalStore(
    cb => claySound.subscribe(cb),
    () => claySound.muted,
    () => false,
  );

  const sceneKey = `padhop-${wardrobe.equippedColor}-${wardrobe.equippedAccessory}`;

  const loadScene = useCallback(async () => {
    const { createPadHopScene } = await import('@/lib/clay/scenes/pad-hop-scene');
    return createPadHopScene({
      colorHex: color.hex,
      accessory: wardrobe.equippedAccessory,
      seed: 42,
    });
  }, [color.hex, wardrobe.equippedAccessory]);

  const handleReady = useCallback((stage: MountedStage) => {
    liveRef.current = stage.live as PadHopSceneLive;
  }, []);

  const triggerCmd = useCallback((cmd: HopCmd) => {
    claySound.unlock();
    const live = liveRef.current;
    if (!live) return;
    if (live.game.state === 'over') {
      if (live.game.overAt != null && live.game.t - live.game.overAt > 0.5) {
        live.restart();
        endedRef.current = false;
        lastScoreRef.current = 0;
        setScore(0);
        setPhase('ready');
        setCause(null);
        setBonusCoins(0);
        setIsNewBest(false);
      }
      return;
    }
    if (live.press(cmd)) {
      claySound.plop();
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
    setScore(0);
    setPhase('ready');
    setCause(null);
    setBonusCoins(0);
    setIsNewBest(false);
  }, []);

  // Capture-phase keyboard handler so Space hops instead of scrolling/pausing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyM' && !e.repeat) {
        claySound.toggle();
        return;
      }
      const cmd = KEY_MAP[e.code];
      if (cmd) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) triggerCmd(cmd);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [triggerCmd]);

  // Poll game score/end state once per animation frame (only calls setState on changes)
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
      if (g.state === 'over' && !endedRef.current) {
        endedRef.current = true;
        if (g.cause === 'splash') claySound.splash();
        else claySound.thud();
        const res = doRecordGameRun('padHop', g.score);
        setCause(g.cause);
        setBonusCoins(res.coinsEarned);
        setIsNewBest(res.isNewBest);
        setPhase('over');
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#bfe3d6] select-none">
      <div
        className="w-full h-full"
        onPointerDown={e => {
          claySound.unlock();
          swipeStartRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={e => {
          const start = swipeStartRef.current;
          if (!start) return;
          swipeStartRef.current = null;
          const dx = e.clientX - start.x;
          const dy = e.clientY - start.y;
          if (Math.hypot(dx, dy) < 24) {
            triggerCmd('up');
            return;
          }
          if (Math.abs(dx) > Math.abs(dy)) {
            triggerCmd(dx > 0 ? 'right' : 'left');
          } else {
            triggerCmd(dy > 0 ? 'down' : 'up');
          }
        }}
      >
        <ClayStageCanvas
          sceneKey={sceneKey}
          loadScene={loadScene}
          onReady={handleReady}
          interactive
          maxPixels={1.0e6}
          ariaLabel="Tama Pad Hop 3D clay pond game"
          className="w-full h-full"
        />
      </div>

      {/* Top HUD */}
      <div className="pointer-events-none fixed top-3 left-3 right-3 flex items-center justify-between gap-2 z-10">
        <button
          onClick={() => router.push('/games')}
          className="pointer-events-auto clay-pill bg-white/90 text-tama-ink font-black px-3.5 py-2 rounded-2xl text-sm flex items-center gap-1"
          aria-label="Back to Free Games"
        >
          ← Games
        </button>

        <div className="flex items-center gap-2" aria-live="polite">
          <span className="clay-pill bg-white/95 text-tama-ink font-black px-3.5 py-2 rounded-2xl text-sm">
            <span className="text-tama-ink/50 text-xs mr-1.5">ROWS</span>
            {score}
          </span>
          <span className="clay-pill bg-amber-200/95 text-tama-ink font-black px-3.5 py-2 rounded-2xl text-sm">
            <span className="text-tama-ink/50 text-xs mr-1.5">BEST</span>
            {wardrobe.gameStats.padHopBest}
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

      {/* Start Overlay Card */}
      {phase === 'ready' && (
        <div className="pointer-events-none fixed inset-x-0 top-20 flex justify-center px-4 z-10">
          <div className="clay-card bg-white/95 rounded-3xl px-6 py-4 text-center max-w-xs">
            <h1 className="text-2xl font-black text-tama-ink flex items-center justify-center gap-2">
              <Emoji emoji="🐸" size={26} /> Tama Pad Hop
            </h1>
            <p className="text-tama-ink/70 text-xs font-bold mt-1">
              Tap or press ↑ / Space / W to hop across the clay lily pads!
            </p>
          </div>
        </div>
      )}

      {/* Gentle End / Retry Overlay */}
      {phase === 'over' && (
        <div className="fixed inset-0 flex items-center justify-center px-4 z-20 pointer-events-none">
          <div className="pointer-events-auto clay-card bg-white rounded-3xl p-6 text-center max-w-xs w-full flex flex-col items-center gap-3">
            <Emoji emoji={cause === 'splash' ? '💦' : '🌿'} size={48} />
            <h2 className="text-2xl font-black text-tama-ink">
              {cause === 'splash' ? 'Splash!' : 'Into the reeds!'}
            </h2>
            <p className="text-tama-ink/75 font-bold text-sm">
              You hopped <span className="font-black text-emerald-600">{score}</span>{' '}
              {score === 1 ? 'row' : 'rows'}
              {isNewBest ? ' — brand new best! 🎉' : '!'}
            </p>
            {bonusCoins > 0 && (
              <div className="clay-pill bg-amber-200 text-tama-ink font-black px-4 py-1.5 rounded-full text-xs">
                🪙 +{bonusCoins} Bonus Star Coin!
              </div>
            )}
            <div className="flex gap-2.5 w-full pt-1">
              <button
                onClick={handleRestart}
                className="clay-btn flex-1 bg-emerald-500 text-white font-black py-3 rounded-2xl text-base"
              >
                Hop Again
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

      {/* Kid-friendly touch D-pad */}
      <div className="fixed bottom-4 inset-x-4 flex items-end justify-between pointer-events-none z-10">
        <div className="pointer-events-auto flex gap-2">
          <button
            type="button"
            onPointerDown={e => { e.stopPropagation(); triggerCmd('left'); }}
            className="clay-btn w-14 h-14 rounded-2xl bg-white/90 text-tama-ink font-black text-2xl flex items-center justify-center"
            aria-label="Hop left"
          >
            ←
          </button>
          <button
            type="button"
            onPointerDown={e => { e.stopPropagation(); triggerCmd('right'); }}
            className="clay-btn w-14 h-14 rounded-2xl bg-white/90 text-tama-ink font-black text-2xl flex items-center justify-center"
            aria-label="Hop right"
          >
            →
          </button>
        </div>
        <button
          type="button"
          onPointerDown={e => { e.stopPropagation(); triggerCmd('up'); }}
          className="pointer-events-auto clay-btn h-16 px-7 rounded-2xl bg-emerald-500 text-white font-black text-xl flex items-center gap-2"
          aria-label="Hop forward"
        >
          HOP ↑
        </button>
      </div>
    </main>
  );
}
