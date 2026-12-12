import type { AudioManager } from './AudioManager';

export type MusicIntensity = 'menu' | 'calm' | 'combat' | 'boss';

// Am -> F -> C -> G synthwave progression (roots in audible 110..196 Hz range)
const CHORDS: ReadonlyArray<{ bass: number; arp: readonly number[]; lead: number }> = [
  { bass: 110.0, arp: [220.0, 261.63, 329.63, 440.0], lead: 440.0 }, // Am
  { bass: 87.31, arp: [174.61, 220.0, 261.63, 349.23], lead: 349.23 }, // F
  { bass: 130.81, arp: [261.63, 329.63, 392.0, 523.25], lead: 523.25 }, // C
  { bass: 98.0, arp: [196.0, 246.94, 293.66, 392.0], lead: 392.0 }, // G
];

const LEAD_PATTERN = [0, -1, 2, 1, 3, -1, 2, 0, 1, -1, 3, 2, 1, 0, -1, 2];

/**
 * Procedural synthwave step sequencer with punchy bass, kick/hat percussion,
 * harmonic arpeggio, and boss lead layers.
 */
export class MusicDirector {
  private intensity: MusicIntensity = 'menu';
  private step = 0;
  private accum = 0;
  private paused = false;
  private noiseBuffer: AudioBuffer | null = null;

  constructor(private readonly audio: AudioManager) {}

  setIntensity(intensity: MusicIntensity): void {
    this.intensity = intensity;
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  update(dt: number): void {
    if (this.paused) return;
    const ctx = this.audio.getContext();
    const out = this.audio.getMusicOutput();
    if (!ctx || !out || ctx.state !== 'running') return;

    const stepDur =
      this.intensity === 'boss'
        ? 0.125 // 120 BPM 16ths
        : this.intensity === 'combat'
          ? 0.138
          : this.intensity === 'calm'
            ? 0.155
            : 0.17;

    this.accum += Math.min(dt, 0.1);
    if (this.accum < stepDur) return;
    this.accum -= stepDur;

    const s = this.step++;
    const barStep = s % 16;
    const chord = CHORDS[Math.floor(s / 16) % CHORDS.length];
    const now = ctx.currentTime;

    // 1. Driving synthwave bassline (audible on phone & desktop speakers)
    if (this.intensity === 'combat' || this.intensity === 'boss' || barStep % 2 === 0) {
      const octaveBoost = barStep % 4 === 2 && this.intensity !== 'menu' ? 2 : 1;
      const bassFreq = chord.bass * octaveBoost;
      this.playFilteredNote(ctx, out, now, bassFreq, stepDur * 0.88, 'sawtooth', 0.16, 680);
    }

    // 2. Kick drum on quarter beats + crisp hi-hat on off-beats
    if (barStep % 4 === 0 && (this.intensity !== 'menu' || barStep % 8 === 0)) {
      this.playKick(ctx, out, now, this.intensity === 'boss' ? 0.24 : 0.19);
    }
    if ((this.intensity === 'combat' || this.intensity === 'boss') && barStep % 2 === 1) {
      this.playHiHat(ctx, out, now, barStep % 4 === 2 ? 0.055 : 0.035);
    }

    // 3. Harmonic arpeggio across all scenes
    if (this.intensity !== 'menu' || barStep % 2 === 0) {
      const arpFreq = chord.arp[barStep % chord.arp.length];
      const arpVol = this.intensity === 'menu' ? 0.065 : this.intensity === 'calm' ? 0.075 : 0.09;
      this.playFilteredNote(ctx, out, now, arpFreq, stepDur * 0.72, 'triangle', arpVol, 1800);
    }

    // 4. Lead synth melody in combat & boss
    if (this.intensity === 'combat' || this.intensity === 'boss') {
      const idx = LEAD_PATTERN[barStep];
      if (idx >= 0) {
        const freq = chord.arp[idx] * (this.intensity === 'boss' ? 2 : 1);
        const leadVol = this.intensity === 'boss' ? 0.095 : 0.065;
        this.playFilteredNote(ctx, out, now, freq, stepDur * 1.45, 'square', leadVol, 2200);
      }
    }
  }

  private playFilteredNote(
    ctx: AudioContext,
    out: GainNode,
    time: number,
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    cutoff: number,
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playKick(ctx: AudioContext, out: GainNode, time: number, vol: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

    osc.connect(gain);
    gain.connect(out);
    osc.start(time);
    osc.stop(time + 0.15);
  }

  private playHiHat(ctx: AudioContext, out: GainNode, time: number, vol: number): void {
    if (!this.noiseBuffer) {
      const len = Math.floor(ctx.sampleRate * 0.04);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    }

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6500, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.035);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(time);
  }
}
