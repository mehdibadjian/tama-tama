// Pure deterministic rules for Clay Snow Slide (no Three.js so Node/Vitest tests run fast).

export const V0 = 3.0;
export const ACCEL = 0.055;
export const VMAX = 6.2;
export const JUMP_TIME = 0.64;
export const JUMP_H = 0.92;
export const BUFFER = 0.16;
export const SEG = 8;
export const START = 6;

export type ObstacleKind = 'rock' | 'log' | 'bigrock';

export const KINDS: Record<ObstacleKind, { half: number; h: number }> = {
  rock: { half: 0.28, h: 0.34 },
  log: { half: 0.25, h: 0.38 },
  bigrock: { half: 0.38, h: 0.44 },
};

export interface SlideObstacle {
  x: number;
  kind: ObstacleKind;
  half: number;
  h: number;
  spin: number;
}

export interface SlideStar {
  x: number;
  y: number;
  got: boolean;
  gotAt?: number;
}

export interface SnowSegment {
  k: number;
  obstacles: SlideObstacle[];
  stars: SlideStar[];
}

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function speedAt(t: number): number {
  return Math.min(V0 + ACCEL * Math.max(0, t), VMAX);
}

export function distAt(t: number): number {
  const safeT = Math.max(0, t);
  const tc = (VMAX - V0) / ACCEL;
  if (safeT <= tc) return V0 * safeT + 0.5 * ACCEL * safeT * safeT;
  return V0 * tc + 0.5 * ACCEL * tc * tc + VMAX * (safeT - tc);
}

export function timeAt(d: number): number {
  const safeD = Math.max(0, d);
  const tc = (VMAX - V0) / ACCEL;
  const dc = distAt(tc);
  if (safeD <= dc) return (-V0 + Math.sqrt(V0 * V0 + 2 * ACCEL * safeD)) / ACCEL;
  return tc + (safeD - dc) / VMAX;
}

export function makeSegment(k: number, seed = 1): SnowSegment {
  const r = rng(seed * 7919 + k * 104729);
  const x0 = k * SEG;
  const obstacles: SlideObstacle[] = [];
  const stars: SlideStar[] = [];
  if (x0 + SEG <= START) return { k, obstacles, stars };

  let x = Math.max(x0, START) + r() * 1.8;
  for (;;) {
    const v = speedAt(timeAt(x));
    const minGap = v * (JUMP_TIME + BUFFER) + 1.0;
    if (x + minGap > x0 + SEG) break;
    const level = Math.min((v - V0) / (VMAX - V0), 1);
    const kind: ObstacleKind = r() < 0.15 + 0.22 * level ? 'bigrock' : r() < 0.5 ? 'rock' : 'log';
    obstacles.push({ x, kind, ...KINDS[kind], spin: r() * Math.PI * 2 });
    if (r() < 0.6) {
      stars.push({ x, y: JUMP_H * 0.85, got: false });
    }
    const gap = minGap + (1 - level * 0.65) * (1.8 + r() * 3.2);
    if (r() < 0.45) {
      stars.push({ x: x + gap * 0.5, y: 0.3, got: false });
    }
    x += gap;
  }
  return { k, obstacles, stars };
}

export class SnowSlideGame {
  seed: number;
  segs = new Map<number, SnowSegment>();
  state: 'ready' | 'playing' | 'over' = 'ready';
  t0 = 0;
  t = 0;
  jumpAt: number | null = null;
  queued: number | null = null;
  stars = 0;
  overAt: number | null = null;
  hit: SlideObstacle | null = null;
  landedAt: number | null = null;
  prevX = 0;

  constructor(seed = 1) {
    this.seed = seed;
    this.reset(seed);
  }

  reset(seed = this.seed): void {
    this.seed = seed;
    this.state = 'ready';
    this.t0 = 0;
    this.t = 0;
    this.jumpAt = null;
    this.queued = null;
    this.stars = 0;
    this.overAt = null;
    this.hit = null;
    this.landedAt = null;
    this.prevX = 0;
    this.segs.clear();
  }

  seg(k: number): SnowSegment {
    let s = this.segs.get(k);
    if (!s) {
      s = makeSegment(k, this.seed);
      this.segs.set(k, s);
    }
    return s;
  }

  play(t: number): number {
    if (this.state === 'ready') return 0;
    return Math.max(0, (this.state === 'over' && this.overAt != null ? this.overAt : t) - this.t0);
  }

  x(t: number): number {
    return distAt(this.play(t));
  }

  height(t: number): number {
    if (this.jumpAt == null) return 0;
    const p = (t - this.jumpAt) / JUMP_TIME;
    return p > 0 && p < 1 ? JUMP_H * 4 * p * (1 - p) : 0;
  }

  heightAt(tt: number): number {
    if (this.jumpAt == null) return 0;
    const p = (tt - this.jumpAt) / JUMP_TIME;
    return p > 0 && p < 1 ? JUMP_H * 4 * p * (1 - p) : 0;
  }

  airborne(t: number): boolean {
    return this.jumpAt != null && t - this.jumpAt < JUMP_TIME;
  }

  get score(): number {
    const dist = this.state === 'ready'
      ? 0
      : distAt(Math.max(0, (this.overAt ?? this.t) - this.t0));
    return Math.floor(dist) + this.stars * 10;
  }

  input(cmd: 'jump', t: number): boolean {
    if (cmd !== 'jump' || this.state === 'over') return false;
    if (this.state === 'ready') {
      this.state = 'playing';
      this.t0 = t;
      this.prevX = 0;
      return true;
    }
    if (!this.airborne(t)) {
      this.jumpAt = t;
      return true;
    }
    if (this.jumpAt != null && this.jumpAt + JUMP_TIME - t <= BUFFER) {
      this.queued = t;
      return true;
    }
    return false;
  }

  step(t: number): void {
    this.t = t;
    if (this.state !== 'playing') return;
    if (this.jumpAt != null && t - this.jumpAt >= JUMP_TIME) {
      this.landedAt = this.jumpAt + JUMP_TIME;
      this.jumpAt = null;
      if (this.queued != null) {
        this.queued = null;
        this.jumpAt = this.landedAt;
      }
    }

    const x1 = this.x(t);
    const x0 = this.prevX;
    for (let k = Math.floor((x0 - 1) / SEG); k <= Math.floor((x1 + 1) / SEG); k++) {
      if (k < 0) continue;
      const s = this.seg(k);
      for (const o of s.obstacles) {
        if (o.x + o.half < x0 || o.x - o.half > x1) continue;
        const ta = this.t0 + timeAt(Math.max(0, o.x - o.half));
        const tb = this.t0 + timeAt(o.x + o.half);
        let low = Infinity;
        for (let i = 0; i <= 6; i++) {
          const tt = ta + ((tb - ta) * i) / 6;
          low = Math.min(low, this.heightAt(tt));
        }
        if (low < o.h) {
          this.state = 'over';
          this.overAt = Math.max(ta, this.t0);
          this.hit = o;
          return;
        }
      }
      for (const star of s.stars) {
        if (star.got || star.x < x0 - 0.35 || star.x > x1 + 0.35) continue;
        const tf = this.t0 + timeAt(star.x);
        if (Math.abs(this.heightAt(tf) + 0.32 - star.y) < 0.5) {
          star.got = true;
          star.gotAt = tf;
          this.stars += 1;
        }
      }
    }
    this.prevX = x1;
  }

  pose(t: number): { x: number; y: number; air: number; s: number } {
    const air = this.airborne(t) && this.jumpAt != null ? (t - this.jumpAt) / JUMP_TIME : 0;
    const sinceLand = this.landedAt == null ? 99 : Math.max(0, t - this.landedAt);
    const s =
      air > 0
        ? 1 + Math.sin(air * Math.PI) * 0.14
        : sinceLand < 0.16
          ? 1 - 0.18 * Math.sin((sinceLand / 0.16) * Math.PI)
          : 1;
    return { x: this.x(t), y: this.height(t), air, s };
  }
}

export function autopilot(game: SnowSlideGame, t: number): 'jump' | null {
  if (game.state === 'over') return null;
  if (game.state === 'ready') return 'jump';
  if (game.airborne(t)) return null;
  const x = game.x(t);
  const v = speedAt(game.play(t));
  const look = v * 0.28 + 0.32;
  for (let k = Math.floor(x / SEG); k <= Math.floor((x + look + 2) / SEG); k++) {
    if (k < 0) continue;
    for (const o of game.seg(k).obstacles) {
      if (o.x - o.half > x && o.x - o.half <= x + look) {
        return 'jump';
      }
    }
  }
  return null;
}
