// Pure helpers, presets, colors, stickers, and safe localStorage persistence for Clay Doodle Buddy.

import type { ClayAccessoryId } from '@/lib/gamification-types';

export type DoodlePoint = [number, number];

export interface DoodleStroke {
  points: DoodlePoint[];
  color: number;
}

export interface DoodleColorChoice {
  id: string;
  label: string;
  hex: number;
  css: string;
}

export type DoodleStickerName = Exclude<ClayAccessoryId, 'none' | 'tie'> | 'moustache';

export interface DoodleStickerChoice {
  name: DoodleStickerName;
  label: string;
  emoji: string;
}

export type DoodleActName =
  | 'hop'
  | 'dance'
  | 'wave'
  | 'giggle'
  | 'sneeze'
  | 'stretch'
  | 'amazed'
  | 'topple'
  | 'go';

export interface DoodleActChoice {
  name: DoodleActName;
  label: string;
  emoji: string;
}

export interface DoodlePreset {
  id: string;
  label: string;
  emoji: string;
  strokes: DoodleStroke[];
}

export interface SavedDoodleBuddy {
  id: string;
  name: string;
  createdAt: number;
  strokes: DoodleStroke[];
  stickers: DoodleStickerName[];
}

export const DOODLES_KEY = 'tama-tama-doodles';
export const MAX_SAVED_DOODLES = 6;

export const DOODLE_COLORS: readonly DoodleColorChoice[] = [
  { id: 'pink', label: 'Pink', hex: 0xf08fa9, css: '#F08FA9' },
  { id: 'tomato', label: 'Tomato', hex: 0xdb3f28, css: '#DB3F28' },
  { id: 'mustard', label: 'Mustard', hex: 0xf0ae27, css: '#F0AE27' },
  { id: 'leaf', label: 'Leaf', hex: 0x4b9a4a, css: '#4B9A4A' },
  { id: 'sky', label: 'Sky', hex: 0x3b84cc, css: '#3B84CC' },
  { id: 'plum', label: 'Plum', hex: 0x7a4690, css: '#7A4690' },
  { id: 'bone', label: 'Cream', hex: 0xe2cda4, css: '#E2CDA4' },
  { id: 'liquorice', label: 'Ink', hex: 0x2e2b30, css: '#2E2B30' },
];

export const DOODLE_STICKERS: readonly DoodleStickerChoice[] = [
  { name: 'crown', label: 'Crown', emoji: '👑' },
  { name: 'glasses', label: 'Glasses', emoji: '👓' },
  { name: 'shades', label: 'Shades', emoji: '😎' },
  { name: 'bow', label: 'Bow', emoji: '🎀' },
  { name: 'party', label: 'Party Hat', emoji: '🥳' },
  { name: 'bunny', label: 'Bunny', emoji: '🐰' },
  { name: 'flower', label: 'Flower', emoji: '🌸' },
  { name: 'star', label: 'Star', emoji: '⭐' },
  { name: 'heart', label: 'Heart', emoji: '💗' },
  { name: 'moustache', label: 'Moustache', emoji: '🥸' },
];

export const DOODLE_ACTS: readonly DoodleActChoice[] = [
  { name: 'hop', label: 'Hop', emoji: '🦘' },
  { name: 'dance', label: 'Dance', emoji: '💃' },
  { name: 'wave', label: 'Wave', emoji: '👋' },
  { name: 'giggle', label: 'Giggle', emoji: '😄' },
  { name: 'sneeze', label: 'Sneeze', emoji: '🤧' },
  { name: 'stretch', label: 'Stretch', emoji: '🧘' },
  { name: 'amazed', label: 'Whoa!', emoji: '🤩' },
  { name: 'topple', label: 'Oops!', emoji: '🙃' },
  { name: 'go', label: 'Walk', emoji: '🐾' },
];

function closedCircle(cx: number, cy: number, rx: number, ry: number, steps = 20): DoodlePoint[] {
  const pts: DoodlePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push([Number((cx + Math.cos(a) * rx).toFixed(3)), Number((cy + Math.sin(a) * ry).toFixed(3))]);
  }
  return pts;
}

export const DOODLE_PRESETS: readonly DoodlePreset[] = [
  {
    id: 'round-buddy',
    label: 'Round Buddy',
    emoji: '💗',
    strokes: [
      { points: closedCircle(0, 0.9, 0.65, 0.7), color: 0xf08fa9 },
    ],
  },
  {
    id: 'friendly-cat',
    label: 'Friendly Cat',
    emoji: '🐱',
    strokes: [
      {
        points: [
          [-0.55, 0.45],
          [-0.6, 1.0],
          [-0.45, 1.55],
          [-0.2, 1.28],
          [0.2, 1.28],
          [0.45, 1.55],
          [0.6, 1.0],
          [0.55, 0.45],
          [0, 0.3],
          [-0.55, 0.45],
        ],
        color: 0xf0ae27,
      },
    ],
  },
  {
    id: 'happy-star',
    label: 'Happy Star',
    emoji: '⭐',
    strokes: [
      {
        points: Array.from({ length: 11 }, (_, i) => {
          const a = Math.PI / 2 + (i / 10) * Math.PI * 2;
          const r = i % 2 === 0 ? 0.78 : 0.42;
          return [Number((Math.cos(a) * r).toFixed(3)), Number((0.95 + Math.sin(a) * r).toFixed(3))] as DoodlePoint;
        }),
        color: 0x3b84cc,
      },
    ],
  },
  {
    id: 'little-dino',
    label: 'Little Dino',
    emoji: '🦕',
    strokes: [
      {
        points: [
          [-0.55, 0.25],
          [-0.62, 0.8],
          [-0.38, 1.45],
          [0.05, 1.62],
          [0.42, 1.38],
          [0.32, 0.92],
          [0.72, 0.62],
          [0.48, 0.25],
          [-0.55, 0.25],
        ],
        color: 0x4b9a4a,
      },
    ],
  },
];

/**
 * Convert raw 2D canvas pixel coordinates into claymation world units
 * (`x` in `[-1.1, 1.1]`, `y` in `[0.1, 2.0]`). Returns null for tiny accidental taps.
 */
export function normalizeCanvasStroke(
  rawPoints: DoodlePoint[],
  width: number,
  height: number,
): DoodlePoint[] | null {
  if (rawPoints.length < 3 || width <= 0 || height <= 0) return null;
  const world: DoodlePoint[] = rawPoints.map(([px, py]) => {
    const nx = ((px / width) - 0.5) * 2.2;
    const ny = 0.1 + (1 - py / height) * 1.9;
    return [
      Number(Math.max(-1.1, Math.min(1.1, nx)).toFixed(3)),
      Number(Math.max(0.1, Math.min(2.0, ny)).toFixed(3)),
    ];
  });

  // Downsample points closer than 0.045 world units to keep sculpting fast
  const sampled: DoodlePoint[] = [world[0]];
  let length = 0;
  for (let i = 1; i < world.length; i++) {
    const prev = sampled[sampled.length - 1];
    const curr = world[i];
    const d = Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
    if (d >= 0.045 || i === world.length - 1) {
      sampled.push(curr);
      length += d;
    }
  }

  if (sampled.length < 3 || length < 0.15) return null;
  return sampled;
}

export function parseSavedDoodles(raw: string | null): SavedDoodleBuddy[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (b): b is SavedDoodleBuddy =>
          b &&
          typeof b === 'object' &&
          typeof b.id === 'string' &&
          typeof b.name === 'string' &&
          Array.isArray(b.strokes) &&
          b.strokes.length > 0,
      )
      .slice(0, MAX_SAVED_DOODLES);
  } catch {
    return [];
  }
}

export function prependSavedDoodle(
  existing: SavedDoodleBuddy[],
  buddy: SavedDoodleBuddy,
): SavedDoodleBuddy[] {
  const deduped = existing.filter(b => b.id !== buddy.id);
  return [buddy, ...deduped].slice(0, MAX_SAVED_DOODLES);
}

export function loadSavedDoodles(): SavedDoodleBuddy[] {
  if (typeof window === 'undefined') return [];
  try {
    return parseSavedDoodles(window.localStorage.getItem(DOODLES_KEY));
  } catch {
    return [];
  }
}

export function saveDoodleBuddy(buddy: SavedDoodleBuddy): SavedDoodleBuddy[] {
  const next = prependSavedDoodle(loadSavedDoodles(), buddy);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DOODLES_KEY, JSON.stringify(next));
    } catch {
      // ignore blocked storage
    }
  }
  return next;
}
