'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { MountedStage, SceneMeta, SceneModule } from 'claymation';
import { disposeMountedStage } from '@/lib/clay/stage-host';

export interface ClayStageCanvasProps {
  /** Key that triggers clean unmount/remount when the scene config changes. */
  sceneKey: string;
  /** Async loader so Three.js / claymation never enter SSR bundles. */
  loadScene: () => Promise<SceneModule>;
  /** Games always run live regardless of reduced-motion; decorative stages respect it. */
  interactive?: boolean;
  /** Show a subtle play/pause toggle on decorative stages (WCAG 2.2.2). */
  showPauseToggle?: boolean;
  /** Optional transparent background if clear backdrop is desired. */
  clear?: boolean;
  /** Cap rendered pixels for snappy mobile/tablet performance. */
  maxPixels?: number;
  /** Override meta fields (e.g. lens). */
  overrides?: Partial<SceneMeta>;
  /** Accessible description of the 3D scene. */
  ariaLabel?: string;
  className?: string;
  /** Friendly fallback rendered if WebGL is unavailable or scene loading fails. */
  fallback?: ReactNode;
  /** Called once the live stage finishes sculpting and mounts. */
  onReady?: (stage: MountedStage) => void;
  /** Called if WebGL or scene loading fails. */
  onError?: (err: Error) => void;
  /** Show a brief sculpting note while building meshes. */
  loadingLabel?: string;
}

export function ClayStageCanvas({
  sceneKey,
  loadScene,
  interactive = false,
  showPauseToggle = false,
  clear = false,
  maxPixels = 1.5e6,
  overrides,
  ariaLabel = 'Interactive 3D clay scene',
  className = '',
  fallback = null,
  onReady,
  onError,
  loadingLabel = 'Rolling the clay…',
}: ClayStageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<MountedStage | null>(null);
  const userPausedRef = useRef(false);
  const loadSceneRef = useRef(loadScene);
  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);
  const overridesRef = useRef(overrides);

  useEffect(() => {
    loadSceneRef.current = loadScene;
    onReadyRef.current = onReady;
    onErrorRef.current = onError;
    overridesRef.current = overrides;
  });

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let observer: IntersectionObserver | null = null;
    userPausedRef.current = false;

    async function mount() {
      try {
        const [{ mountStage }, mod] = await Promise.all([
          import('claymation/mount'),
          loadSceneRef.current(),
        ]);
        if (cancelled || !canvasRef.current) return;

        const mounted = await mountStage({
          scene: mod,
          canvas: canvasRef.current,
          clear,
          maxPixels,
          pixelRatio: 2,
          keys: false,
          overrides: overridesRef.current,
        });

        if (cancelled) {
          disposeMountedStage(mounted);
          return;
        }

        stageRef.current = mounted;
        if (interactive) {
          mounted.play();
          setPaused(false);
        } else {
          const reduced =
            typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          if (reduced) {
            mounted.pause();
            setPaused(true);
          } else {
            mounted.play();
            setPaused(false);
          }
          if (typeof IntersectionObserver !== 'undefined') {
            observer = new IntersectionObserver(entries => {
              const entry = entries[0];
              if (!stageRef.current || userPausedRef.current) return;
              if (entry.isIntersecting) {
                stageRef.current.play();
              } else {
                stageRef.current.pause();
              }
            });
            observer.observe(canvasRef.current);
          }
        }

        setStatus('ready');
        onReadyRef.current?.(mounted);
      } catch (err) {
        if (cancelled) return;
        const error = err instanceof Error ? err : new Error(String(err));
        setErrorMsg(error.message);
        setStatus('error');
        onErrorRef.current?.(error);
      }
    }

    setStatus('loading');
    setErrorMsg('');
    void mount();

    return () => {
      cancelled = true;
      observer?.disconnect();
      if (stageRef.current) {
        disposeMountedStage(stageRef.current);
        stageRef.current = null;
      }
    };
  }, [sceneKey, clear, maxPixels, interactive]);

  function togglePause() {
    const s = stageRef.current;
    if (!s) return;
    if (paused) {
      userPausedRef.current = false;
      s.play();
      setPaused(false);
    } else {
      userPausedRef.current = true;
      s.pause();
      setPaused(true);
    }
  }

  if (status === 'error' && fallback) {
    return <div className={className}>{fallback}</div>;
  }

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={ariaLabel}
        className="block w-full h-full touch-none"
      />
      {status === 'loading' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/25 backdrop-blur-[2px]">
          <span className="clay-pill bg-white/90 text-tama-ink text-xs font-black px-3.5 py-1.5 rounded-full">
            {loadingLabel}
          </span>
        </div>
      )}
      {status === 'error' && !fallback && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/85 p-4 text-center">
          <p className="text-tama-ink text-sm font-bold max-w-xs">
            {/webgl/i.test(errorMsg)
              ? 'WebGL is turned off on this browser. Try another browser to see the 3D clay!'
              : 'The 3D clay could not finish loading right now. Tap below to reload.'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="clay-pill bg-tama-pink text-white text-xs font-black px-4 py-2 rounded-full"
          >
            Reload
          </button>
        </div>
      )}
      {showPauseToggle && status === 'ready' && !interactive && (
        <button
          type="button"
          onClick={e => {
            e.stopPropagation();
            togglePause();
          }}
          aria-label={paused ? 'Play clay animation' : 'Pause clay animation'}
          className="clay-pill absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full bg-white/85 text-tama-ink text-xs font-black flex items-center justify-center"
        >
          {paused ? '▶' : '❚❚'}
        </button>
      )}
    </div>
  );
}
