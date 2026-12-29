import { DEFAULT_WARDROBE } from './gamification-catalog';
import {
  claimDailyQuest,
  ensureDailyReset,
  feedTama,
  grantLearningReward,
  napTama,
  petTama,
  recordFreeGameRun,
  selectOrBuyAccessory,
  selectOrBuyColor,
  selectOrBuyTheme,
  syncP1Gamification,
} from './gamification-logic';
import type {
  ClayAccessoryId,
  ClayColorId,
  ClayThemeId,
  ClayTreatId,
  DailyQuestId,
  FreeGameId,
  TamaWardrobeState,
} from './gamification-types';
import { readStore, subscribeStore, writeStore } from './local-store';
import { todayKey } from './p1-progress';
import { getPetState, savePetState } from './pet-state';

export const WARDROBE_KEY = 'tama-tama-wardrobe';

function mergeWardrobe(raw: unknown): TamaWardrobeState {
  if (!raw || typeof raw !== 'object') return DEFAULT_WARDROBE;
  const p = raw as Partial<TamaWardrobeState>;
  return {
    ...DEFAULT_WARDROBE,
    ...p,
    unlockedColors: Array.isArray(p.unlockedColors) && p.unlockedColors.length > 0
      ? p.unlockedColors
      : DEFAULT_WARDROBE.unlockedColors,
    unlockedAccessories: Array.isArray(p.unlockedAccessories) && p.unlockedAccessories.length > 0
      ? p.unlockedAccessories
      : DEFAULT_WARDROBE.unlockedAccessories,
    unlockedThemes: Array.isArray(p.unlockedThemes) && p.unlockedThemes.length > 0
      ? p.unlockedThemes
      : DEFAULT_WARDROBE.unlockedThemes,
    dailyQuests: {
      ...DEFAULT_WARDROBE.dailyQuests,
      ...(p.dailyQuests ?? {}),
      claimed: Array.isArray(p.dailyQuests?.claimed) ? p.dailyQuests.claimed : [],
    },
    dailyLearningCoins:
      p.dailyLearningCoins && typeof p.dailyLearningCoins === 'object'
        ? p.dailyLearningCoins
        : {},
    gameStats: {
      ...DEFAULT_WARDROBE.gameStats,
      ...(p.gameStats ?? {}),
    },
  };
}

export function getWardrobe(): TamaWardrobeState {
  return readStore<TamaWardrobeState>(WARDROBE_KEY, mergeWardrobe, DEFAULT_WARDROBE);
}

export function saveWardrobe(state: TamaWardrobeState): void {
  writeStore(WARDROBE_KEY, state);
}

export function subscribeWardrobe(listener: () => void): () => void {
  return subscribeStore(WARDROBE_KEY, listener);
}

export function doSyncP1Gamification(stars: number, now: Date = new Date()): TamaWardrobeState {
  const next = syncP1Gamification(getWardrobe(), stars, todayKey(now));
  saveWardrobe(next);
  return next;
}

export function doGrantLearningReward(sourceKey: string, stars: number, now: Date = new Date()) {
  const res = grantLearningReward(getPetState(), getWardrobe(), sourceKey, stars, todayKey(now));
  savePetState(res.pet);
  saveWardrobe(res.wardrobe);
  return res;
}

export function doFeedTama(treatId: ClayTreatId, now: Date = new Date()) {
  const res = feedTama(getPetState(), getWardrobe(), treatId, todayKey(now));
  if (res.ok) {
    savePetState(res.pet);
    saveWardrobe(res.wardrobe);
  } else {
    saveWardrobe(ensureDailyReset(res.wardrobe, todayKey(now)));
  }
  return res;
}

export function doPetTama(now: Date = new Date()) {
  const res = petTama(getPetState(), getWardrobe(), todayKey(now));
  savePetState(res.pet);
  saveWardrobe(res.wardrobe);
  return res;
}

export function doNapTama(now: Date = new Date()) {
  const res = napTama(getPetState(), getWardrobe(), todayKey(now));
  savePetState(res.pet);
  saveWardrobe(res.wardrobe);
  return res;
}

export function doSelectColor(colorId: ClayColorId) {
  const res = selectOrBuyColor(getPetState(), getWardrobe(), colorId);
  if (res.ok) {
    savePetState(res.pet);
    saveWardrobe(res.wardrobe);
  }
  return res;
}

export function doSelectAccessory(accessoryId: ClayAccessoryId) {
  const res = selectOrBuyAccessory(getPetState(), getWardrobe(), accessoryId);
  if (res.ok) {
    savePetState(res.pet);
    saveWardrobe(res.wardrobe);
  }
  return res;
}

export function doSelectTheme(themeId: ClayThemeId) {
  const res = selectOrBuyTheme(getPetState(), getWardrobe(), themeId);
  if (res.ok) {
    savePetState(res.pet);
    saveWardrobe(res.wardrobe);
  }
  return res;
}

export function doClaimDailyQuest(questId: DailyQuestId, now: Date = new Date()) {
  const res = claimDailyQuest(getPetState(), getWardrobe(), questId, todayKey(now));
  if (res.ok) {
    savePetState(res.pet);
    saveWardrobe(res.wardrobe);
  }
  return res;
}

export function doRecordGameRun(gameId: FreeGameId, score: number, now: Date = new Date()) {
  const res = recordFreeGameRun(getPetState(), getWardrobe(), gameId, score, todayKey(now));
  savePetState(res.pet);
  saveWardrobe(res.wardrobe);
  return res;
}
