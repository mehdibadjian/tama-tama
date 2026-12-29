// Gamification domain types for Tama Clay World and Free Clay Games.
// Kept separate from lib/p1-curriculum-types.ts so existing P1 types stay unchanged.

export type ClayColorId = 'pink' | 'mint' | 'butter' | 'peach' | 'lavender' | 'sky';

export type ClayAccessoryId =
  | 'none'
  | 'bow'
  | 'flower'
  | 'star'
  | 'heart'
  | 'tie'
  | 'glasses'
  | 'party'
  | 'shades'
  | 'bunny'
  | 'tophat'
  | 'crown';

export type ClayThemeId = 'meadow' | 'golden' | 'starlight';

export type ClayTreatId = 'apple' | 'strawberry' | 'dumpling' | 'matcha_cake' | 'bento';

export type DailyQuestId = 'learn' | 'care' | 'play';

export type FreeGameId = 'padHop' | 'snowSlide' | 'clayDoodle';

export interface DailyQuestState {
  learn: boolean;
  care: boolean;
  play: boolean;
  claimed: DailyQuestId[];
}

export interface FreeGameStats {
  padHopBest: number;
  padHopPlays: number;
  snowSlideBest: number;
  snowSlidePlays: number;
  doodlesCreated: number;
}

export interface TamaWardrobeState {
  xp: number;
  unlockedColors: ClayColorId[];
  equippedColor: ClayColorId;
  unlockedAccessories: ClayAccessoryId[];
  equippedAccessory: ClayAccessoryId;
  unlockedThemes: ClayThemeId[];
  equippedTheme: ClayThemeId;
  treatsFed: number;
  petsGiven: number;
  dailyQuestsDate: string; // YYYY-MM-DD
  dailyQuests: DailyQuestState;
  dailyLearningCoins: Record<string, number>; // sourceKey -> coins paid today (max 3)
  dailyGameCoins: number; // max 3 per day across free games
  gameStats: FreeGameStats;
}
