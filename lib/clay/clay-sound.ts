// Tactile WebAudio sound effects for Tama Clay World and Free Clay Games.
// Zero audio files; mute preference persists safely in localStorage.

import { safeStorageGet, safeStorageSet } from './stage-host';

const MUTE_KEY = 'tama-tama-clay-muted';

class ClaySoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private _muted: boolean | null = null;
  private listeners = new Set<() => void>();

  get muted(): boolean {
    if (this._muted === null) {
      this._muted = safeStorageGet(MUTE_KEY) === '1';
    }
    return this._muted;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  toggle(): boolean {
    this._muted = !this.muted;
    safeStorageSet(MUTE_KEY, this._muted ? '1' : '0');
    this.listeners.forEach(l => l());
    return this._muted;
  }

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.8;
    this.master.connect(this.ctx.destination);
    return this.ctx;
  }

  unlock(): boolean {
    const c = this.ensure();
    if (!c) return false;
    if (c.state === 'suspended' || (c.state as string) === 'interrupted') {
      try {
        void c.resume?.();
      } catch {
        // will retry on next gesture
      }
    }
    return true;
  }

  private canPlay(): boolean {
    if (this.muted) return false;
    this.unlock();
    return Boolean(this.ctx && this.master && this.ctx.state !== 'closed');
  }

  private tone(
    from: number,
    to: number,
    dur: number,
    vol = 0.16,
    at = 0,
    type: OscillatorType = 'sine',
  ) {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const t0 = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, from), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  private noise(dur: number, vol: number, from: number, to: number, type: BiquadFilterType = 'lowpass') {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    if (!this.noiseBuffer) {
      this.noiseBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.5), ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    src.buffer = this.noiseBuffer;
    filter.type = type;
    filter.frequency.setValueAtTime(from, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  }

  plop() {
    if (!this.canPlay()) return;
    this.tone(360 + Math.random() * 45, 145, 0.13, 0.17);
  }

  jump() {
    if (!this.canPlay()) return;
    this.tone(240, 560, 0.14, 0.15, 0, 'triangle');
  }

  chomp() {
    if (!this.canPlay()) return;
    this.tone(290, 120, 0.08, 0.18, 0, 'triangle');
    this.tone(340, 150, 0.08, 0.18, 0.11, 'triangle');
    this.tone(520, 740, 0.16, 0.12, 0.24, 'sine');
  }

  giggle() {
    if (!this.canPlay()) return;
    this.tone(480, 620, 0.07, 0.13, 0);
    this.tone(540, 710, 0.07, 0.13, 0.09);
    this.tone(600, 790, 0.09, 0.13, 0.18);
  }

  splash() {
    if (!this.canPlay()) return;
    this.noise(0.3, 0.2, 1400, 320, 'bandpass');
    this.tone(260, 80, 0.24, 0.11);
  }

  thud() {
    if (!this.canPlay()) return;
    this.noise(0.12, 0.14, 580, 180);
    this.tone(150, 60, 0.14, 0.15);
  }

  coin() {
    if (!this.canPlay()) return;
    this.tone(987.77, 987.77, 0.09, 0.13, 0, 'triangle');
    this.tone(1318.51, 1318.51, 0.24, 0.13, 0.075, 'triangle');
  }

  sparkle() {
    if (!this.canPlay()) return;
    this.tone(523.25, 523.25, 0.14, 0.12, 0);
    this.tone(659.25, 659.25, 0.14, 0.12, 0.065);
    this.tone(783.99, 783.99, 0.14, 0.12, 0.13);
    this.tone(1046.5, 1046.5, 0.28, 0.13, 0.195);
  }
}

export const claySound = new ClaySoundEngine();
