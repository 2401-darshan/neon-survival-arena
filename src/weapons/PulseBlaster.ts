import { PULSE_BLASTER_DEF } from '../data/weapons';
import type { Weapon, WeaponContext } from './Weapon';

const SPREAD_STEP = 0.1;

/** Starting weapon: fires bolts at the nearest enemy in range. Evolves into Storm Cannon. */
export class PulseBlaster implements Weapon {
  readonly id = PULSE_BLASTER_DEF.id;
  readonly maxLevel = PULSE_BLASTER_DEF.maxLevel;
  level = 1;
  evolved = false;
  private timer = 0;

  setLevel(level: number): void {
    this.level = Math.max(1, Math.min(this.maxLevel, level));
  }

  evolve(): void {
    this.level = this.maxLevel;
    this.evolved = true;
  }

  update(dt: number, ctx: WeaponContext): void {
    this.timer -= dt;
    const { player, enemies, projectiles } = ctx;
    const stats = PULSE_BLASTER_DEF.levels[this.level - 1];
    const range = stats.range * player.stats.rangeMul;

    let best = range * range;
    let tx = 0;
    let ty = 0;
    let found = false;
    const list = enemies.list;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      const dx = e.x - player.x;
      const dy = e.y - player.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < best) {
        best = d2;
        tx = dx;
        ty = dy;
        found = true;
      }
    }
    if (!found) return;

    const baseAngle = Math.atan2(ty, tx);
    player.aimTarget = baseAngle;
    if (this.timer > 0) return;

    const cd = (this.evolved ? stats.cooldown * 0.52 : stats.cooldown) * player.stats.cooldownMul;
    this.timer = cd;

    const shots = this.evolved ? 5 : stats.shots;
    const pierce = this.evolved ? 4 : stats.pierce;
    const speed = stats.speed * player.stats.projSpeedMul * (this.evolved ? 1.25 : 1);
    const { amount, crit } = player.rollDamage(this.evolved ? stats.damage * 1.3 : stats.damage);

    const half = (shots - 1) / 2;
    for (let i = 0; i < shots; i++) {
      const angle = baseAngle + (i - half) * SPREAD_STEP;
      projectiles.spawn({
        x: player.x + Math.cos(angle) * stats.muzzleOffset,
        y: player.y + Math.sin(angle) * stats.muzzleOffset,
        angle,
        speed,
        damage: amount,
        life: stats.lifetime * player.stats.rangeMul,
        radius: stats.radius,
        pierce,
        crit,
      });
    }
    ctx.onShot?.();
  }
}
