import Phaser from 'phaser';
import { COLOR } from '../config/palette';
import { MAX_ENEMY_RADIUS } from '../data/enemies';
import { ARC_LANCE_DEF } from '../data/weapons';
import type { Enemy } from '../entities/Enemy';
import type { Weapon, WeaponContext } from './Weapon';

const BOLT_FADE_TIME = 0.16;

/** Chain lightning weapon. Evolves into Tempest Coil. */
export class ArcLance implements Weapon {
  readonly id = ARC_LANCE_DEF.id;
  readonly maxLevel = ARC_LANCE_DEF.maxLevel;
  level = 1;
  evolved = false;

  private timer = 0.25;
  private fadeTimer = 0;
  private readonly gfx: Phaser.GameObjects.Graphics;
  private readonly hitSet = new Set<Enemy>();
  private readonly scratch: Enemy[] = [];
  private readonly pointsX: number[] = [];
  private readonly pointsY: number[] = [];

  constructor(scene: Phaser.Scene) {
    this.gfx = scene.add.graphics().setDepth(24).setBlendMode(Phaser.BlendModes.ADD);
  }

  setLevel(level: number): void {
    this.level = Math.max(1, Math.min(this.maxLevel, level));
  }

  evolve(): void {
    this.level = this.maxLevel;
    this.evolved = true;
  }

  update(dt: number, ctx: WeaponContext): void {
    if (this.fadeTimer > 0) {
      this.fadeTimer = Math.max(0, this.fadeTimer - dt);
      this.gfx.setAlpha(this.fadeTimer / BOLT_FADE_TIME);
      if (this.fadeTimer <= 0) this.gfx.clear();
    }

    this.timer -= dt;
    if (this.timer > 0) return;

    const { player, enemies, rng } = ctx;
    const stats = ARC_LANCE_DEF.levels[this.level - 1];
    const castRange = stats.range * player.stats.rangeMul;
    const jumpRange = stats.jumpRange * player.stats.rangeMul;

    const first = this.findNearest(player.x, player.y, castRange, enemies);
    if (!first) return;

    this.timer = (this.evolved ? stats.cooldown * 0.55 : stats.cooldown) * player.stats.cooldownMul;
    const baseDmg = this.evolved ? stats.damage * 1.35 : stats.damage;
    const jumps = this.evolved ? 12 : stats.jumps;

    this.hitSet.clear();
    this.pointsX.length = 0;
    this.pointsY.length = 0;
    this.pointsX.push(player.x);
    this.pointsY.push(player.y);

    let current: Enemy | null = first;
    let remaining = jumps;
    while (current && remaining > 0) {
      remaining--;
      const cx = current.x;
      const cy = current.y;
      this.hitSet.add(current);
      this.pointsX.push(cx);
      this.pointsY.push(cy);

      const dx = cx - player.x;
      const dy = cy - player.y;
      const dist = Math.hypot(dx, dy) || 1;
      const { amount, crit } = player.rollDamage(baseDmg);
      enemies.damage(current, amount, dx / dist, dy / dist, crit);

      if (remaining <= 0) break;
      current = this.findNearestJump(cx, cy, jumpRange, enemies);
    }

    this.drawChain(rng);
  }

  private findNearest(x: number, y: number, range: number, enemies: WeaponContext['enemies']): Enemy | null {
    const cand = enemies.hash.query(x, y, range + MAX_ENEMY_RADIUS, this.scratch);
    let bestD2 = range * range;
    let best: Enemy | null = null;
    for (let i = 0; i < cand.length; i++) {
      const e = cand[i];
      if (!e.alive) continue;
      const dx = e.x - x;
      const dy = e.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = e;
      }
    }
    return best;
  }

  private findNearestJump(x: number, y: number, range: number, enemies: WeaponContext['enemies']): Enemy | null {
    const cand = enemies.hash.query(x, y, range + MAX_ENEMY_RADIUS, this.scratch);
    let bestD2 = range * range;
    let best: Enemy | null = null;
    for (let i = 0; i < cand.length; i++) {
      const e = cand[i];
      if (!e.alive || this.hitSet.has(e)) continue;
      const dx = e.x - x;
      const dy = e.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = e;
      }
    }
    return best;
  }

  private drawChain(rng: WeaponContext['rng']): void {
    const g = this.gfx;
    g.clear();
    g.setAlpha(1);
    this.fadeTimer = BOLT_FADE_TIME;

    this.strokeJagged(g, this.evolved ? 10 : 8, this.evolved ? COLOR.gold : COLOR.violet, 0.55, rng, false);
    this.strokeJagged(g, 2.5, COLOR.white, 0.95, rng, true);
  }

  private strokeJagged(
    g: Phaser.GameObjects.Graphics,
    width: number,
    color: number,
    alpha: number,
    rng: WeaponContext['rng'],
    straight: boolean,
  ): void {
    g.lineStyle(width, color, alpha);
    g.beginPath();
    g.moveTo(this.pointsX[0], this.pointsY[0]);
    for (let i = 1; i < this.pointsX.length; i++) {
      const x0 = this.pointsX[i - 1];
      const y0 = this.pointsY[i - 1];
      const x1 = this.pointsX[i];
      const y1 = this.pointsY[i];
      if (!straight) {
        const mx = (x0 + x1) * 0.5 + rng.range(-12, 12);
        const my = (y0 + y1) * 0.5 + rng.range(-12, 12);
        g.lineTo(mx, my);
      }
      g.lineTo(x1, y1);
    }
    g.strokePath();
  }

  destroy(): void {
    this.hitSet.clear();
    this.gfx.destroy();
  }
}
