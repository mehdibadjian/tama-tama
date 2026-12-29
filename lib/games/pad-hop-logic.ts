// Pure deterministic rules for Tama Pad Hop (no Three.js so Node/Vitest tests run fast).

export const ROW = 1.35;
export const EDGE = 3.9;
export const PAD_R = 0.56;
export const HOP_TIME = 0.24;
export const SPAN = EDGE * 2 + 2.4;

export type HopCmd = 'up' | 'down' | 'left' | 'right';

export interface PadDef {
  phase: number;
  radius: number;
  kind: number;
  spin: number;
}

export interface PondRow {
  index: number;
  bank: boolean;
  speed: number;
  dir: 1 | -1;
  pads: PadDef[];
}

export interface HopState {
  from: { row: number; x: number };
  to: { row: number; x: number };
  cmd: HopCmd;
  t0: number;
}

export interface FrogPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  s: number;
  air: number;
  sink: number;
  since: number;
}

const YAW: Record<HopCmd, number> = {
  up: Math.PI,
  down: 0,
  left: -Math.PI / 2,
  right: Math.PI / 2,
};

const DELTA: Record<HopCmd, { dr: number; dx: number }> = {
  up: { dr: 1, dx: 0 },
  down: { dr: -1, dx: 0 },
  left: { dr: 0, dx: -1.1 },
  right: { dr: 0, dx: 1.1 },
};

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

export function wrap(x: number): number {
  const half = SPAN / 2;
  let v = ((x + half) % SPAN + SPAN) % SPAN - half;
  if (v === -half) v = half;
  return v;
}

export function makeRow(index: number, seed = 1): PondRow {
  if (index <= 0 || index % 7 === 0) {
    return { index, bank: true, speed: 0, dir: 1, pads: [] };
  }
  const r = rng(seed * 7919 + index * 104729);
  const count = index < 4 ? 3 : r() < 0.35 ? 2 : 3;
  const dir: 1 | -1 = index % 2 === 0 ? 1 : -1;
  const baseSpeed = Math.min(0.65 + index * 0.045, 2.05);
  const speed = baseSpeed * (0.85 + r() * 0.3);
  const offset = r() * SPAN;
  const pads: PadDef[] = [];
  for (let i = 0; i < count; i++) {
    const jitter = (r() - 0.5) * 0.8;
    const radius = PAD_R * (index < 5 ? 1.06 : 0.96 + r() * 0.14);
    pads.push({
      phase: wrap(offset + (i * SPAN) / count + jitter),
      radius,
      kind: Math.floor(r() * 3),
      spin: r() * Math.PI * 2,
    });
  }
  return { index, bank: false, speed, dir, pads };
}

export function padX(row: PondRow, pad: PadDef, t: number): number {
  return wrap(pad.phase + row.dir * row.speed * t);
}

export function padAt(row: PondRow, x: number, t: number): PadDef | null {
  let best: PadDef | null = null;
  let bestDist = Infinity;
  for (const pad of row.pads) {
    const d = Math.abs(wrap(x - padX(row, pad, t)));
    if (d <= pad.radius + 0.16 && d < bestDist) {
      best = pad;
      bestDist = d;
    }
  }
  return best;
}

export class PadHopGame {
  seed: number;
  rows = new Map<number, PondRow>();
  state: 'ready' | 'playing' | 'over' = 'ready';
  cause: 'splash' | 'reeds' | null = null;
  score = 0;
  t = 0;
  overAt: number | null = null;
  landedAt: number | null = null;
  facing = Math.PI;
  at: { row: number; x: number; pad: PadDef | null; off: number } = {
    row: 0,
    x: 0,
    pad: null,
    off: 0,
  };
  hopping: HopState | null = null;
  queued: HopCmd | null = null;

  constructor(seed = 1) {
    this.seed = seed;
    this.reset(seed);
  }

  reset(seed = this.seed) {
    this.seed = seed;
    this.rows.clear();
    this.state = 'ready';
    this.cause = null;
    this.score = 0;
    this.t = 0;
    this.overAt = null;
    this.landedAt = null;
    this.facing = Math.PI;
    this.at = { row: 0, x: 0, pad: null, off: 0 };
    this.hopping = null;
    this.queued = null;
  }

  row(i: number): PondRow {
    let r = this.rows.get(i);
    if (!r) {
      r = makeRow(i, this.seed);
      this.rows.set(i, r);
    }
    return r;
  }

  standX(t: number): number {
    if (!this.at.pad) return this.at.x;
    return padX(this.row(this.at.row), this.at.pad, t) + this.at.off;
  }

  input(cmd: HopCmd, t: number): boolean {
    if (this.state === 'over') return false;
    if (this.state === 'ready') {
      this.state = 'playing';
    }
    if (this.hopping) {
      // Queue one press during a hop so 12fps stop-motion input always feels snappy.
      this.queued = cmd;
      return true;
    }
    return this.startHop(cmd, t);
  }

  private startHop(cmd: HopCmd, t: number): boolean {
    const d = DELTA[cmd];
    const fromX = this.standX(t);
    const toRow = Math.max(0, this.at.row + d.dr);
    if (cmd === 'down' && this.at.row === 0) return false;
    const toX = Math.max(-EDGE + 0.15, Math.min(EDGE - 0.15, fromX + d.dx));
    this.facing = YAW[cmd];
    this.hopping = {
      from: { row: this.at.row, x: fromX },
      to: { row: toRow, x: toX },
      cmd,
      t0: t,
    };
    return true;
  }

  step(t: number): void {
    this.t = t;
    if (this.hopping && t - this.hopping.t0 >= HOP_TIME) {
      this.land(this.hopping.t0 + HOP_TIME);
    }
    if (this.state === 'over') return;
    if (!this.hopping && this.at.pad && Math.abs(this.standX(t)) > EDGE) {
      this.end(t, 'reeds');
      return;
    }
    if (!this.hopping && this.queued) {
      const next = this.queued;
      this.queued = null;
      this.startHop(next, t);
    }
  }

  private land(t: number): void {
    const hop = this.hopping;
    if (!hop) return;
    this.hopping = null;
    this.facing = YAW[hop.cmd];
    this.landedAt = t;

    const targetRow = this.row(hop.to.row);
    if (targetRow.bank) {
      this.at = { row: hop.to.row, x: hop.to.x, pad: null, off: 0 };
    } else {
      const pad = padAt(targetRow, hop.to.x, t);
      if (!pad) {
        this.at = { row: hop.to.row, x: hop.to.x, pad: null, off: 0 };
        this.queued = null;
        this.end(t, 'splash');
        return;
      }
      const off = wrap(hop.to.x - padX(targetRow, pad, t)) * 0.55;
      this.at = { row: hop.to.row, x: hop.to.x, pad, off };
    }

    if (hop.to.row > this.score) {
      this.score = hop.to.row;
    }
  }

  private end(t: number, cause: 'splash' | 'reeds'): void {
    this.state = 'over';
    this.cause = cause;
    this.overAt = t;
    this.queued = null;
  }

  pose(t: number): FrogPose {
    const since = this.landedAt == null ? 99 : Math.max(0, t - this.landedAt);
    if (this.hopping) {
      const air = Math.max(0, Math.min(1, (t - this.hopping.t0) / HOP_TIME));
      const x = this.hopping.from.x + (this.hopping.to.x - this.hopping.from.x) * air;
      const r = this.hopping.from.row + (this.hopping.to.row - this.hopping.from.row) * air;
      const y = Math.sin(air * Math.PI) * 0.72;
      const s = 1 + Math.sin(air * Math.PI) * 0.16;
      return { x, y, z: -r * ROW, yaw: this.facing, s, air, sink: 0, since };
    }
    const x = this.standX(t);
    const z = -this.at.row * ROW;
    const landBounce = since < 0.18 ? 1 - 0.2 * Math.sin((since / 0.18) * Math.PI) : 1;
    const sink =
      this.state === 'over' && this.cause === 'splash' && this.overAt != null
        ? Math.min(1, (t - this.overAt) / 0.55)
        : 0;
    return { x, y: 0, z, yaw: this.facing, s: landBounce, air: 0, sink, since };
  }
}

export function autopilot(game: PadHopGame, t: number): HopCmd | null {
  if (game.state === 'over' || game.hopping) return null;
  const x = game.standX(t);
  const nextRow = game.row(game.at.row + 1);
  if (nextRow.bank) return 'up';
  const landT = t + HOP_TIME;
  const hit = padAt(nextRow, x, landT);
  if (hit && Math.abs(x) < EDGE - 0.45) return 'up';
  // Gently nudge back toward center if drifting near the edge.
  if (x > 2.2) return 'left';
  if (x < -2.2) return 'right';
  return null;
}
