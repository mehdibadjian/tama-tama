'use client';
import { useSyncExternalStore } from 'react';
import { DEFAULT_WARDROBE } from '@/lib/gamification-catalog';
import { getWardrobe, subscribeWardrobe } from '@/lib/gamification-store';
import type { TamaWardrobeState } from '@/lib/gamification-types';

/** Reactive subscription to Tama's clay wardrobe, XP, daily quests, and free game stats. */
export function useWardrobe(): TamaWardrobeState {
  return useSyncExternalStore(subscribeWardrobe, getWardrobe, () => DEFAULT_WARDROBE);
}
