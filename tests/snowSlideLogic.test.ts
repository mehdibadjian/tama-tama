import { describe, expect, test } from 'vitest';
import {
  BUFFER,
  JUMP_TIME,
  SEG,
  SnowSlideGame,
  autopilot,
  distAt,
  makeSegment,
  speedAt,
  timeAt,
} from '../lib/games/snow-slide-logic';

describe('Clay Snow Slide deterministic rules', () => {
  test('distAt and timeAt are exact inverses across speeds', () => {
    for (const t of [0, 2, 10, 40, 80]) {
      expect(timeAt(distAt(t))).toBeCloseTo(t, 5);
    }
  });

  test('segments are deterministic and keep every obstacle gap jumpable', () => {
    expect(makeSegment(2, 9)).toEqual(makeSegment(2, 9));
    for (let k = 0; k < 20; k++) {
      const seg = makeSegment(k, 7);
      for (let i = 1; i < seg.obstacles.length; i++) {
        const prev = seg.obstacles[i - 1];
        const curr = seg.obstacles[i];
        const v = speedAt(timeAt(prev.x));
        const minGap = v * (JUMP_TIME + BUFFER) + 1.0;
        expect(curr.x - prev.x).toBeGreaterThanOrEqual(minGap - 0.001);
      }
      if (seg.obstacles.length > 0) {
        const last = seg.obstacles[seg.obstacles.length - 1];
        const v = speedAt(timeAt(last.x));
        expect(last.x + v * (JUMP_TIME + BUFFER) + 1.0).toBeLessThanOrEqual((k + 1) * SEG + 0.001);
      }
    }
  });

  test('jumping early near landing buffers the next jump', () => {
    const g = new SnowSlideGame(7);
    expect(g.input('jump', 0)).toBe(true); // starts run
    expect(g.input('jump', 0.1)).toBe(true); // first jump
    expect(g.input('jump', 0.1 + JUMP_TIME - 0.08)).toBe(true); // buffered
    g.step(0.1 + JUMP_TIME + 0.02);
    expect(g.airborne(0.1 + JUMP_TIME + 0.02)).toBe(true);
  });

  test('hitting a rock ends the run, while stars add 10 points each', () => {
    const g = new SnowSlideGame(7);
    g.input('jump', 0);
    // Inject a deterministic star and obstacle test
    g.segs.set(0, {
      k: 0,
      obstacles: [{ x: 4.5, kind: 'rock', half: 0.28, h: 0.34, spin: 0 }],
      stars: [{ x: 2.0, y: 0.3, got: false }],
    });
    for (let t = 0.05; t <= 2.5; t += 0.05) {
      g.step(t);
      if (g.state === 'over') break;
    }
    expect(g.stars).toBe(1);
    expect(g.state).toBe('over');
    expect(g.score).toBeGreaterThanOrEqual(10);
  });

  test('autopilot survives 25+ seconds of sliding and jumping', () => {
    const g = new SnowSlideGame(7);
    const dt = 1 / 12;
    for (let t = 0; t < 25; t += dt) {
      const cmd = autopilot(g, t);
      if (cmd) g.input(cmd, t);
      g.step(t);
      expect(g.state).not.toBe('over');
    }
    expect(g.score).toBeGreaterThan(50);
  });
});
