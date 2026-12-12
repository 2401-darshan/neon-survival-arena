import Phaser from 'phaser';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../config/constants';
import type { EventBus } from '../core/EventBus';
import { Pool } from '../core/Pool';
import type { Rng } from '../core/Rng';
import { Pickup, type PickupKind } from '../entities/Pickup';
import type { Player } from '../entities/Player';

const REPAIR_HEAL = 30;

/** Manages Repair Nodes (from elites) and Core Chests (from bosses). */
export class PickupSystem {
  readonly list: Pickup[] = [];
  private readonly pool: Pool<Pickup>;
  private readonly offKill: () => void;
  private pendingChests = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly bus: EventBus,
    private readonly rng: Rng,
  ) {
    this.pool = new Pool<Pickup>(
      () => new Pickup(scene),
      (p) => p.release(),
      12,
    );

    this.offKill = bus.on('enemy:killed', (e) => {
      if (e.isElite && this.rng.next() < 0.45) {
        this.spawn('repair', e.x, e.y);
      }
    });
  }

  spawn(kind: PickupKind, x: number, y: number): void {
    const cx = Phaser.Math.Clamp(x, 32, WORLD_WIDTH - 32);
    const cy = Phaser.Math.Clamp(y, 32, WORLD_HEIGHT - 32);
    const p = this.pool.acquire().init(kind, cx, cy);
    p.listIndex = this.list.length;
    this.list.push(p);
  }

  update(dt: number, player: Player): void {
    const pickupR = player.stats.pickupRadius * 1.15;
    const pickupR2 = pickupR * pickupR;
    const collectR = player.radius + 18;
    const collectR2 = collectR * collectR;

    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.tick(dt);
      const dx = player.x - p.x;
      const dy = player.y - p.y;
      const d2 = dx * dx + dy * dy;

      if (d2 <= collectR2) {
        this.collect(p, player);
        continue;
      }

      if (p.kind === 'repair' && !p.magnetized && d2 <= pickupR2) {
        p.magnetized = true;
        p.speed = 240;
      }

      if (p.magnetized) {
        p.speed = Math.min(680, p.speed + 1200 * dt);
        const dist = Math.sqrt(d2) || 1;
        p.x += (dx / dist) * p.speed * dt;
        p.y += (dy / dist) * p.speed * dt;
      }
    }
  }

  hasPendingChest(): boolean {
    return this.pendingChests > 0;
  }

  consumeChest(): boolean {
    if (this.pendingChests <= 0) return false;
    this.pendingChests--;
    return true;
  }

  private collect(p: Pickup, player: Player): void {
    const kind = p.kind;
    const px = p.x;
    const py = p.y;
    this.remove(p);

    if (kind === 'repair') {
      player.heal(REPAIR_HEAL);
    } else {
      this.pendingChests++;
    }
    this.bus.emit('pickup:collected', { kind, x: px, y: py });
  }

  private remove(p: Pickup): void {
    const list = this.list;
    const last = list[list.length - 1];
    list[p.listIndex] = last;
    last.listIndex = p.listIndex;
    list.pop();
    p.listIndex = -1;
    this.pool.release(p);
  }

  destroy(): void {
    this.offKill();
    for (let i = this.list.length - 1; i >= 0; i--) this.remove(this.list[i]);
  }
}
