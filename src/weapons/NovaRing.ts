import Phaser from 'phaser';
import { COLOR } from '../config/palette';
import { MAX_ENEMY_RADIUS } from '../data/enemies';
import { NOVA_RING_DEF } from '../data/weapons';
import type { Enemy } from '../entities/Enemy';
import type { Weapon, WeaponContext } from './Weapon';

const PULSE_DURATION = 0.28;

/** Periodic expanding shockwave with knockback. Evolves into Solar Pulse. */
export class NovaRing implements Weapon {
  readonly id = NOVA_RING_DEF.id;
  readonly maxLevel = NOVA_RING_DEF.maxLevel;
  level = 1;
  evolved = false;

  private timer = 0.5;
  private ringTimer = 0;
  private ringX = 0;
  private ringY = 0;
  private ringMaxRadius = 150;
  private readonly gfx: Phaser.GameObjects.Graphics;
  private readonly scratch: Enemy[] = [];

  constructor(scene: Phaser.Scene) {
    this.gfx = scene.add.graphics().setDepth(19).setBlendMode(Phaser.BlendModes.ADD);
  }

  setLevel(level: number): void {
    this.level = Math.max(1, Math.min(this.maxLevel, level));
  }

  evolve(): void {
    this.level = this.maxLevel;
    this.evolved = true;
  }

  update(dt: number, ctx: WeaponContext): void {
    const { player, enemies } = ctx;
    const stats = NOVA_RING_DEF.levels[this.level - 1];

    if (this.ringTimer > 0) {
      this.ringTimer = Math.max(0, this.ringTimer - dt);
      const p = 1 - this.ringTimer / PULSE_DURATION;
      const r = this.ringMaxRadius * p;
      const color = this.evolved ? COLOR.gold : COLOR.magenta;
      this.gfx.clear();
      this.gfx.lineStyle(this.evolved ? 6 : 4, color, (1 - p) * 0.95);
      this.gfx.strokeCircle(this.ringX, this.ringY, r);
      this.gfx.fillStyle(color, (1 - p) * 0.14);
      this.gfx.fillCircle(this.ringX, this.ringY, r);
      if (this.ringTimer <= 0) this.gfx.clear();
    }

    this.timer -= dt;
    if (this.timer > 0) return;

    this.timer = (this.evolved ? stats.cooldown * 0.55 : stats.cooldown) * player.stats.cooldownMul;
    const maxR = stats.maxRadius * player.stats.rangeMul * (this.evolved ? 1.3 : 1);
    const baseDmg = this.evolved ? stats.damage * 1.45 : stats.damage;
    const kb = this.evolved ? stats.knockback * 1.4 : stats.knockback;

    this.ringX = player.x;
    this.ringY = player.y;
    this.ringMaxRadius = maxR;
    this.ringTimer = PULSE_DURATION;

    const cand = enemies.hash.query(player.x, player.y, maxR + MAX_ENEMY_RADIUS, this.scratch);
    const { amount, crit } = player.rollDamage(baseDmg);
    for (let i = 0; i < cand.length; i++) {
      const e = cand[i];
      if (!e.alive) continue;
      const dx = e.x - player.x;
      const dy = e.y - player.y;
      const r = e.radius + maxR;
      if (dx * dx + dy * dy <= r * r) {
        const dist = Math.hypot(dx, dy) || 1;
        const nx = dx / dist;
        const ny = dy / dist;
        enemies.damage(e, amount, nx, ny, crit, kb / 180);
      }
    }
  }

  destroy(): void {
    this.gfx.destroy();
  }
}
