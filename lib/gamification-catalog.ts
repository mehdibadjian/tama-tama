import type {
  ClayAccessoryId,
  ClayColorId,
  ClayThemeId,
  ClayTreatId,
  DailyQuestId,
  TamaWardrobeState,
} from './gamification-types';

export interface ClayColorItem {
  id: ClayColorId;
  label: string;
  css: string;
  hex: number;
  price: number;
}

export type AccessorySlot = 'none' | 'head' | 'face' | 'neck' | 'belly';

export interface ClayAccessoryItem {
  id: ClayAccessoryId;
  label: string;
  emoji: string;
  price: number;
  slot: AccessorySlot;
  stickerName: Exclude<ClayAccessoryId, 'none'> | null;
}

export interface ClayThemeItem {
  id: ClayThemeId;
  label: string;
  emoji: string;
  light: 'studio' | 'golden' | 'night';
  backdropHex: number;
  backdropCss: string;
  floorHex: number;
  price: number;
}

export interface ClayTreatItem {
  id: ClayTreatId;
  label: string;
  emoji: string;
  price: number;
  energy: number;
  happiness: number;
  line: string;
}

export interface TamaStageInfo {
  level: number;
  name: string;
  emoji: string;
  minXp: number;
}

export interface DailyQuestMeta {
  id: DailyQuestId;
  label: string;
  hint: string;
  emoji: string;
}

export const CLAY_COLORS: readonly ClayColorItem[] = [
  { id: 'pink', label: 'Bubblegum', css: '#FF8EAF', hex: 0xff8eaf, price: 0 },
  { id: 'mint', label: 'Minty', css: '#5EEAD4', hex: 0x5ec9a8, price: 3 },
  { id: 'butter', label: 'Buttercup', css: '#FCD34D', hex: 0xf4c44e, price: 4 },
  { id: 'peach', label: 'Peach Pop', css: '#FDBA74', hex: 0xf59d6c, price: 5 },
  { id: 'lavender', label: 'Lavender', css: '#C4B5FD', hex: 0xb394f0, price: 6 },
  { id: 'sky', label: 'Sky Drop', css: '#7DD3FC', hex: 0x6bc1ee, price: 6 },
];

export const CLAY_ACCESSORIES: readonly ClayAccessoryItem[] = [
  { id: 'none', label: 'Bare Tama', emoji: '🥚', price: 0, slot: 'none', stickerName: null },
  { id: 'bow', label: 'Red Bow', emoji: '🎀', price: 0, slot: 'neck', stickerName: 'bow' },
  { id: 'flower', label: 'Cute Flower', emoji: '🌸', price: 3, slot: 'belly', stickerName: 'flower' },
  { id: 'star', label: 'Star Pin', emoji: '⭐', price: 4, slot: 'belly', stickerName: 'star' },
  { id: 'heart', label: 'Heart Pin', emoji: '💗', price: 4, slot: 'belly', stickerName: 'heart' },
  { id: 'tie', label: 'School Tie', emoji: '👔', price: 4, slot: 'neck', stickerName: 'tie' },
  { id: 'glasses', label: 'Teacher Specs', emoji: '👓', price: 5, slot: 'face', stickerName: 'glasses' },
  { id: 'party', label: 'Party Hat', emoji: '🥳', price: 6, slot: 'head', stickerName: 'party' },
  { id: 'shades', label: 'Cool Shades', emoji: '😎', price: 8, slot: 'face', stickerName: 'shades' },
  { id: 'bunny', label: 'Bunny Ears', emoji: '🐰', price: 8, slot: 'head', stickerName: 'bunny' },
  { id: 'tophat', label: 'Top Hat', emoji: '🎩', price: 10, slot: 'head', stickerName: 'tophat' },
  { id: 'crown', label: 'Gold Crown', emoji: '👑', price: 12, slot: 'head', stickerName: 'crown' },
];

export const CLAY_THEMES: readonly ClayThemeItem[] = [
  {
    id: 'meadow',
    label: 'Sunny Studio',
    emoji: '🌤️',
    light: 'studio',
    backdropHex: 0x9adbf8,
    backdropCss: '#9adbf8',
    floorHex: 0xbce8c5,
    price: 0,
  },
  {
    id: 'golden',
    label: 'Golden Sunset',
    emoji: '🌅',
    light: 'golden',
    backdropHex: 0xf6d5b8,
    backdropCss: '#f6d5b8',
    floorHex: 0xeecba8,
    price: 6,
  },
  {
    id: 'starlight',
    label: 'Starry Night',
    emoji: '🌙',
    light: 'night',
    backdropHex: 0x2b3654,
    backdropCss: '#2b3654',
    floorHex: 0x3d4c73,
    price: 8,
  },
];

export const CLAY_TREATS: readonly ClayTreatItem[] = [
  {
    id: 'apple',
    label: 'Crisp Apple',
    emoji: '🍎',
    price: 0,
    energy: 25,
    happiness: 8,
    line: 'Crunch crunch! Yummy crisp apple! 🍎',
  },
  {
    id: 'strawberry',
    label: 'Sweet Berry',
    emoji: '🍓',
    price: 1,
    energy: 35,
    happiness: 15,
    line: 'Mmm, juicy sweet strawberry! Thank you! 🍓',
  },
  {
    id: 'dumpling',
    label: 'Warm Dumpling',
    emoji: '🥟',
    price: 2,
    energy: 45,
    happiness: 20,
    line: 'Steamy warm dumpling! Best snack ever! 🥟',
  },
  {
    id: 'matcha_cake',
    label: 'Matcha Cake',
    emoji: '🍰',
    price: 3,
    energy: 55,
    happiness: 28,
    line: 'So fluffy and sweet! I feel super happy! 🍰',
  },
  {
    id: 'bento',
    label: 'Rainbow Bento',
    emoji: '🍱',
    price: 4,
    energy: 100,
    happiness: 35,
    line: 'Full tummy! Energy all charged up! 🍱✨',
  },
];

export const TAMA_STAGES: readonly TamaStageInfo[] = [
  { level: 1, name: 'Hatchling Tama', emoji: '🥚', minXp: 0 },
  { level: 2, name: 'Sprout Tama', emoji: '🌱', minXp: 50 },
  { level: 3, name: 'Clever Tama', emoji: '🌟', minXp: 150 },
  { level: 4, name: 'Super Tama', emoji: '🚀', minXp: 320 },
  { level: 5, name: 'Clay Champion', emoji: '👑', minXp: 550 },
];

export const DAILY_QUEST_META: readonly DailyQuestMeta[] = [
  { id: 'learn', label: 'Learn Today', hint: 'Finish any Mandarin, Math, or P1 lesson', emoji: '📚' },
  { id: 'care', label: 'Care for Tama', hint: 'Pet, feed, or tuck Tama in for a nap', emoji: '💖' },
  { id: 'play', label: 'Play a Free Game', hint: 'Play Pad Hop, Snow Slide, or Clay Doodle', emoji: '🎮' },
];

export const DEFAULT_WARDROBE: TamaWardrobeState = {
  xp: 0,
  unlockedColors: ['pink'],
  equippedColor: 'pink',
  unlockedAccessories: ['none', 'bow'],
  equippedAccessory: 'none',
  unlockedThemes: ['meadow'],
  equippedTheme: 'meadow',
  treatsFed: 0,
  petsGiven: 0,
  dailyQuestsDate: '',
  dailyQuests: {
    learn: false,
    care: false,
    play: false,
    claimed: [],
  },
  dailyLearningCoins: {},
  dailyGameCoins: 0,
  gameStats: {
    padHopBest: 0,
    padHopPlays: 0,
    snowSlideBest: 0,
    snowSlidePlays: 0,
    doodlesCreated: 0,
  },
};

export function getColorItem(id: ClayColorId): ClayColorItem {
  return CLAY_COLORS.find(c => c.id === id) ?? CLAY_COLORS[0];
}

export function getAccessoryItem(id: ClayAccessoryId): ClayAccessoryItem {
  return CLAY_ACCESSORIES.find(a => a.id === id) ?? CLAY_ACCESSORIES[0];
}

export function getThemeItem(id: ClayThemeId): ClayThemeItem {
  return CLAY_THEMES.find(t => t.id === id) ?? CLAY_THEMES[0];
}

export function getTreatItem(id: ClayTreatId): ClayTreatItem {
  return CLAY_TREATS.find(t => t.id === id) ?? CLAY_TREATS[0];
}
