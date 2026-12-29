import { describe, expect, test } from 'vitest';
import {
  EDGE,
  HOP_TIME,
  PadHopGame,
  autopilot,
  makeRow,
  padX,
} from '../lib/games/pad-hop-logic';

describe('Tama Pad Hop deterministic rules', () => {
  test('rows are deterministic for a given seed and include periodic safe banks', () => {
    expect(makeRow(0, 42).bank).toBe(true);
    expect(makeRow(7, 42).bank).toBe(true);
    expect(makeRow(2, 42)).toEqual(makeRow(2, 42));
    expect(makeRow(2, 42).pads.length).toBeGreaterThanOrEqual(2);
  });

  test('hopping onto a moving pad lands safely and scores the row', () => {
    const g = new PadHopGame(7);
    const row1 = g.row(1);
    const pad = row1.pads[0];
    // Find a time where pad 0 is near x = 0 at landing
    let hitT = 0;
    for (let i = 0; i < 400; i++) {
      const t = i * 0.05;
      if (Math.abs(padX(row1, pad, t + HOP_TIME)) < 0.25) {
        hitT = t;
        break;
      }
    }
    g.step(hitT);
    expect(g.input('up', hitT)).toBe(true);
    g.step(hitT + HOP_TIME + 0.02);
    expect(g.state).toBe('playing');
    expect(g.score).toBe(1);
    expect(g.at.row).toBe(1);
  });

  test('hopping into open water triggers splash end state', () => {
    const g = new PadHopGame(7);
    const row1 = g.row(1);
    let missT = 0;
    for (let i = 0; i < 400; i++) {
      const t = i * 0.05;
      const nearPad = row1.pads.some(p => Math.abs(padX(row1, p, t + HOP_TIME)) < p.radius + 0.35);
      if (!nearPad) {
        missT = t;
        break;
      }
    }
    g.step(missT);
    g.input('up', missT);
    g.step(missT + HOP_TIME + 0.02);
    expect(g.state).toBe('over');
    expect(g.cause).toBe('splash');
  });

  test('drifting past the pond edge ends with reeds', () => {
    const g = new PadHopGame(11);
    const r1 = g.row(1);
    const pad = r1.pads[0];
    g.at = { row: 1, x: EDGE - 0.1, pad, off: EDGE + 1 - padX(r1, pad, 0) };
    g.state = 'playing';
    g.step(0.1);
    expect(g.state).toBe('over');
    expect(g.cause).toBe('reeds');
  });

  test('queued hop during an active hop runs on landing', () => {
    const g = new PadHopGame(7);
    g.row(0).bank = true;
    g.input('right', 0);
    expect(g.hopping).not.toBeNull();
    g.input('left', 0.08);
    expect(g.queued).toBe('left');
    g.step(HOP_TIME + 0.02);
    expect(g.hopping?.cmd).toBe('left');
    expect(g.queued).toBeNull();
  });

  test('autopilot survives and crosses multiple rows reliably', () => {
    const g = new PadHopGame(42);
    const dt = 1 / 12;
    let t = 0;
    while (t < 45 && g.score < 12) {
      const cmd = autopilot(g, t);
      if (cmd) g.input(cmd, t);
      g.step(t);
      if (g.state === 'over') break;
      t += dt;
    }
    expect(g.state).toBe('playing');
    expect(g.score).toBeGreaterThanOrEqual(8);
  });
});
