import Phaser from 'phaser';
import { COLOR } from '../config/palette';
import { MAX_ENEMY_RADIUS } from '../data/enemies';
import { BEAM_PRISM_DEF } from '../data/weapons';
import type { Enemy } from '../entities/Enemy';
import type { Weapon, WeaponContext } from './Weapon';

/** Sweeping continuous laser beams. Evolves into Prism Singularity. */
export class BeamPrism implements Weapon {
  readonly id = BEAM_PRISM_DEF.id;
  readonly maxLevel = BEAM_PRISM_DEF.maxLevel;
  level = 1;
  evolved = false;

  private angle = 0;
  private tickTimer = 0;
  private readonly gfx: Phaser.GameObjects.Graphics;
  private readonly scratch: Enemy[] = [];

  constructor(scene: Phaser.Scene) {
    this.gfx = scene.add.graphics().setDepth(21).setBlendMode(Phaser.BlendModes.ADD);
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
    const stats = BEAM_PRISM_DEF.levels[this.level - 1];
    const beams = this.evolved ? 3 : stats.beams;
    const len = stats.length * player.stats.rangeMul * (this.evolved ? 1.25 : 1);
    const width = this.evolved ? stats.width + 6 : stats.width;
    const sweep = stats.sweepSpeed * (this.evolved ? 1.35 : 1);

    this.angle += sweep * dt;
    this.tickTimer -= dt;
    const shouldTick = this.tickTimer <= 0;
    if (shouldTick) {
      this.tickTimer = (this.evolved ? stats.tickInterval * 0.65 : stats.tickInterval) * player.stats.cooldownMul;
    }

    const g = this.gfx;
    g.clear();
    const beamColor = this.evolved ? COLOR.gold : COLOR.player;
    const step = (Math.PI * 2) / beams;

    for (let b = 0; b < beams; b++) {
      const a = this.angle + b * step;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const ex = player.x + dx * len;
      const ey = player.y + dy * len;

      g.lineStyle(width, beamColor, 0.32);
      g.lineBetween(player.x, player.y, ex, ey);
      g.lineStyle(Math.max(3, width * 0.35), COLOR.white, 0.9);
      g.lineBetween(player.x, player.y, ex, ey);

      if (shouldTick) {
        const midX = player.x + dx * (len * 0.5);
        const midY = player.y + dy * (len * 0.5);
        const cand = enemies.hash.query(midX, midY, len * 0.5 + MAX_ENEMY_RADIUS, this.scratch);
        const halfW = width * 0.5;
        const { amount, crit } = player.rollDamage(this.evolved ? stats.damagePerTick * 1.4 : stats.damagePerTick);

        for (let k = 0; k < cand.length; k++) {
          const e = cand[k];
          if (!e.alive) continue;
          const rx = e.x - player.x;
          const ry = e.y - player.y;
          const proj = rx * dx + ry * dy;
          if (proj < 0 || proj > len) continue;
          const perp = Math.abs(rx * -dy + ry * dx);
          if (perp <= halfW + e.radius) {
            enemies.damage(e, amount, dx, dy, crit, 0.35);
          }
        }
      }
    }
  }

  destroy(): void {
    this.gfx.destroy();
  }
}
