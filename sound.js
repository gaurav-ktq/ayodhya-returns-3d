import { STORAGE_MUTE_KEY } from '../config.js';

/**
 * Studio-layered procedural Web Audio engine for AYODHYA RETURNS.
 * Features a master dynamics compressor, filtered white-noise foley buffer
 * (bowstring snap, arrow whoosh, fire crackle, wind sweep), Astra switch chimes,
 * bow draw/charge-ready cues, Ravana roars, and festive Diwali celebration audio.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.muted = this._loadMuted();
    this.unlocked = false;
  }

  _loadMuted() {
    try {
      return localStorage.getItem(STORAGE_MUTE_KEY) === '1';
    } catch {
      return false;
    }
  }

  unlock() {
    if (!this.unlocked) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();

        // Master bus with DynamicsCompressor for crisp, punchy, distortion-free sound
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 6;
        comp.attack.value = 0.004;
        comp.release.value = 0.14;

        const gain = this.ctx.createGain();
        gain.gain.value = 0.9;
        gain.connect(comp);
        comp.connect(this.ctx.destination);
        this.master = gain;

        // Pre-bake 2s of white noise for foley (bow whoosh, fire, wind, explosions)
        const len = this.ctx.sampleRate * 2;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        this.noiseBuffer = buf;

        this.unlocked = true;
      } catch {
        return;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem(STORAGE_MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      // ignore
    }
    return this.muted;
  }

  _ready() {
    return this.ctx && this.master && !this.muted && this.ctx.state === 'running';
  }

  _osc(f0, f1, dur, type = 'sine', vol = 0.16, delay = 0) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(28, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.015, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.04);
  }

  _noise(dur, filterType = 'bandpass', f0 = 1200, f1 = 400, q = 1.4, vol = 0.18, delay = 0) {
    if (!this._ready() || !this.noiseBuffer) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) filter.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.04);
  }

  // ---- Temple Shankh (Conch) on Act Start ----
  playShankh() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    o.type = 'sawtooth';
    o2.type = 'triangle';
    filter.type = 'bandpass';
    filter.Q.value = 2.6;
    filter.frequency.setValueAtTime(480, t);
    filter.frequency.linearRampToValueAtTime(920, t + 0.4);
    filter.frequency.linearRampToValueAtTime(520, t + 1.25);

    o.frequency.setValueAtTime(215, t);
    o.frequency.exponentialRampToValueAtTime(261.63, t + 0.3);
    o.frequency.setValueAtTime(261.63, t + 0.95);
    o.frequency.exponentialRampToValueAtTime(246.9, t + 1.3);
    o2.frequency.setValueAtTime(430, t);
    o2.frequency.exponentialRampToValueAtTime(523.25, t + 0.3);

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.22);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.35);

    o.connect(filter);
    o2.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    o.start(t);
    o2.start(t);
    o.stop(t + 1.4);
    o2.stop(t + 1.4);
  }

  // ---- Distinct, Crystal-Clear Astra Switch Audio ----
  playAstraSwitch(index) {
    if (index === 0) {
      // Surya: bright golden bell chime
      this._osc(880, 1320, 0.14, 'triangle', 0.16);
      this._osc(1760, 1760, 0.18, 'sine', 0.08, 0.02);
    } else if (index === 1) {
      // Agni: igniting flame whoosh + ember crack
      this._noise(0.22, 'bandpass', 600, 1800, 1.2, 0.24);
      this._osc(260, 480, 0.16, 'sawtooth', 0.12);
    } else if (index === 2) {
      // Vayu: airy sweeping wind-chime rush
      this._noise(0.24, 'highpass', 1400, 3200, 1.8, 0.2);
      this._osc(660, 990, 0.15, 'sine', 0.12);
      this._osc(990, 1320, 0.14, 'sine', 0.09, 0.05);
    }
  }

  // ---- Bowstring Draw & Full-Charge Ready Ping ----
  playBowDraw() {
    // Subtle taut leather/string stretch
    this._noise(0.16, 'bandpass', 420, 960, 3.2, 0.11);
    this._osc(150, 230, 0.15, 'triangle', 0.06);
  }

  playChargeReady() {
    // Crisp golden resonance telling player "FULL CRIT READY!"
    this._osc(1046.5, 1046.5, 0.16, 'sine', 0.14);
    this._osc(1567.98, 1567.98, 0.2, 'triangle', 0.11, 0.03);
  }

  // ---- Rich Layered Arrow Release ----
  playBowRelease(charged = false, astraId = 'surya') {
    // 1. Crisp bowstring twang + wood snap
    this._osc(charged ? 320 : 250, 95, 0.13, 'triangle', charged ? 0.24 : 0.18);
    // 2. High-speed arrow air-whoosh
    this._noise(charged ? 0.2 : 0.14, 'bandpass', charged ? 2800 : 2100, 620, 1.6, charged ? 0.26 : 0.18);

    // 3. Astra signature tail
    if (astraId === 'agni') {
      this._noise(0.26, 'lowpass', 1400, 320, 1.0, 0.26);
      this._osc(380, 130, 0.22, 'sawtooth', 0.16);
    } else if (astraId === 'vayu') {
      this._noise(0.24, 'highpass', 1800, 3800, 2.0, 0.22);
      this._osc(620, 1180, 0.15, 'sine', 0.12);
      this._osc(820, 1420, 0.14, 'triangle', 0.09, 0.03);
    } else if (charged) {
      this._osc(880, 1320, 0.18, 'sine', 0.14);
      this._osc(1320, 1760, 0.16, 'triangle', 0.09, 0.02);
    }
  }

  playDash() {
    this._noise(0.18, 'bandpass', 1600, 480, 1.4, 0.22);
    this._osc(260, 620, 0.15, 'sine', 0.13);
  }

  playParry() {
    // Resonant metallic celestial deflect clang
    this._osc(987.77, 1975.5, 0.18, 'triangle', 0.2);
    this._osc(1480, 2217, 0.22, 'sine', 0.15, 0.02);
    this._noise(0.1, 'highpass', 3000, 5000, 1.0, 0.16);
  }

  playHit(crit = false) {
    this._osc(crit ? 210 : 170, 52, 0.15, 'sawtooth', crit ? 0.22 : 0.16);
    this._noise(0.1, 'bandpass', 1100, 400, 1.2, crit ? 0.22 : 0.14);
    if (crit) {
      this._osc(987.77, 1318.5, 0.16, 'triangle', 0.14);
    }
  }

  playAgniBlast() {
    this._noise(0.42, 'lowpass', 950, 120, 0.9, 0.34);
    this._osc(145, 36, 0.38, 'sawtooth', 0.24);
    this._osc(240, 60, 0.3, 'triangle', 0.16);
  }

  playBrahmastra() {
    this._noise(0.9, 'bandpass', 2400, 420, 1.0, 0.3);
    [261.63, 329.63, 392.0, 523.25, 659.25, 783.99].forEach((f, i) => {
      this._osc(f, f * 1.03, 1.2, i % 2 === 0 ? 'triangle' : 'sine', 0.11, i * 0.045);
    });
    this._osc(98, 36, 0.95, 'sawtooth', 0.24);
  }

  playBossRoar() {
    this._osc(135, 58, 0.55, 'sawtooth', 0.22);
    this._osc(96, 46, 0.62, 'triangle', 0.2, 0.04);
    this._noise(0.45, 'bandpass', 420, 180, 1.8, 0.22);
  }

  playHeadExtinguish() {
    this._noise(0.35, 'bandpass', 1400, 260, 1.2, 0.28);
    this._osc(440, 130, 0.34, 'sawtooth', 0.2);
    this._osc(660, 990, 0.26, 'triangle', 0.15, 0.06);
  }

  playPlayerHurt() {
    this._osc(175, 58, 0.26, 'sawtooth', 0.24);
    this._noise(0.18, 'lowpass', 700, 180, 1.2, 0.2);
  }

  playHeal() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._osc(f, f, 0.24, 'sine', 0.12, i * 0.055);
    });
  }

  playDiwaliVictory() {
    // Festive Bhupali raga arpeggio + deep temple dhol
    const notes = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 659.25, 783.99];
    notes.forEach((f, i) => {
      this._osc(f, f * 1.01, 0.52, 'triangle', 0.14, i * 0.09);
    });
    this._osc(130.8, 58, 0.32, 'sine', 0.28, 0.08);
    this._osc(130.8, 58, 0.32, 'sine', 0.28, 0.44);
  }

  playFireworkPop() {
    this._noise(0.28, 'bandpass', 1800, 320, 1.1, 0.18);
    this._osc(220 + Math.random() * 140, 52, 0.24, 'sawtooth', 0.12);
  }

  playClick() {
    this._osc(560, 780, 0.06, 'sine', 0.1);
  }
}
