import type { PerformanceTier } from '../save/schema';

/**
 * Monitors rolling frame times in 'auto' mode and drops to Low quality
 * once average frame time stays above 20 ms (never flips back up in the same session).
 */
export class FrameMonitor {
  private avgMs = 16.6;
  private samples = 0;
  private latchedLow = false;

  constructor(private tier: PerformanceTier) {
    if (tier === 'low') this.latchedLow = true;
  }

  setTier(tier: PerformanceTier): void {
    this.tier = tier;
    if (tier === 'low') this.latchedLow = true;
    else if (tier === 'high') this.latchedLow = false;
  }

  record(rawDeltaMs: number): boolean {
    if (this.tier === 'low') return true;
    if (this.tier === 'high') return false;
    if (this.latchedLow) return true;

    const clamped = Math.min(rawDeltaMs, 100);
    this.avgMs = this.avgMs * 0.94 + clamped * 0.06;
    this.samples++;
    if (this.samples > 75 && this.avgMs > 20) {
      this.latchedLow = true;
    }
    return this.latchedLow;
  }

  get isLow(): boolean {
    return this.tier === 'low' || (this.tier === 'auto' && this.latchedLow);
  }
}
