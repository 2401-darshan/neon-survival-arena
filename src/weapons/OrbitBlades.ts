import Phaser from 'phaser';
import { TEXTURE } from '../config/constants';
import { COLOR } from '../config/palette';
import { MAX_ENEMY_RADIUS } from '../data/enemies';
import { ORBIT_BLADES_DEF } from '../data/weapons';
import type { Enemy } from '../entities/Enemy';
import type { Weapon, WeaponContext } from './Weapon';

/** Energy blades orbiting the player. Evolves into Vortex Saw. */
export class OrbitBlades implements Weapon {
  readonly id = ORBIT_BLADES_DEF.id;
  readonly maxLevel = ORBIT_BLADES_DEF.maxLevel;
  level = 1;
  evolved = false;

  private readonly blades: Phaser.GameObjects.Image[] = [];
  private readonly hitUntil = new Map<Enemy, number>();
  private readonly scratch: Enemy[] = [];
  private angle = 0;
  private elapsed = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.syncBladeSprites(ORBIT_BLADES_DEF.levels[0].count);
  }

  setLevel(level: number): void {
    this.level = Math.max(1, Math.min(this.maxLevel, level));
    this.syncBladeSprites(this.effectiveCount());
  }

  evolve(): void {
    this.level = this.maxLevel;
    this.evolved = true;
    this.syncBladeSprites(this.effectiveCount());
    for (const b of this.blades) b.setTint(COLOR.gold).setScale(1.25);
  }

  private effectiveCount(): number {
    return this.evolved ? 8 : ORBIT_BLADES_DEF.levels[this.level - 1].count;
  }

  private syncBladeSprites(count: number): void {
    while (this.blades.length < count) {
      const sprite = this.scene.add
        .image(0, 0, TEXTURE.OrbitBlade)
        .setDepth(22)
        .setBlendMode(Phaser.BlendModes.ADD);
      if (this.evolved) sprite.setTint(COLOR.gold).setScale(1.25);
      this.blades.push(sprite);
    }
    for (let i = 0; i < this.blades.length; i++) {
      this.blades[i].setVisible(i < count);
    }
  }

  update(dt: number, ctx: WeaponContext): void {
    this.elapsed += dt;
    const { player, enemies } = ctx;
    const stats = ORBIT_BLADES_DEF.levels[this.level - 1];
    const count = this.effectiveCount();
    const speedScale = Math.min(2.4, 1 / player.stats.cooldownMul) * (this.evolved ? 1.45 : 1);
    const orbitRadius = stats.radius * (0.7 + 0.3 * player.stats.rangeMul) * (this.evolved ? 1.18 : 1);
    this.angle += stats.angularSpeed * speedScale * dt;

    if (this.hitUntil.size > 64) {
      for (const [enemy, until] of this.hitUntil) {
        if (!enemy.alive || until <= this.elapsed) this.hitUntil.delete(enemy);
      }
    }

    const step = (Math.PI * 2) / count;
    const baseDmg = this.evolved ? stats.damage * 1.4 : stats.damage;
    const bladeRadius = this.evolved ? stats.bladeRadius + 4 : stats.bladeRadius;
    const hitCd = this.evolved ? stats.hitCooldown * 0.65 : stats.hitCooldown;
    const hash = enemies.hash;

    for (let i = 0; i < count; i++) {
      const theta = this.angle + i * step;
      const bx = player.x + Math.cos(theta) * orbitRadius;
      const by = player.y + Math.sin(theta) * orbitRadius;

      const sprite = this.blades[i];
      sprite.setPosition(bx, by);
      sprite.setRotation(theta + Math.PI / 2);

      const cand = hash.query(bx, by, bladeRadius + MAX_ENEMY_RADIUS, this.scratch);
      for (let k = 0; k < cand.length; k++) {
        const e = cand[k];
        if (!e.alive) continue;
        const until = this.hitUntil.get(e);
        if (until !== undefined && until > this.elapsed) continue;

        const dx = e.x - bx;
        const dy = e.y - by;
        const r = e.radius + bladeRadius;
        if (dx * dx + dy * dy > r * r) continue;

        const dist = Math.hypot(dx, dy) || 1;
        this.hitUntil.set(e, this.elapsed + hitCd);
        const { amount, crit } = player.rollDamage(baseDmg);
        enemies.damage(e, amount, dx / dist, dy / dist, crit);
      }
    }
  }

  destroy(): void {
    for (const blade of this.blades) blade.destroy();
    this.blades.length = 0;
    this.hitUntil.clear();
  }
}
