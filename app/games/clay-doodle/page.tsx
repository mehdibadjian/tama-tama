'use client';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import type { MountedStage } from 'claymation';
import { ClayStageCanvas } from '@/components/ClayStageCanvas';
import { Emoji } from '@/components/Emoji';
import { claySound } from '@/lib/clay/clay-sound';
import type { DoodleBuddySceneLive } from '@/lib/clay/scenes/doodle-buddy-scene';
import { doRecordGameRun } from '@/lib/gamification-store';
import {
  DOODLES_KEY,
  DOODLE_ACTS,
  DOODLE_COLORS,
  DOODLE_PRESETS,
  DOODLE_STICKERS,
  MAX_SAVED_DOODLES,
  normalizeCanvasStroke,
  parseSavedDoodles,
  prependSavedDoodle,
  type DoodleActName,
  type DoodlePoint,
  type DoodleStickerName,
  type DoodleStroke,
  type SavedDoodleBuddy,
} from '@/lib/games/doodle-storage';
import { readStore, subscribeStore, writeStore } from '@/lib/local-store';

const EMPTY_SAVED: SavedDoodleBuddy[] = [];

function getSavedList(): SavedDoodleBuddy[] {
  return readStore<SavedDoodleBuddy[]>(
    DOODLES_KEY,
    raw => (Array.isArray(raw) ? parseSavedDoodles(JSON.stringify(raw)) : EMPTY_SAVED),
    EMPTY_SAVED,
  );
}

export default function ClayDoodleGamePage() {
  const router = useRouter();
  const savedBuddies = useSyncExternalStore(
    cb => subscribeStore(DOODLES_KEY, cb),
    getSavedList,
    () => EMPTY_SAVED,
  );

  const [mode, setMode] = useState<'draw' | 'live'>('draw');
  const [selectedColor, setSelectedColor] = useState(DOODLE_COLORS[0]);
  const [strokes, setStrokes] = useState<DoodleStroke[]>(DOODLE_PRESETS[0].strokes);
  const [stickers, setStickers] = useState<DoodleStickerName[]>([]);
  const [seed, setSeed] = useState(3);
  const [buddyName, setBuddyName] = useState('Clay Buddy');
  const [message, setMessage] = useState('');
  const [bonusCoins, setBonusCoins] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef<DoodlePoint[] | null>(null);
  const liveRef = useRef<DoodleBuddySceneLive | null>(null);

  // Redraw 2D sketch preview whenever strokes change
  useEffect(() => {
    if (mode !== 'draw') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle tabletop paper floor guide
    ctx.fillStyle = '#E8DFCF';
    ctx.fillRect(0, h - 22, w, 22);

    const toPx = ([wx, wy]: DoodlePoint): [number, number] => [
      ((wx / 2.2) + 0.5) * w,
      (1 - (wy - 0.1) / 1.9) * h,
    ];

    for (const stroke of strokes) {
      if (stroke.points.length < 2) continue;
      ctx.beginPath();
      const [x0, y0] = toPx(stroke.points[0]);
      ctx.moveTo(x0, y0);
      for (let i = 1; i < stroke.points.length; i++) {
        const [x, y] = toPx(stroke.points[i]);
        ctx.lineTo(x, y);
      }
      const hex = '#' + stroke.color.toString(16).padStart(6, '0');
      ctx.strokeStyle = hex;
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Soft highlight if closed loop
      const first = stroke.points[0];
      const last = stroke.points[stroke.points.length - 1];
      if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.35) {
        ctx.fillStyle = hex + '33';
        ctx.fill();
      }
    }
  }, [strokes, mode]);

  function getCanvasPoint(e: React.PointerEvent<HTMLCanvasElement>): DoodlePoint {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = e.currentTarget.width / Math.max(1, rect.width);
    const scaleY = e.currentTarget.height / Math.max(1, rect.height);
    return [(e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY];
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    claySound.unlock();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    drawingRef.current = [pt];
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const pt = getCanvasPoint(e);
    const list = drawingRef.current;
    list.push(pt);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx && list.length >= 2) {
      const prev = list[list.length - 2];
      ctx.beginPath();
      ctx.moveTo(prev[0], prev[1]);
      ctx.lineTo(pt[0], pt[1]);
      ctx.strokeStyle = selectedColor.css;
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  function handlePointerUp() {
    const raw = drawingRef.current;
    drawingRef.current = null;
    const canvas = canvasRef.current;
    if (!raw || !canvas) return;
    const normalized = normalizeCanvasStroke(raw, canvas.width, canvas.height);
    if (normalized) {
      setStrokes(prev => [...prev, { points: normalized, color: selectedColor.hex }]);
      setMessage('');
    }
  }

  function makeItClay(customStrokes?: DoodleStroke[], customStickers?: DoodleStickerName[], label?: string) {
    const targetStrokes = customStrokes ?? strokes;
    if (targetStrokes.length === 0) {
      setMessage('Draw a shape or pick a starter buddy first!');
      return;
    }
    claySound.sparkle();
    const res = doRecordGameRun('clayDoodle', 1);
    setBonusCoins(res.coinsEarned);
    setStrokes(targetStrokes);
    setStickers(customStickers ?? []);
    if (label) setBuddyName(label);
    setSeed(s => s + 1);
    setMessage('');
    setMode('live');
  }

  const sceneKey = `doodle-${seed}`;
  const loadScene = useCallback(async () => {
    const { createDoodleBuddyScene } = await import('@/lib/clay/scenes/doodle-buddy-scene');
    return createDoodleBuddyScene({
      strokes,
      initialStickers: stickers,
      seed,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  const handleReady = useCallback((stage: MountedStage) => {
    liveRef.current = stage.live as DoodleBuddySceneLive;
  }, []);

  function playAct(name: DoodleActName) {
    claySound.plop();
    liveRef.current?.playAct(name);
  }

  function addSticker(name: DoodleStickerName) {
    claySound.coin();
    setStickers(prev => [...prev, name]);
    liveRef.current?.addSticker(name);
  }

  function clearStickers() {
    claySound.plop();
    setStickers([]);
    liveRef.current?.clearStickers();
  }

  function handleSaveBuddy() {
    claySound.sparkle();
    const buddy: SavedDoodleBuddy = {
      id: `doodle-${Date.now()}`,
      name: buddyName.trim() || `Buddy #${savedBuddies.length + 1}`,
      createdAt: Date.now(),
      strokes,
      stickers,
    };
    const next = prependSavedDoodle(savedBuddies, buddy);
    writeStore(DOODLES_KEY, next);
    setMessage(`Saved "${buddy.name}" (${next.length}/${MAX_SAVED_DOODLES})!`);
  }

  return (
    <main className="min-h-screen bg-[#f3ecdf] p-4 sm:p-6 pb-20">
      <div className="max-w-lg mx-auto flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/games')}
            className="clay-pill bg-white text-tama-ink font-black px-3.5 py-2 rounded-2xl text-sm"
            aria-label="Back to Free Games"
          >
            ← Games
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl font-black text-tama-ink leading-tight truncate">
              Clay Doodle Buddy
            </h1>
            <p className="text-tama-ink/60 text-xs font-bold">
              Draw it flat, watch it puff into 3D clay!
            </p>
          </div>
          {mode === 'live' && (
            <button
              onClick={() => setMode('draw')}
              className="clay-pill bg-orange-400 text-white font-black px-3.5 py-2 rounded-2xl text-sm"
            >
              Draw New
            </button>
          )}
        </div>

        {mode === 'draw' ? (
          <>
            {/* Preset Starters */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {DOODLE_PRESETS.map(p => (
                <button
                  key={p.id}
                  onClick={() => {
                    claySound.plop();
                    setStrokes(p.strokes);
                    setBuddyName(p.label);
                    setMessage('');
                  }}
                  className="clay-pill flex-none bg-white text-tama-ink font-black text-xs px-3.5 py-2 rounded-full flex items-center gap-1.5"
                >
                  <Emoji emoji={p.emoji} size={18} />
                  {p.label}
                </button>
              ))}
            </div>

            {/* Sketch Canvas */}
            <div className="clay-card bg-[#fffaf2] rounded-[2rem] border-4 border-white overflow-hidden relative">
              <canvas
                ref={canvasRef}
                width={420}
                height={360}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="block w-full aspect-[7/6] touch-none cursor-crosshair"
              />
              {strokes.length === 0 && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <p className="text-tama-ink/40 font-black text-base">
                    Draw a closed shape here!
                  </p>
                </div>
              )}
            </div>

            {/* Color Palette */}
            <div className="clay-card bg-white rounded-3xl p-3 flex items-center justify-between gap-1.5 flex-wrap">
              {DOODLE_COLORS.map(c => (
                <button
                  key={c.id}
                  onClick={() => setSelectedColor(c)}
                  aria-label={`${c.label} clay`}
                  className={`w-9 h-9 rounded-full border-3 transition-transform ${
                    selectedColor.id === c.id ? 'border-tama-ink scale-110' : 'border-white'
                  }`}
                  style={{ backgroundColor: c.css }}
                />
              ))}
            </div>

            {/* Draw Actions */}
            <div className="flex gap-2.5">
              <button
                onClick={() => setStrokes(s => s.slice(0, -1))}
                className="clay-btn bg-white text-tama-ink font-black px-4 py-3.5 rounded-2xl text-sm"
              >
                Undo
              </button>
              <button
                onClick={() => setStrokes([])}
                className="clay-btn bg-white text-tama-ink font-black px-4 py-3.5 rounded-2xl text-sm"
              >
                Clear
              </button>
              <button
                onClick={() => makeItClay()}
                className="clay-btn flex-1 bg-orange-500 text-white font-black py-3.5 rounded-2xl text-lg flex items-center justify-center gap-2"
              >
                <Emoji emoji="✨" size={20} /> Make it Clay!
              </button>
            </div>

            {message && (
              <p className="text-center text-sm font-black text-orange-600">{message}</p>
            )}

            {/* Saved Buddies Shelf */}
            {savedBuddies.length > 0 && (
              <section className="clay-card bg-white rounded-3xl p-4 flex flex-col gap-2.5">
                <h2 className="font-black text-tama-ink text-sm">
                  Saved Clay Buddies ({savedBuddies.length}/{MAX_SAVED_DOODLES})
                </h2>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {savedBuddies.map(b => (
                    <button
                      key={b.id}
                      onClick={() => makeItClay(b.strokes, b.stickers, b.name)}
                      className="clay-pill flex-none bg-[#f3ecdf] text-tama-ink font-black text-xs px-3.5 py-2.5 rounded-2xl"
                    >
                      🧸 {b.name}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <>
            {/* Live 3D Living Clay Creature */}
            <div
              className="relative clay-card rounded-[2rem] border-4 border-white overflow-hidden"
              onPointerDown={() => {
                claySound.giggle();
                liveRef.current?.nudge();
              }}
            >
              <ClayStageCanvas
                sceneKey={sceneKey}
                loadScene={loadScene}
                onReady={handleReady}
                interactive
                maxPixels={1.4e6}
                ariaLabel={`Your 3D clay creature ${buddyName}`}
                className="w-full h-72 sm:h-80"
              />
              {bonusCoins > 0 && (
                <div className="pointer-events-none absolute top-3 right-3 clay-pill bg-amber-300 text-tama-ink text-xs font-black px-3 py-1.5 rounded-full">
                  🪙 +{bonusCoins} Bonus Coin!
                </div>
              )}
            </div>

            <p className="text-center text-xs font-extrabold text-tama-ink/60">
              {message || 'Tap your creature to make it giggle, or pick an act below!'}
            </p>

            {/* Acts Strip */}
            <section className="clay-card bg-white rounded-3xl p-4 flex flex-col gap-2.5">
              <h2 className="font-black text-tama-ink text-sm">Make It Move!</h2>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {DOODLE_ACTS.map(a => (
                  <button
                    key={a.name}
                    onClick={() => playAct(a.name)}
                    className="clay-pill flex-none bg-tama-blue/20 text-tama-ink font-black text-xs px-3.5 py-2.5 rounded-2xl flex items-center gap-1.5"
                  >
                    <Emoji emoji={a.emoji} size={18} />
                    {a.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Stickers Strip */}
            <section className="clay-card bg-white rounded-3xl p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-black text-tama-ink text-sm">Stick On Clay Props</h2>
                {stickers.length > 0 && (
                  <button
                    onClick={clearStickers}
                    className="text-xs font-black text-tama-purple"
                  >
                    Clear props
                  </button>
                )}
              </div>
              <div className="grid grid-cols-5 gap-2">
                {DOODLE_STICKERS.map(st => (
                  <button
                    key={st.name}
                    onClick={() => addSticker(st.name)}
                    className="clay-pill bg-[#f8f3ea] rounded-2xl py-2.5 flex flex-col items-center gap-0.5 text-[10px] font-black text-tama-ink"
                  >
                    <Emoji emoji={st.emoji} size={22} />
                    <span className="truncate w-full text-center px-0.5">{st.label}</span>
                  </button>
                ))}
              </div>
            </section>

            {/* Save & Name Row */}
            <div className="clay-card bg-white rounded-3xl p-3 flex gap-2">
              <input
                value={buddyName}
                onChange={e => setBuddyName(e.target.value)}
                maxLength={20}
                placeholder="Name your buddy"
                aria-label="Buddy name"
                className="flex-1 bg-[#f8f3ea] rounded-2xl px-3.5 py-2.5 text-sm font-black text-tama-ink focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
              <button
                onClick={handleSaveBuddy}
                className="clay-btn bg-emerald-500 text-white font-black px-5 py-2.5 rounded-2xl text-sm"
              >
                Save
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
