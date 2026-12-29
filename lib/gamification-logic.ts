import type { PetState } from './p1-curriculum-types';
import {
  TAMA_STAGES,
  getAccessoryItem,
  getColorItem,
  getThemeItem,
  getTreatItem,
  type TamaStageInfo,
} from './gamification-catalog';
import type {
  ClayAccessoryId,
  ClayColorId,
  ClayThemeId,
  ClayTreatId,
  DailyQuestId,
  FreeGameId,
  TamaWardrobeState,
} from './gamification-types';

export const DAILY_LEARNING_COIN_CAP = 3;
export const DAILY_GAME_COIN_CAP = 3;
export const QUEST_COIN_REWARD = 2;
export const QUEST_XP_REWARD = 15;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

const PET_LINES = [
  'Heehee, that tickles! I love hanging out with you! 💕',
  'Pat pat! Ready to learn and play! 🌟',
  'So warm and squishy! Thank you! 🥰',
];

const NAP_LINES = [
  'Zzz... what a cozy clay nap! Energy is back! ⚡',
  'Stretch! I feel so rested and bouncy again! 🌤️',
];

export interface StageProgress {
  stage: TamaStageInfo;
  nextStage: TamaStageInfo | null;
  progressPct: number;
  xpIntoStage: number;
  xpForNext: number;
}

export function stageForXp(xp: number): StageProgress {
  const safeXp = Math.max(0, Math.floor(xp));
  let idx = 0;
  for (let i = 0; i < TAMA_STAGES.length; i++) {
    if (safeXp >= TAMA_STAGES[i].minXp) idx = i;
  }
  const stage = TAMA_STAGES[idx];
  const nextStage = TAMA_STAGES[idx + 1] ?? null;
  if (!nextStage) {
    return {
      stage,
      nextStage: null,
      progressPct: 100,
      xpIntoStage: safeXp - stage.minXp,
      xpForNext: 0,
    };
  }
  const xpForNext = nextStage.minXp - stage.minXp;
  const xpIntoStage = safeXp - stage.minXp;
  return {
    stage,
    nextStage,
    progressPct: clamp(Math.round((xpIntoStage / xpForNext) * 100), 0, 100),
    xpIntoStage,
    xpForNext,
  };
}

export function ensureDailyReset(wardrobe: TamaWardrobeState, dateKey: string): TamaWardrobeState {
  if (wardrobe.dailyQuestsDate === dateKey) return wardrobe;
  return {
    ...wardrobe,
    dailyQuestsDate: dateKey,
    dailyQuests: {
      learn: false,
      care: false,
      play: false,
      claimed: [],
    },
    dailyLearningCoins: {},
    dailyGameCoins: 0,
  };
}

export function syncP1Gamification(
  wardrobe: TamaWardrobeState,
  stars: number,
  dateKey: string,
): TamaWardrobeState {
  const fresh = ensureDailyReset(wardrobe, dateKey);
  const xpGain = Math.max(5, Math.max(0, Math.floor(stars)) * 10);
  return {
    ...fresh,
    xp: fresh.xp + xpGain,
    dailyQuests: {
      ...fresh.dailyQuests,
      learn: true,
    },
  };
}

export function grantLearningReward(
  pet: PetState,
  wardrobe: TamaWardrobeState,
  sourceKey: string,
  stars: number,
  dateKey: string,
): { pet: PetState; wardrobe: TamaWardrobeState; coinsEarned: number } {
  const fresh = ensureDailyReset(wardrobe, dateKey);
  const paidToday = fresh.dailyLearningCoins[sourceKey] ?? 0;
  const remaining = Math.max(0, DAILY_LEARNING_COIN_CAP - paidToday);
  const safeStars = Math.max(0, Math.floor(stars));
  const coinsEarned = Math.min(safeStars, remaining);
  const xpGain = Math.max(5, safeStars * 10);

  const nextPet: PetState = {
    ...pet,
    wisdom: clamp(pet.wisdom + coinsEarned * 4, 0, 100),
    happiness: clamp(pet.happiness + (coinsEarned > 0 ? 8 : 4), 0, 100),
    energy: clamp(pet.energy - 5, 0, 100),
    starCoins: pet.starCoins + coinsEarned,
    speech:
      coinsEarned > 0
        ? `Yay! You earned ${coinsEarned} Star Coin${coinsEarned === 1 ? '' : 's'}! 🌟`
        : 'Great practice! You already got today’s coins for this lesson. 🎒',
  };

  const nextWardrobe: TamaWardrobeState = {
    ...fresh,
    xp: fresh.xp + xpGain,
    dailyQuests: {
      ...fresh.dailyQuests,
      learn: true,
    },
    dailyLearningCoins: {
      ...fresh.dailyLearningCoins,
      [sourceKey]: paidToday + coinsEarned,
    },
  };

  return { pet: nextPet, wardrobe: nextWardrobe, coinsEarned };
}

export function feedTama(
  pet: PetState,
  wardrobe: TamaWardrobeState,
  treatId: ClayTreatId,
  dateKey: string,
):
  | { ok: true; pet: PetState; wardrobe: TamaWardrobeState }
  | { ok: false; reason: 'not_enough_coins'; pet: PetState; wardrobe: TamaWardrobeState } {
  const treat = getTreatItem(treatId);
  const fresh = ensureDailyReset(wardrobe, dateKey);
  if (pet.starCoins < treat.price) {
    return { ok: false, reason: 'not_enough_coins', pet, wardrobe: fresh };
  }

  const nextPet: PetState = {
    ...pet,
    starCoins: pet.starCoins - treat.price,
    energy: clamp(pet.energy + treat.energy, 0, 100),
    happiness: clamp(pet.happiness + treat.happiness, 0, 100),
    speech: treat.line,
  };

  const nextWardrobe: TamaWardrobeState = {
    ...fresh,
    xp: fresh.xp + 5,
    treatsFed: fresh.treatsFed + 1,
    dailyQuests: {
      ...fresh.dailyQuests,
      care: true,
    },
  };

  return { ok: true, pet: nextPet, wardrobe: nextWardrobe };
}

export function petTama(
  pet: PetState,
  wardrobe: TamaWardrobeState,
  dateKey: string,
): { pet: PetState; wardrobe: TamaWardrobeState } {
  const fresh = ensureDailyReset(wardrobe, dateKey);
  const nextCount = fresh.petsGiven + 1;
  const nextPet: PetState = {
    ...pet,
    happiness: clamp(pet.happiness + 6, 0, 100),
    speech: PET_LINES[nextCount % PET_LINES.length],
  };
  const nextWardrobe: TamaWardrobeState = {
    ...fresh,
    xp: fresh.xp + 2,
    petsGiven: nextCount,
    dailyQuests: {
      ...fresh.dailyQuests,
      care: true,
    },
  };
  return { pet: nextPet, wardrobe: nextWardrobe };
}

export function napTama(
  pet: PetState,
  wardrobe: TamaWardrobeState,
  dateKey: string,
): { pet: PetState; wardrobe: TamaWardrobeState } {
  const fresh = ensureDailyReset(wardrobe, dateKey);
  const nextPet: PetState = {
    ...pet,
    energy: clamp(pet.energy + 45, 0, 100),
    happiness: clamp(pet.happiness + 4, 0, 100),
    speech: NAP_LINES[(fresh.treatsFed + fresh.petsGiven) % NAP_LINES.length],
  };
  const nextWardrobe: TamaWardrobeState = {
    ...fresh,
    dailyQuests: {
      ...fresh.dailyQuests,
      care: true,
    },
  };
  return { pet: nextPet, wardrobe: nextWardrobe };
}

export type WardrobeSelectResult =
  | { ok: true; purchased: boolean; pet: PetState; wardrobe: TamaWardrobeState }
  | { ok: false; reason: 'not_enough_coins'; purchased: false; pet: PetState; wardrobe: TamaWardrobeState };

export function selectOrBuyColor(
  pet: PetState,
  wardrobe: TamaWardrobeState,
  colorId: ClayColorId,
): WardrobeSelectResult {
  const item = getColorItem(colorId);
  if (wardrobe.unlockedColors.includes(colorId)) {
    return {
      ok: true,
      purchased: false,
      pet: { ...pet, speech: `${item.label} clay looks so squishy! 🎨` },
      wardrobe: { ...wardrobe, equippedColor: colorId },
    };
  }
  if (pet.starCoins < item.price) {
    return { ok: false, reason: 'not_enough_coins', purchased: false, pet, wardrobe };
  }
  return {
    ok: true,
    purchased: true,
    pet: {
      ...pet,
      starCoins: pet.starCoins - item.price,
      speech: `Ooh! New ${item.label} clay! I love it! ✨`,
    },
    wardrobe: {
      ...wardrobe,
      xp: wardrobe.xp + 10,
      unlockedColors: [...wardrobe.unlockedColors, colorId],
      equippedColor: colorId,
    },
  };
}

export function selectOrBuyAccessory(
  pet: PetState,
  wardrobe: TamaWardrobeState,
  accessoryId: ClayAccessoryId,
): WardrobeSelectResult {
  const item = getAccessoryItem(accessoryId);
  if (wardrobe.unlockedAccessories.includes(accessoryId)) {
    return {
      ok: true,
      purchased: false,
      pet: {
        ...pet,
        speech:
          accessoryId === 'none'
            ? 'Back to my cozy classic shell! 🥚'
            : `Look at my ${item.label}! ${item.emoji}`,
      },
      wardrobe: { ...wardrobe, equippedAccessory: accessoryId },
    };
  }
  if (pet.starCoins < item.price) {
    return { ok: false, reason: 'not_enough_coins', purchased: false, pet, wardrobe };
  }
  return {
    ok: true,
    purchased: true,
    pet: {
      ...pet,
      starCoins: pet.starCoins - item.price,
      speech: `Yay! I got the ${item.label}! ${item.emoji}✨`,
    },
    wardrobe: {
      ...wardrobe,
      xp: wardrobe.xp + 10,
      unlockedAccessories: [...wardrobe.unlockedAccessories, accessoryId],
      equippedAccessory: accessoryId,
    },
  };
}

export function selectOrBuyTheme(
  pet: PetState,
  wardrobe: TamaWardrobeState,
  themeId: ClayThemeId,
): WardrobeSelectResult {
  const item = getThemeItem(themeId);
  if (wardrobe.unlockedThemes.includes(themeId)) {
    return {
      ok: true,
      purchased: false,
      pet: { ...pet, speech: `Hello from ${item.label}! ${item.emoji}` },
      wardrobe: { ...wardrobe, equippedTheme: themeId },
    };
  }
  if (pet.starCoins < item.price) {
    return { ok: false, reason: 'not_enough_coins', purchased: false, pet, wardrobe };
  }
  return {
    ok: true,
    purchased: true,
    pet: {
      ...pet,
      starCoins: pet.starCoins - item.price,
      speech: `Wow, ${item.label} lights look magical! ${item.emoji}✨`,
    },
    wardrobe: {
      ...wardrobe,
      xp: wardrobe.xp + 10,
      unlockedThemes: [...wardrobe.unlockedThemes, themeId],
      equippedTheme: themeId,
    },
  };
}

export function recordFreeGameRun(
  pet: PetState,
  wardrobe: TamaWardrobeState,
  gameId: FreeGameId,
  score: number,
  dateKey: string,
): { pet: PetState; wardrobe: TamaWardrobeState; coinsEarned: number; isNewBest: boolean } {
  const fresh = ensureDailyReset(wardrobe, dateKey);
  const safeScore = Math.max(0, Math.floor(score));
  const stats = { ...fresh.gameStats };
  let isNewBest = false;
  let qualifiesForCoin = false;

  if (gameId === 'padHop') {
    const firstPlay = stats.padHopPlays === 0;
    stats.padHopPlays += 1;
    if (safeScore > stats.padHopBest) {
      stats.padHopBest = safeScore;
      isNewBest = true;
    }
    qualifiesForCoin = safeScore > 0 && (firstPlay || isNewBest || safeScore >= 5);
  } else if (gameId === 'snowSlide') {
    const firstPlay = stats.snowSlidePlays === 0;
    stats.snowSlidePlays += 1;
    if (safeScore > stats.snowSlideBest) {
      stats.snowSlideBest = safeScore;
      isNewBest = true;
    }
    qualifiesForCoin = safeScore > 0 && (firstPlay || isNewBest || safeScore >= 15);
  } else {
    stats.doodlesCreated += 1;
    isNewBest = true;
    qualifiesForCoin = true;
  }

  const coinsEarned =
    qualifiesForCoin && fresh.dailyGameCoins < DAILY_GAME_COIN_CAP ? 1 : 0;

  const nextPet: PetState = {
    ...pet,
    happiness: clamp(pet.happiness + 8, 0, 100),
    starCoins: pet.starCoins + coinsEarned,
    speech:
      coinsEarned > 0
        ? 'That game was SO fun! Here is a bonus Star Coin! 🪙'
        : isNewBest
          ? 'Whoa, a brand new best! High five! 🎉'
          : 'Fun game! Want to play again or try another one? 🎮',
  };

  const nextWardrobe: TamaWardrobeState = {
    ...fresh,
    xp: fresh.xp + 5,
    dailyQuests: {
      ...fresh.dailyQuests,
      play: true,
    },
    dailyGameCoins: fresh.dailyGameCoins + coinsEarned,
    gameStats: stats,
  };

  return { pet: nextPet, wardrobe: nextWardrobe, coinsEarned, isNewBest };
}

export function claimDailyQuest(
  pet: PetState,
  wardrobe: TamaWardrobeState,
  questId: DailyQuestId,
  dateKey: string,
): { ok: boolean; coinsEarned: number; pet: PetState; wardrobe: TamaWardrobeState } {
  const fresh = ensureDailyReset(wardrobe, dateKey);
  if (!fresh.dailyQuests[questId] || fresh.dailyQuests.claimed.includes(questId)) {
    return { ok: false, coinsEarned: 0, pet, wardrobe: fresh };
  }

  const nextPet: PetState = {
    ...pet,
    starCoins: pet.starCoins + QUEST_COIN_REWARD,
    happiness: clamp(pet.happiness + 10, 0, 100),
    speech: `Daily Quest complete! +${QUEST_COIN_REWARD} Star Coins! 🎉`,
  };

  const nextWardrobe: TamaWardrobeState = {
    ...fresh,
    xp: fresh.xp + QUEST_XP_REWARD,
    dailyQuests: {
      ...fresh.dailyQuests,
      claimed: [...fresh.dailyQuests.claimed, questId],
    },
  };

  return { ok: true, coinsEarned: QUEST_COIN_REWARD, pet: nextPet, wardrobe: nextWardrobe };
}

export function readyQuestCount(wardrobe: TamaWardrobeState, dateKey: string): number {
  const fresh = ensureDailyReset(wardrobe, dateKey);
  const ids: DailyQuestId[] = ['learn', 'care', 'play'];
  return ids.filter(id => fresh.dailyQuests[id] && !fresh.dailyQuests.claimed.includes(id)).length;
}
