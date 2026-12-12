import type { EventBus } from '../core/EventBus';
import type { RunState } from '../core/RunState';

/** Tracks kill streaks, combo multiplier (up to x5), and rolling kills/sec for director pacing. */
export class ComboSystem {
  private streak = 0;
  private recentKills = 0;
  private recentTimer = 0;
  private readonly offKill: () => void;

  killsPerSecond = 0;

  constructor(bus: EventBus, private readonly state: RunState) {
    this.offKill = bus.on('enemy:killed', (e) => {
      if (e.score <= 0) return;
      this.streak++;
      this.recentKills++;
      this.state.comboTimer = this.state.comboWindow;
      this.state.comboMultiplier = Math.min(5, 1 + Math.floor(this.streak / 3) * 0.25);
    });
  }

  update(dt: number): void {
    if (this.state.comboTimer > 0) {
      this.state.comboTimer = Math.max(0, this.state.comboTimer - dt);
      if (this.state.comboTimer <= 0) {
        this.streak = 0;
        this.state.comboMultiplier = 1;
      }
    }

    this.recentTimer += dt;
    if (this.recentTimer >= 2.0) {
      this.killsPerSecond = this.recentKills / this.recentTimer;
      this.recentKills = 0;
      this.recentTimer = 0;
    }
  }

  destroy(): void {
    this.offKill();
  }
}
