import { WORLD_HEIGHT, WORLD_WIDTH } from '../config/constants';
import type { Rng } from '../core/Rng';
import { ENEMIES, type EnemyDef } from '../data/enemies';
import {
  DIRECTOR_TUNING,
  ENEMY_UNLOCKS,
  PATTERN_UNLOCKS,
  type SpawnPattern,
  type UnlockEntry,
} from '../data/waves';

export interface SpawnInstruction {
  def: EnemyDef;
  x: number;
  y: number;
  hpMul: number;
  speedMul: number;
  isElite: boolean;
}

export interface DirectorContext {
  time: number;
  playerX: number;
  playerY: number;
  playerHpRatio: number;
  recentKillsPerSec: number;
  activeCount: number;
  maxActive: number;
  swarmNight: boolean;
  spawnMinDist?: number;
}

/**
 * Pure-logic budget-driven Spawn Director.
 * Accumulates threat budget over time, rubber-bands to player state, and picks spawn patterns.
 */
export class SpawnDirector {
  budget = 4;
  private spawnTimer = 0.6;
  private bossLockTimer = 0;
  private reliefPauseTimer = 0;
  private reliefCooldown = 0;

  constructor(private readonly rng: Rng) {}

  lockForBoss(seconds = DIRECTOR_TUNING.bossSpawnLockSeconds): void {
    this.bossLockTimer = Math.max(this.bossLockTimer, seconds);
  }

  update(dt: number, ctx: DirectorContext): SpawnInstruction[] {
    const out: SpawnInstruction[] = [];
    if (this.bossLockTimer > 0) {
      this.bossLockTimer = Math.max(0, this.bossLockTimer - dt);
      return out;
    }

    this.reliefCooldown = Math.max(0, this.reliefCooldown - dt);
    if (this.reliefPauseTimer > 0) {
      this.reliefPauseTimer = Math.max(0, this.reliefPauseTimer - dt);
      return out;
    }

    // Rubber-band relief when player is near death.
    if (ctx.playerHpRatio > 0 && ctx.playerHpRatio < 0.25 && this.reliefCooldown <= 0 && ctx.time > 30) {
      this.reliefPauseTimer = 2.8;
      this.reliefCooldown = 25;
      return out;
    }

    // Budget accrual + rubber-band escalation when player dominates.
    const minutes = ctx.time / 60;
    let rate = DIRECTOR_TUNING.baseBudgetPerSec + minutes * DIRECTOR_TUNING.budgetGrowthPerMin;
    if (ctx.swarmNight) rate *= 1.35;
    if (ctx.playerHpRatio > 0.85 && ctx.recentKillsPerSec > 3.5) rate *= 1.28;

    this.budget = Math.min(DIRECTOR_TUNING.maxBudgetBank, this.budget + rate * dt);

    this.spawnTimer -= dt;
    if (this.spawnTimer > 0 || ctx.activeCount >= ctx.maxActive) return out;
    this.spawnTimer = Math.max(0.45, DIRECTOR_TUNING.spawnInterval - minutes * 0.04);

    const eligible = ENEMY_UNLOCKS.filter((u) => ctx.time >= u.unlockTime);
    if (eligible.length === 0) return out;

    const entry = this.pickWeightedEntry(eligible);
    const def = ENEMIES[entry.id];
    const desiredCount = this.rng.int(entry.minGroup, entry.maxGroup);
    const affordable = Math.min(desiredCount, Math.max(1, Math.floor(this.budget / def.cost)));
    if (this.budget < def.cost) return out;

    const room = ctx.maxActive - ctx.activeCount;
    const count = Math.min(affordable, room);
    if (count <= 0) return out;

    this.budget -= count * def.cost;

    const pattern = this.pickPattern(ctx.time);
    const hpMul = 1 + minutes * 0.24 + Math.max(0, minutes - 6) * 0.14;
    const speedMul = 1 + Math.min(0.45, minutes * 0.045);

    const eliteAllowed = ctx.time >= DIRECTOR_TUNING.eliteStartTime;
    const eliteChance = eliteAllowed ? Math.min(0.22, DIRECTOR_TUNING.eliteBaseChance + minutes * 0.01) : 0;

    this.generatePattern(pattern, count, ctx.playerX, ctx.playerY, ctx.spawnMinDist ?? 660, (x, y, idx) => {
      const isElite = idx === 0 && count <= 5 && this.rng.next() < eliteChance;
      out.push({ def, x, y, hpMul, speedMul, isElite });
    });

    return out;
  }

  private pickWeightedEntry(entries: readonly UnlockEntry[]): UnlockEntry {
    let total = 0;
    for (const e of entries) total += e.weight;
    let r = this.rng.range(0, total);
    for (const e of entries) {
      r -= e.weight;
      if (r <= 0) return e;
    }
    return entries[entries.length - 1];
  }

  private pickPattern(time: number): SpawnPattern {
    const unlocked = PATTERN_UNLOCKS.filter((p) => time >= p.unlockTime);
    return this.rng.pick(unlocked).pattern;
  }

  private generatePattern(
    pattern: SpawnPattern,
    count: number,
    px: number,
    py: number,
    minDist: number,
    emit: (x: number, y: number, idx: number) => void,
  ): void {
    const clampX = (x: number) => Math.min(WORLD_WIDTH - 36, Math.max(36, x));
    const clampY = (y: number) => Math.min(WORLD_HEIGHT - 36, Math.max(36, y));

    if (pattern === 'surround') {
      const base = this.rng.range(0, Math.PI * 2);
      const dist = Math.max(620, minDist - 20);
      for (let i = 0; i < count; i++) {
        const a = base + (i / count) * Math.PI * 2;
        emit(clampX(px + Math.cos(a) * dist), clampY(py + Math.sin(a) * dist), i);
      }
      return;
    }

    if (pattern === 'pincer') {
      const base = this.rng.range(0, Math.PI * 2);
      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? base : base + Math.PI;
        const a = side + this.rng.range(-0.28, 0.28);
        const d = this.rng.range(minDist, minDist + 100);
        emit(clampX(px + Math.cos(a) * d), clampY(py + Math.sin(a) * d), i);
      }
      return;
    }

    if (pattern === 'swarmBurst') {
      const a = this.rng.range(0, Math.PI * 2);
      const cx = px + Math.cos(a) * (minDist + 20);
      const cy = py + Math.sin(a) * (minDist + 20);
      for (let i = 0; i < count; i++) {
        emit(clampX(cx + this.rng.range(-85, 85)), clampY(cy + this.rng.range(-85, 85)), i);
      }
      return;
    }

    if (pattern === 'lineFormation') {
      const a = this.rng.range(0, Math.PI * 2);
      const cx = px + Math.cos(a) * (minDist + 30);
      const cy = py + Math.sin(a) * (minDist + 30);
      const perpX = -Math.sin(a);
      const perpY = Math.cos(a);
      const spacing = 42;
      const half = (count - 1) / 2;
      for (let i = 0; i < count; i++) {
        const off = (i - half) * spacing;
        emit(clampX(cx + perpX * off), clampY(cy + perpY * off), i);
      }
      return;
    }

    // edgeRing
    for (let i = 0; i < count; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const d = this.rng.range(minDist, minDist + 120);
      emit(clampX(px + Math.cos(a) * d), clampY(py + Math.sin(a) * d), i);
    }
  }
}
