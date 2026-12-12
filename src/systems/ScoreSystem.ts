import type { EventBus } from '../core/EventBus';
import type { RunState } from '../core/RunState';

/** Weighted kill scores with combo multiplier plus survival time bonus. */
export class ScoreSystem {
  private readonly offKill: () => void;
  private readonly offBoss: () => void;

  constructor(bus: EventBus, private readonly state: RunState) {
    this.offKill = bus.on('enemy:killed', (e) => {
      if (e.score <= 0) return;
      state.kills++;
      state.score += Math.round(e.score * state.comboMultiplier);
    });
    this.offBoss = bus.on('boss:killed', () => {
      state.score += 500;
    });
  }

  finalScore(): number {
    return this.state.score + Math.floor(this.state.time) * 10;
  }

  destroy(): void {
    this.offKill();
    this.offBoss();
  }
}
