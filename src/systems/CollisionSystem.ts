import type { EventBus } from '../core/EventBus';
import { MAX_ENEMY_RADIUS } from '../data/enemies';
import type { Enemy } from '../entities/Enemy';
import type { Player } from '../entities/Player';
import type { Projectile } from '../entities/Projectile';
import type { EnemySystem } from './EnemySystem';
import type { ProjectileSystem } from './ProjectileSystem';

/** Circle-vs-circle tests using the enemy spatial hash as the broadphase. */
export class CollisionSystem {
  private readonly scratch: Enemy[] = [];

  constructor(
    private readonly enemies: EnemySystem,
    private readonly projectiles: ProjectileSystem,
    private readonly bus: EventBus,
  ) {}

  update(player: Player): void {
    const hash = this.enemies.hash;
    const plist = this.projectiles.list;

    // Iterating backwards keeps swap-removal safe.
    for (let i = plist.length - 1; i >= 0; i--) {
      const p = plist[i];

      if (p.isEnemy) {
        if (player.invuln > 0) continue;
        const dx = player.x - p.x;
        const dy = player.y - p.y;
        const r = player.radius + p.radius;
        if (dx * dx + dy * dy <= r * r) {
          if (player.takeDamage(p.damage)) {
            this.bus.emit('player:damaged', { hp: player.hp, amount: p.damage });
          }
          this.projectiles.release(p);
        }
        continue;
      }

      const cand = hash.query(p.x, p.y, p.radius + MAX_ENEMY_RADIUS, this.scratch);
      for (let k = 0; k < cand.length; k++) {
        const e = cand[k];
        if (!e.alive || p.hitEnemies.has(e)) continue;
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const r = e.radius + p.radius;
        if (dx * dx + dy * dy > r * r) continue;
        const len = Math.hypot(p.vx, p.vy) || 1;
        this.enemies.damage(e, p.damage, p.vx / len, p.vy / len, p.crit);
        if (p.splashRadius > 0) {
          this.applySplash(p, e);
        }
        if (p.pierceLeft > 0) {
          p.pierceLeft--;
          p.hitEnemies.add(e);
        } else {
          this.projectiles.release(p);
          break;
        }
      }
    }

    if (player.invuln > 0) return;
    const cand = hash.query(player.x, player.y, player.radius + MAX_ENEMY_RADIUS, this.scratch);
    for (let k = 0; k < cand.length; k++) {
      const e = cand[k];
      if (!e.alive) continue;
      const dx = e.x - player.x;
      const dy = e.y - player.y;
      const r = player.radius + e.radius;
      if (dx * dx + dy * dy > r * r) continue;
      if (player.takeDamage(e.damage)) {
        this.bus.emit('player:damaged', { hp: player.hp, amount: e.damage });
        break;
      }
    }
  }

  private applySplash(p: Projectile, directTarget: Enemy): void {
    const cand = this.enemies.hash.query(p.x, p.y, p.splashRadius + MAX_ENEMY_RADIUS, this.scratch);
    const splashDmg = Math.round(p.damage * 0.65);
    for (let k = 0; k < cand.length; k++) {
      const e = cand[k];
      if (!e.alive || e === directTarget) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const r = e.radius + p.splashRadius;
      if (dx * dx + dy * dy <= r * r) {
        const d = Math.hypot(dx, dy) || 1;
        this.enemies.damage(e, splashDmg, dx / d, dy / d, p.crit, 0.6);
      }
    }
  }
}
