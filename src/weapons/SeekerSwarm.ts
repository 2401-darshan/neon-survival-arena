import { TEXTURE } from '../config/constants';
import { SEEKER_SWARM_DEF } from '../data/weapons';
import type { Weapon, WeaponContext } from './Weapon';

/** Launches homing micro-missiles with splash damage. Evolves into Swarm Hydra. */
export class SeekerSwarm implements Weapon {
  readonly id = SEEKER_SWARM_DEF.id;
  readonly maxLevel = SEEKER_SWARM_DEF.maxLevel;
  level = 1;
  evolved = false;
  private timer = 0.35;

  setLevel(level: number): void {
    this.level = Math.max(1, Math.min(this.maxLevel, level));
  }

  evolve(): void {
    this.level = this.maxLevel;
    this.evolved = true;
  }

  update(dt: number, ctx: WeaponContext): void {
    this.timer -= dt;
    if (this.timer > 0) return;

    const { player, enemies, projectiles, rng } = ctx;
    if (enemies.list.length === 0) return;

    const stats = SEEKER_SWARM_DEF.levels[this.level - 1];
    this.timer = (this.evolved ? stats.cooldown * 0.55 : stats.cooldown) * player.stats.cooldownMul;
    const count = this.evolved ? 8 : stats.count;
    const speed = stats.speed * player.stats.projSpeedMul * (this.evolved ? 1.2 : 1);
    const splash = stats.splashRadius * player.stats.rangeMul * (this.evolved ? 1.3 : 1);
    const { amount, crit } = player.rollDamage(this.evolved ? stats.damage * 1.35 : stats.damage);

    const startOffset = rng.range(0, Math.PI * 2);
    for (let i = 0; i < count; i++) {
      const angle = startOffset + (i / count) * Math.PI * 2;
      projectiles.spawn({
        x: player.x + Math.cos(angle) * 18,
        y: player.y + Math.sin(angle) * 18,
        angle,
        speed,
        damage: amount,
        life: stats.lifetime * player.stats.rangeMul,
        radius: 8,
        texture: TEXTURE.Missile,
        homingTurnRate: this.evolved ? stats.turnRate * 1.35 : stats.turnRate,
        splashRadius: splash,
        crit,
      });
    }
  }
}
