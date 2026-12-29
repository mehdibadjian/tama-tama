'use client';
import { useCallback, useEffect, useRef } from 'react';
import type { MountedStage } from 'claymation';
import { ClayStageCanvas } from '@/components/ClayStageCanvas';
import { TamaCharacter } from '@/components/TamaCharacter';
import { claySound } from '@/lib/clay/clay-sound';
import type { TamaAct, TamaPetSceneLive } from '@/lib/clay/scenes/tama-pet-scene';
import { getColorItem, getThemeItem } from '@/lib/gamification-catalog';
import type { ClayAccessoryId, ClayColorId, ClayThemeId } from '@/lib/gamification-types';

const TAP_ACTS: TamaAct[] = ['hop', 'wave', 'giggle', 'dance'];

export interface ClayTamaStageProps {
  colorId: ClayColorId;
  accessoryId: ClayAccessoryId;
  themeId: ClayThemeId;
  actTrigger?: { id: number; act: TamaAct } | null;
  onInteract?: () => void;
  compact?: boolean;
  className?: string;
}

export function ClayTamaStage({
  colorId,
  accessoryId,
  themeId,
  actTrigger = null,
  onInteract,
  compact = false,
  className = '',
}: ClayTamaStageProps) {
  const liveRef = useRef<TamaPetSceneLive | null>(null);
  const tapCountRef = useRef(0);
  const color = getColorItem(colorId);
  const theme = getThemeItem(themeId);
  const sceneKey = `${colorId}-${accessoryId}-${themeId}-${compact ? 'c' : 'f'}`;

  const loadScene = useCallback(async () => {
    const { createTamaPetScene } = await import('@/lib/clay/scenes/tama-pet-scene');
    return createTamaPetScene({
      colorHex: color.hex,
      accessory: accessoryId,
      theme: themeId,
      compact,
    });
  }, [color.hex, accessoryId, themeId, compact]);

  const handleReady = useCallback((stage: MountedStage) => {
    liveRef.current = stage.live as TamaPetSceneLive;
  }, []);

  useEffect(() => {
    if (!actTrigger || !liveRef.current) return;
    liveRef.current.triggerAct(actTrigger.act);
  }, [actTrigger]);

  function handlePointerDown() {
    claySound.unlock();
    const act = TAP_ACTS[tapCountRef.current % TAP_ACTS.length];
    tapCountRef.current += 1;
    if (act === 'giggle') claySound.giggle();
    else claySound.plop();
    liveRef.current?.triggerAct(act);
    onInteract?.();
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    liveRef.current?.setLook(nx, -ny);
  }

  function handlePointerLeave() {
    liveRef.current?.setLook(0, 0);
  }

  return (
    <div
      className={`cursor-pointer select-none ${className}`}
      style={{ backgroundColor: theme.backdropCss }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      role="button"
      tabIndex={0}
      aria-label="Tap Tama to play"
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handlePointerDown();
        }
      }}
    >
      <ClayStageCanvas
        sceneKey={sceneKey}
        loadScene={loadScene}
        onReady={handleReady}
        showPauseToggle={!compact}
        maxPixels={compact ? 9e5 : 1.5e6}
        ariaLabel={`3D clay Tama wearing ${accessoryId} in ${theme.label}`}
        className="w-full h-full"
        fallback={
          <div className="w-full h-full flex items-center justify-center">
            <TamaCharacter size={compact ? 180 : 210} bounce wave />
          </div>
        }
      />
    </div>
  );
}
