import { describe, expect, test } from 'vitest';
import {
  DOODLE_PRESETS,
  MAX_SAVED_DOODLES,
  normalizeCanvasStroke,
  parseSavedDoodles,
  prependSavedDoodle,
  type SavedDoodleBuddy,
} from '../lib/games/doodle-storage';

describe('Clay Doodle Buddy helpers', () => {
  test('normalizeCanvasStroke converts canvas coordinates to world bounds', () => {
    const pts = normalizeCanvasStroke(
      [
        [0, 360],
        [210, 180],
        [420, 0],
      ],
      420,
      360,
    );
    expect(pts).not.toBeNull();
    expect(pts![0][0]).toBeCloseTo(-1.1, 2);
    expect(pts![0][1]).toBeCloseTo(0.1, 2);
    expect(pts![pts!.length - 1][0]).toBeCloseTo(1.1, 2);
    expect(pts![pts!.length - 1][1]).toBeCloseTo(2.0, 2);
  });

  test('rejects tiny accidental taps or degenerate strokes', () => {
    expect(normalizeCanvasStroke([], 420, 360)).toBeNull();
    expect(normalizeCanvasStroke([[10, 10], [11, 11]], 420, 360)).toBeNull();
    expect(
      normalizeCanvasStroke(
        [
          [100, 100],
          [101, 100],
          [102, 101],
        ],
        420,
        360,
      ),
    ).toBeNull();
  });

  test('all starter presets contain valid drawable strokes', () => {
    expect(DOODLE_PRESETS.length).toBeGreaterThanOrEqual(4);
    for (const p of DOODLE_PRESETS) {
      expect(p.strokes.length).toBeGreaterThan(0);
      expect(p.strokes[0].points.length).toBeGreaterThanOrEqual(4);
    }
  });

  test('saved buddy parsing survives corrupt JSON and caps list length', () => {
    expect(parseSavedDoodles(null)).toEqual([]);
    expect(parseSavedDoodles('{not valid json')).toEqual([]);
    expect(parseSavedDoodles('{"wrong":true}')).toEqual([]);

    let list: SavedDoodleBuddy[] = [];
    for (let i = 0; i < MAX_SAVED_DOODLES + 3; i++) {
      list = prependSavedDoodle(list, {
        id: `b-${i}`,
        name: `Buddy ${i}`,
        createdAt: i,
        strokes: DOODLE_PRESETS[0].strokes,
        stickers: [],
      });
    }
    expect(list).toHaveLength(MAX_SAVED_DOODLES);
    expect(list[0].id).toBe(`b-${MAX_SAVED_DOODLES + 2}`);
  });
});
