import Phaser from 'phaser';
import { TEXTURE } from '../config/constants';
import { COLOR } from '../config/palette';
import { MAX_ENEMY_RADIUS } from '../data/enemies';
import { SHARD_MINES_DEF } from '../data/weapons';
import type { Enemy } from '../entities/Enemy';
import type { Weapon, WeaponContext } from './Weapon';

interface MineInstance {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  life: number;
  armDelay: number;
  damage: number;
  blastRadius: number;
  triggerRadius: number;
}

interface BlastRing {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

/** Drops proximity mines behind the player. Evolves into Cluster Nova. */
export class ShardMines implements Weapon {
  readonly id = SHARD_MINES_DEF.id;
  readonly maxLevel = SHARD_MINES_DEF.maxLevel;
  level = 1;
  evolved = false;

  private timer = 0.4;
  private readonly mines: MineInstance[] = [];
  private readonly blasts: BlastRing[] = [];
  private readonly scratch: Enemy[] = [];
  private readonly gfx: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene) {
    this.gfx = scene.add.graphics().setDepth(18).setBlendMode(Phaser.BlendModes.ADD);
  }

  setLevel(level: number): void {
    this.level = Math.max(1, Math.min(this.maxLevel, level));
  }

  evolve(): void {
    this.level = this.maxLevel;
    this.evolved = true;
  }

  update(dt: number, ctx: WeaponContext): void {
    const { player, enemies, rng } = ctx;
    const stats = SHARD_MINES_DEF.levels[this.level - 1];

    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = (this.evolved ? stats.cooldown * 0.58 : stats.cooldown) * player.stats.cooldownMul;
      const count = this.evolved ? 5 : stats.count;
      const baseAngle = Math.atan2(-player.vy, -player.vx);
      const hasVel = Math.hypot(player.vx, player.vy) > 10;

      for (let i = 0; i < count; i++) {
        if (this.mines.length >= 24) break;
        const spread = (i - (count - 1) / 2) * 0.55;
        const angle = (hasVel ? baseAngle : rng.range(0, Math.PI * 2)) + spread;
        const mx = player.x + Math.cos(angle) * 26;
        const my = player.y + Math.sin(angle) * 26;
        const sprite = this.scene.add
          .image(mx, my, TEXTURE.Mine)
          .setDepth(9)
          .setBlendMode(Phaser.BlendModes.ADD);
        if (this.evolved) sprite.setTint(COLOR.gold);

        this.mines.push({
          sprite,
          x: mx,
          y: my,
          life: stats.lifetime,
          armDelay: 0.25,
          damage: this.evolved ? stats.damage * 1.4 : stats.damage,
          blastRadius: stats.blastRadius * player.stats.rangeMul * (this.evolved ? 1.25 : 1),
          triggerRadius: stats.triggerRadius,
        });
      }
    }

    for (let i = this.mines.length - 1; i >= 0; i--) {
      const m = this.mines[i];
      m.life -= dt;
      m.armDelay = Math.max(0, m.armDelay - dt);
      m.sprite.setRotation(m.sprite.rotation + 2.2 * dt);

      let detonate = m.life <= 0;
      if (!detonate && m.armDelay <= 0) {
        const cand = enemies.hash.query(m.x, m.y, m.triggerRadius + MAX_ENEMY_RADIUS, this.scratch);
        for (let k = 0; k < cand.length; k++) {
          const e = cand[k];
          if (!e.alive) continue;
          const dx = e.x - m.x;
          const dy = e.y - m.y;
          const r = e.radius + m.triggerRadius;
          if (dx * dx + dy * dy <= r * r) {
            detonate = true;
            break;
          }
        }
      }

      if (detonate) {
        this.explodeMine(m, player, enemies);
        m.sprite.destroy();
        this.mines.splice(i, 1);
      }
    }

    this.gfx.clear();
    for (let i = this.blasts.length - 1; i >= 0; i--) {
      const b = this.blasts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.blasts.splice(i, 1);
        continue;
      }
      const p = 1 - b.life / b.maxLife;
      const r = b.radius * (0.35 + 0.65 * p);
      const color = this.evolved ? COLOR.gold : COLOR.orange;
      this.gfx.fillStyle(color, (1 - p) * 0.22);
      this.gfx.fillCircle(b.x, b.y, r);
      this.gfx.lineStyle(3, color, (1 - p) * 0.9);
      this.gfx.strokeCircle(b.x, b.y, r);
    }
  }

  private explodeMine(m: MineInstance, player: WeaponContext['player'], enemies: WeaponContext['enemies']): void {
    const cand = enemies.hash.query(m.x, m.y, m.blastRadius + MAX_ENEMY_RADIUS, this.scratch);
    const { amount, crit } = player.rollDamage(m.damage);
    for (let k = 0; k < cand.length; k++) {
      const e = cand[k];
      if (!e.alive) continue;
      const dx = e.x - m.x;
      const dy = e.y - m.y;
      const r = e.radius + m.blastRadius;
      if (dx * dx + dy * dy <= r * r) {
        const dist = Math.hypot(dx, dy) || 1;
        enemies.damage(e, amount, dx / dist, dy / dist, crit);
      }
    }
    this.blasts.push({ x: m.x, y: m.y, radius: m.blastRadius, life: 0.24, maxLife: 0.24 });
  }

  destroy(): void {
    for (const m of this.mines) m.sprite.destroy();
    this.mines.length = 0;
    this.blasts.length = 0;
    this.gfx.destroy();
  }
}
