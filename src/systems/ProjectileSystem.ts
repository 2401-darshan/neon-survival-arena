import Phaser from 'phaser';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../config/constants';
import { Pool } from '../core/Pool';
import { MAX_ENEMY_RADIUS } from '../data/enemies';
import type { Enemy } from '../entities/Enemy';
import { Projectile, type ProjectileInit } from '../entities/Projectile';
import type { EnemySystem } from './EnemySystem';

export class ProjectileSystem {
  readonly list: Projectile[] = [];
  private readonly pool: Pool<Projectile>;
  private readonly scratch: Enemy[] = [];

  constructor(scene: Phaser.Scene) {
    this.pool = new Pool<Projectile>(() => new Projectile(scene), (p) => p.release(), 60);
  }

  fire(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    life: number,
    radius: number,
    pierce = 0,
  ): void {
    this.spawn({ x, y, angle, speed, damage, life, radius, pierce });
  }

  spawn(cfg: ProjectileInit): void {
    const p = this.pool.acquire().init(cfg);
    p.listIndex = this.list.length;
    this.list.push(p);
  }

  update(dt: number, enemies?: EnemySystem): void {
    const list = this.list;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];

      if (p.homingTurnRate > 0 && !p.isEnemy && enemies) {
        const target = this.findNearestEnemy(p.x, p.y, 420, enemies);
        if (target) {
          const desired = Math.atan2(target.y - p.y, target.x - p.x);
          const cur = Math.atan2(p.vy, p.vx);
          const nextAngle = Phaser.Math.Angle.RotateTo(cur, desired, p.homingTurnRate * dt);
          p.vx = Math.cos(nextAngle) * p.speed;
          p.vy = Math.sin(nextAngle) * p.speed;
          p.setRotation(nextAngle);
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0 || p.x < -80 || p.y < -80 || p.x > WORLD_WIDTH + 80 || p.y > WORLD_HEIGHT + 80) {
        this.release(p);
      }
    }
  }

  private findNearestEnemy(x: number, y: number, range: number, enemies: EnemySystem): Enemy | null {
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

  release(p: Projectile): void {
    if (p.listIndex < 0) return;
    const list = this.list;
    const last = list[list.length - 1];
    list[p.listIndex] = last;
    last.listIndex = p.listIndex;
    list.pop();
    p.listIndex = -1;
    this.pool.release(p);
  }
}
