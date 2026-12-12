import type { GameSettings } from '../save/schema';

export type SfxKind =
  | 'shot'
  | 'hit'
  | 'kill'
  | 'shard'
  | 'levelup'
  | 'pick'
  | 'dash'
  | 'hurt'
  | 'bossWarn'
  | 'bossDie'
  | 'chest'
  | 'click';

/**
 * Procedural Web Audio SFX synthesizer with per-sound polyphony limits,
 * shard streak pitch escalation, ducking, compression, and visibility mute.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  private settings: GameSettings;
  private mutedByVisibility = false;
  private ducked = false;
  private shardStreak = 0;
  private lastShardAt = 0;
  private readonly lastPlayed = new Map<SfxKind, number>();

  constructor(settings: GameSettings) {
    this.settings = settings;
  }

  unlock(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return false;
      this.ctx = new Ctor();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx.state === 'running';
  }

  getContext(): AudioContext | null {
    return this.ctx;
  }

  getMusicOutput(): GainNode | null {
    return this.musicGain;
  }

  updateSettings(settings: GameSettings): void {
    this.settings = settings;
    this.applyVolumes();
  }

  setVisibilityMuted(muted: boolean): void {
    this.mutedByVisibility = muted;
    this.applyVolumes();
  }

  setDucked(ducked: boolean): void {
    this.ducked = ducked;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const master = this.mutedByVisibility ? 0 : this.settings.masterVolume;
    const musicMul = this.ducked ? 0.38 : 1;
    this.masterGain.gain.setTargetAtTime(master, now, 0.02);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.02);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * musicMul, now, 0.04);
  }

  play(kind: SfxKind): void {
    if (!this.ctx || !this.sfxGain || this.mutedByVisibility || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    const minInterval = this.minIntervalFor(kind);
    const prev = this.lastPlayed.get(kind) ?? 0;
    if (nowMs - prev < minInterval) return;
    this.lastPlayed.set(kind, nowMs);

    switch (kind) {
      case 'shot':
        this.tone(700, 310, 0.045, 'triangle', 0.05);
        break;
      case 'hit':
        this.tone(240, 110, 0.045, 'sawtooth', 0.055);
        break;
      case 'kill':
        this.tone(360, 90, 0.11, 'square', 0.1);
        break;
      case 'shard': {
        if (nowMs - this.lastShardAt < 450) this.shardStreak = Math.min(14, this.shardStreak + 1);
        else this.shardStreak = 0;
        this.lastShardAt = nowMs;
        const base = 520 + this.shardStreak * 42;
        this.tone(base, base * 1.25, 0.06, 'sine', 0.09);
        break;
      }
      case 'levelup':
        this.tone(440, 660, 0.12, 'triangle', 0.18, 0);
        this.tone(660, 880, 0.18, 'triangle', 0.18, 0.09);
        break;
      case 'pick':
        this.tone(540, 820, 0.1, 'sine', 0.15);
        break;
      case 'dash':
        this.tone(480, 140, 0.12, 'sawtooth', 0.14);
        break;
      case 'hurt':
        this.tone(180, 75, 0.18, 'sawtooth', 0.22);
        break;
      case 'bossWarn':
        this.tone(160, 130, 0.22, 'sawtooth', 0.2, 0);
        this.tone(160, 130, 0.24, 'sawtooth', 0.2, 0.26);
        break;
      case 'bossDie':
        this.tone(260, 55, 0.45, 'sawtooth', 0.24, 0);
        this.tone(520, 120, 0.35, 'square', 0.16, 0.08);
        break;
      case 'chest':
        this.tone(523, 659, 0.11, 'triangle', 0.18, 0);
        this.tone(659, 784, 0.11, 'triangle', 0.18, 0.09);
        this.tone(784, 1046, 0.18, 'triangle', 0.2, 0.18);
        break;
      case 'click':
        this.tone(640, 760, 0.04, 'sine', 0.1);
        break;
    }
  }

  private minIntervalFor(kind: SfxKind): number {
    switch (kind) {
      case 'shot':
        return 85;
      case 'hit':
        return 45;
      case 'kill':
      case 'shard':
        return 35;
      default:
        return 0;
    }
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
  ): void {
    const ctx = this.ctx;
    const out = this.sfxGain;
    if (!ctx || !out) return;

    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t0 + duration);

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(gain);
    gain.connect(out);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }
}
