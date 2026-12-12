import Phaser from 'phaser';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../config/constants';
import type { EventBus } from '../core/EventBus';
import { Pool } from '../core/Pool';
import type { Rng } from '../core/Rng';
import type { RunState } from '../core/RunState';
import { xpToNext } from '../data/upgrades';
import type { Player } from '../entities/Player';
import { XpShard } from '../entities/XpShard';

const MAX_ACTIVE_SHARDS = 240;
const MAGNET_ACCEL = 1500;
const MAGNET_MAX_SPEED = 780;
const POP_DECAY = 8;

/** Owns pooled XP shards, magnet pull, XP curve, and queued level-ups. */
export class XpSystem {
  readonly list: XpShard[] = [];
  private readonly pool: Pool<XpShard>;
  private readonly offKill: () => void;
  private pendingLevels = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly bus: EventBus,
    private readonly state: RunState,
    private readonly rng: Rng,
  ) {
    this.pool = new Pool<XpShard>(
      () => new XpShard(scene),
      (s) => s.release(),
      60,
    );
    this.offKill = bus.on('enemy:killed', (e) => {
      const value = Math.max(1, Math.round(e.score / 5));
      this.spawn(e.x, e.y, value);
    });
  }

  spawn(x: number, y: number, value = 1): void {
    const cx = Phaser.Math.Clamp(x, 16, WORLD_WIDTH - 16);
    const cy = Phaser.Math.Clamp(y, 16, WORLD_HEIGHT - 16);

    // Merge into an existing shard if the cap is reached so pools never balloon.
    if (this.list.length >= MAX_ACTIVE_SHARDS) {
      for (let i = 0; i < this.list.length; i++) {
        const s = this.list[i];
        if (!s.magnetized) {
          s.value += value;
          if (s.value >= 5) s.setScale(1.35);
          return;
        }
      }
      this.list[0].value += value;
      return;
    }

    const angle = this.rng.range(0, Math.PI * 2);
    const pop = this.rng.range(45, 95);
    const shard = this.pool
      .acquire()
      .init(cx, cy, value, Math.cos(angle) * pop, Math.sin(angle) * pop);
    shard.listIndex = this.list.length;
    this.list.push(shard);
  }

  update(dt: number, player: Player): void {
    const pickupR = player.stats.pickupRadius;
    const pickupR2 = pickupR * pickupR;
    const collectR = player.radius + 10;
    const collectR2 = collectR * collectR;
    const decay = Math.min(1, dt * POP_DECAY);

    for (let i = this.list.length - 1; i >= 0; i--) {
      const s = this.list[i];
      const dx = player.x - s.x;
      const dy = player.y - s.y;
      const d2 = dx * dx + dy * dy;

      if (d2 <= collectR2) {
        this.collect(s, player);
        continue;
      }

      if (!s.magnetized && d2 <= pickupR2) {
        s.magnetized = true;
        s.speed = 200;
      }

      if (s.magnetized) {
        s.speed = Math.min(MAGNET_MAX_SPEED, s.speed + MAGNET_ACCEL * dt);
        const dist = Math.sqrt(d2) || 1;
        s.x += (dx / dist) * s.speed * dt;
        s.y += (dy / dist) * s.speed * dt;
      } else if (s.vx !== 0 || s.vy !== 0) {
        s.x = Phaser.Math.Clamp(s.x + s.vx * dt, 16, WORLD_WIDTH - 16);
        s.y = Phaser.Math.Clamp(s.y + s.vy * dt, 16, WORLD_HEIGHT - 16);
        s.vx -= s.vx * decay;
        s.vy -= s.vy * decay;
        if (Math.abs(s.vx) < 1 && Math.abs(s.vy) < 1) s.vx = s.vy = 0;
      }
    }
  }

  addXp(amount: number): void {
    const s = this.state;
    s.xp += amount;
    while (s.xp >= s.xpToNext) {
      s.xp -= s.xpToNext;
      s.level++;
      s.xpToNext = xpToNext(s.level);
      this.pendingLevels++;
      this.bus.emit('level:up', { level: s.level });
    }
  }

  hasPendingLevelUp(): boolean {
    return this.pendingLevels > 0;
  }

  consumeLevelUp(): boolean {
    if (this.pendingLevels <= 0) return false;
    this.pendingLevels--;
    return true;
  }

  private collect(s: XpShard, player: Player): void {
    const value = Math.max(1, Math.round(s.value * player.stats.xpMul));
    this.remove(s);
    this.bus.emit('shard:collected', { value });
    this.addXp(value);
  }

  private remove(s: XpShard): void {
    const list = this.list;
    const last = list[list.length - 1];
    list[s.listIndex] = last;
    last.listIndex = s.listIndex;
    list.pop();
    s.listIndex = -1;
    this.pool.release(s);
  }

  destroy(): void {
    this.offKill();
    for (let i = this.list.length - 1; i >= 0; i--) this.remove(this.list[i]);
  }
}
