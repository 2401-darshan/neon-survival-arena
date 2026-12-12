import Phaser from 'phaser';
import { TEXTURE, WORLD_HEIGHT, WORLD_WIDTH } from '../config/constants';
import { COLOR } from '../config/palette';
import type { EventBus } from '../core/EventBus';
import { Pool } from '../core/Pool';
import type { Rng } from '../core/Rng';
import { SpatialHash } from '../core/SpatialHash';
import { ENEMIES, MAX_ENEMY_RADIUS, type EnemyDef } from '../data/enemies';
import { Enemy } from '../entities/Enemy';
import type { Player } from '../entities/Player';
import type { ProjectileSystem } from './ProjectileSystem';

const MAX_NEIGHBORS = 5;

interface ActiveLaser {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  timer: number;
  armTime: number;
  fired: boolean;
  damage: number;
}

interface ActiveShockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  speed: number;
  damage: number;
  hitPlayer: boolean;
}

/** Owns every active enemy, boss AI, telegraphs, pool, and spatial hash. */
export class EnemySystem {
  readonly list: Enemy[] = [];
  readonly hash = new SpatialHash<Enemy>(WORLD_WIDTH, WORLD_HEIGHT, 96);
  maxActive = 140;

  private readonly pool: Pool<Enemy>;
  private readonly scratch: Enemy[] = [];
  private readonly telegraphGfx: Phaser.GameObjects.Graphics;
  private readonly lasers: ActiveLaser[] = [];
  private readonly shockwaves: ActiveShockwave[] = [];
  private projectiles?: ProjectileSystem;
  private rng?: Rng;
  private endlessCycle = 0;

  constructor(scene: Phaser.Scene, private readonly bus: EventBus) {
    this.pool = new Pool<Enemy>(
      () => new Enemy(scene),
      (e) => e.release(),
      40,
    );
    this.telegraphGfx = scene.add.graphics().setDepth(9).setBlendMode(Phaser.BlendModes.ADD);
  }

  setHelpers(projectiles: ProjectileSystem, rng: Rng): void {
    this.projectiles = projectiles;
    this.rng = rng;
  }

  setEndlessCycle(cycle: number): void {
    this.endlessCycle = cycle;
  }

  spawn(def: EnemyDef, x: number, y: number, hpMul = 1, speedMul = 1, isElite = false): Enemy | null {
    if (!def.isBoss && this.list.length >= this.maxActive) return null;
    const e = this.pool.acquire().init(def, x, y, hpMul, speedMul, isElite);
    e.listIndex = this.list.length;
    this.list.push(e);
    return e;
  }

  /** Damages an enemy; handles death, splitters, events, and pooling. Returns true on kill. */
  damage(e: Enemy, amount: number, dirX: number, dirY: number, crit = false, kbMul = 1): boolean {
    if (!e.alive) return false;
    const killed = e.hit(amount, dirX, dirY, kbMul);
    this.bus.emit('enemy:hit', { x: e.x, y: e.y, damage: Math.round(amount), crit, color: e.def.color });
    if (!killed) return false;

    const ex = e.x;
    const ey = e.y;
    const color = e.def.color;
    const score = e.def.score * (e.isElite ? 3 : 1);
    const isElite = e.isElite;
    const isBoss = e.isBoss;
    const bossId = e.def.bossId;
    const bossName = e.def.name;
    const behavior = e.def.behavior;

    this.remove(e);
    this.bus.emit('enemy:killed', { x: ex, y: ey, score, color, isElite, id: e.def.id });

    if (behavior === 'split') {
      for (let i = 0; i < 2; i++) {
        const off = i === 0 ? -18 : 18;
        this.spawn(ENEMIES.swarmer, ex + off, ey + (i === 0 ? -10 : 10), 1.1, 1.05, false);
      }
    }

    if (isBoss && bossId) {
      this.bus.emit('boss:killed', {
        id: bossId,
        name: bossName,
        x: ex,
        y: ey,
        endless: bossId === 'overmind' || this.endlessCycle > 0,
      });
    }

    return true;
  }

  update(dt: number, player: Player): void {
    const list = this.list;
    const kbDecay = Math.min(1, dt * 9);
    const g = this.telegraphGfx;
    g.clear();

    // Reset shields before Shielders re-apply aura
    for (let i = 0; i < list.length; i++) list[i].shielded = false;

    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i];
      if (!e.alive) continue;
      this.updateEnemy(e, dt, kbDecay, player, g);
    }

    this.updateLasers(dt, player, g);
    this.updateShockwaves(dt, player, g);

    this.hash.clear();
    for (let i = 0; i < list.length; i++) this.hash.insert(list[i]);
  }

  private updateEnemy(
    e: Enemy,
    dt: number,
    kbDecay: number,
    player: Player,
    g: Phaser.GameObjects.Graphics,
  ): void {
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;

    let vx = nx * e.speed;
    let vy = ny * e.speed;

    switch (e.def.behavior) {
      case 'dash': {
        if (e.aiState === 0) {
          e.aiTimer -= dt;
          if (dist < 300 && e.aiTimer <= 0) {
            e.aiState = 1;
            e.aiTimer = 0.55;
            e.aiDirX = nx;
            e.aiDirY = ny;
          }
        } else if (e.aiState === 1) {
          vx = vy = 0;
          e.aiTimer -= dt;
          g.lineStyle(2, COLOR.danger, 0.45);
          g.lineBetween(e.x, e.y, e.x + e.aiDirX * 260, e.y + e.aiDirY * 260);
          if (e.aiTimer <= 0) {
            e.aiState = 2;
            e.aiTimer = 0.36;
          }
        } else {
          vx = e.aiDirX * e.speed * 3.7;
          vy = e.aiDirY * e.speed * 3.7;
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiState = 0;
            e.aiTimer = 2.0;
          }
        }
        break;
      }

      case 'ranged': {
        const preferred = 310;
        if (dist < preferred - 45) {
          vx = -nx * e.speed * 0.85;
          vy = -ny * e.speed * 0.85;
        } else if (dist <= preferred + 55) {
          // Strafe gently
          vx = -ny * e.speed * 0.5;
          vy = nx * e.speed * 0.5;
        }
        e.aiTimer -= dt;
        if (e.aiState === 0 && e.aiTimer <= 0 && dist < 520) {
          e.aiState = 1;
          e.aiTimer = 0.42;
          e.aiDirX = nx;
          e.aiDirY = ny;
        } else if (e.aiState === 1) {
          g.lineStyle(2, COLOR.orange, 0.5);
          g.strokeCircle(e.x, e.y, e.radius + 7);
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiState = 0;
            e.aiTimer = 2.2;
            this.projectiles?.spawn({
              x: e.x + e.aiDirX * (e.radius + 6),
              y: e.y + e.aiDirY * (e.radius + 6),
              angle: Math.atan2(e.aiDirY, e.aiDirX),
              speed: 280,
              damage: e.damage,
              life: 2.8,
              radius: 7,
              isEnemy: true,
              texture: TEXTURE.EnemyBolt,
            });
          }
        }
        break;
      }

      case 'bomb': {
        if (e.aiState === 0 && dist < 105) {
          e.aiState = 1;
          e.aiTimer = 0.85;
        } else if (e.aiState === 1) {
          vx *= 0.45;
          vy *= 0.45;
          e.aiTimer -= dt;
          const blastR = 115;
          const p = 1 - Math.max(0, e.aiTimer) / 0.85;
          g.fillStyle(COLOR.danger, 0.14 + p * 0.16);
          g.fillCircle(e.x, e.y, blastR);
          g.lineStyle(2.5, COLOR.danger, 0.85);
          g.strokeCircle(e.x, e.y, blastR * p);
          if (e.aiTimer <= 0) {
            if (dist <= blastR + player.radius && player.takeDamage(e.damage)) {
              this.bus.emit('player:damaged', { hp: player.hp, amount: e.damage });
            }
            const bx = e.x;
            const by = e.y;
            this.remove(e);
            this.bus.emit('enemy:killed', { x: bx, y: by, score: 0, color: COLOR.danger });
            return;
          }
        }
        break;
      }

      case 'shield': {
        const auraR = 145;
        g.lineStyle(2, COLOR.player, 0.3);
        g.strokeCircle(e.x, e.y, auraR);
        const near = this.hash.query(e.x, e.y, auraR + MAX_ENEMY_RADIUS, this.scratch);
        for (let k = 0; k < near.length; k++) {
          const ally = near[k];
          if (ally === e || !ally.alive || ally.isBoss) continue;
          const adx = ally.x - e.x;
          const ady = ally.y - e.y;
          if (adx * adx + ady * ady <= auraR * auraR) ally.shielded = true;
        }
        break;
      }

      case 'boss': {
        const vel = this.updateBoss(e, dt, dist, nx, ny, player, g);
        vx = vel.vx;
        vy = vel.vy;
        break;
      }
    }

    if (e.isElite) {
      g.lineStyle(2, COLOR.gold, 0.45);
      g.strokeCircle(e.x, e.y, e.radius + 5);
    } else if (e.shielded) {
      g.lineStyle(2, COLOR.player, 0.45);
      g.strokeCircle(e.x, e.y, e.radius + 4);
    }

    // Soft separation from neighbours
    if (!e.isBoss) {
      const near = this.hash.query(e.x, e.y, e.radius * 2, this.scratch);
      let sx = 0;
      let sy = 0;
      let checked = 0;
      for (let k = 0; k < near.length && checked < MAX_NEIGHBORS; k++) {
        const o = near[k];
        if (o === e || !o.alive) continue;
        const ox = e.x - o.x;
        const oy = e.y - o.y;
        const min = e.radius + o.radius;
        const d2 = ox * ox + oy * oy;
        if (d2 >= min * min) continue;
        const d = Math.sqrt(d2) || 1;
        const push = (min - d) / min;
        sx += (ox / d) * push;
        sy += (oy / d) * push;
        checked++;
      }
      vx += sx * e.speed * 1.4;
      vy += sy * e.speed * 1.4;
    }

    vx += e.kbx;
    vy += e.kby;
    e.kbx -= e.kbx * kbDecay;
    e.kby -= e.kby * kbDecay;
    e.x = Phaser.Math.Clamp(e.x + vx * dt, e.radius, WORLD_WIDTH - e.radius);
    e.y = Phaser.Math.Clamp(e.y + vy * dt, e.radius, WORLD_HEIGHT - e.radius);

    if (e.def.bossId === 'warden' || e.def.bossId === 'overmind') {
      e.rotation += 1.4 * dt;
    } else {
      e.rotation = Math.atan2(dy, dx);
    }
    e.tick(dt);
  }

  private updateBoss(
    e: Enemy,
    dt: number,
    dist: number,
    nx: number,
    ny: number,
    player: Player,
    g: Phaser.GameObjects.Graphics,
  ): { vx: number; vy: number } {
    const hpRatio = e.hp / e.maxHp;
    e.phase = hpRatio < 0.34 ? 3 : hpRatio < 0.68 ? 2 : 1;
    e.aiTimer -= dt;
    e.aiAuxTimer -= dt;

    let vx = nx * e.speed;
    let vy = ny * e.speed;

    switch (e.def.bossId) {
      case 'warden': {
        if (dist < 260) {
          vx = -ny * e.speed * 0.7;
          vy = nx * e.speed * 0.7;
        }
        // Phase 1+: aimed 3-shot burst; Phase 2+: spiral pattern; Phase 3: summons Drifters
        if (e.aiTimer <= 0) {
          e.aiTimer = e.phase === 1 ? 1.5 : 1.25;
          const base = Math.atan2(ny, nx);
          for (let s = -1; s <= 1; s++) {
            this.fireBossBolt(e.x, e.y, base + s * 0.2, 310, e.damage);
          }
          if (e.phase >= 2) {
            for (let k = 0; k < 6; k++) {
              this.fireBossBolt(e.x, e.y, e.rotation + (k / 6) * Math.PI * 2, 230, e.damage * 0.85);
            }
          }
        }
        if (e.phase >= 3 && e.aiAuxTimer <= 0) {
          e.aiAuxTimer = 5.5;
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI * 2;
            this.spawn(ENEMIES.drifter, e.x + Math.cos(a) * 65, e.y + Math.sin(a) * 65, 1.3, 1.1);
          }
        }
        break;
      }

      case 'weaver': {
        if (e.aiState === 2) {
          // Dash between anchor points
          vx = e.aiDirX * e.speed * 3.1;
          vy = e.aiDirY * e.speed * 3.1;
          e.aiAuxTimer -= dt;
          if (e.aiAuxTimer <= 0) e.aiState = 0;
        }
        if (e.aiTimer <= 0) {
          e.aiTimer = e.phase === 1 ? 2.4 : 1.9;
          const lines = e.phase + 1;
          for (let i = 0; i < lines; i++) {
            const angle = Math.atan2(ny, nx) + (i - (lines - 1) / 2) * 0.45;
            this.lasers.push({
              x1: e.x,
              y1: e.y,
              x2: e.x + Math.cos(angle) * 760,
              y2: e.y + Math.sin(angle) * 760,
              timer: 1.15,
              armTime: 0.9,
              fired: false,
              damage: e.damage,
            });
          }
          // Dash perpendicular/toward after laying webs
          const dashAngle = Math.atan2(ny, nx) + (this.rng?.pick([-0.7, 0.7]) ?? 0.7);
          e.aiDirX = Math.cos(dashAngle);
          e.aiDirY = Math.sin(dashAngle);
          e.aiState = 2;
          e.aiAuxTimer = 0.42;
        }
        break;
      }

      case 'colossus': {
        // Periodically exposes core (aiState === 2)
        if (e.aiAuxTimer <= 0) {
          if (e.aiState === 2) {
            e.aiState = 0;
            e.aiAuxTimer = 4.2;
          } else {
            e.aiState = 2;
            e.aiAuxTimer = 3.2;
          }
        }
        if (e.aiState === 2) {
          g.lineStyle(4, COLOR.shard, 0.85);
          g.strokeCircle(e.x, e.y, e.radius + 10);
        } else {
          g.lineStyle(3, COLOR.orange, 0.45);
          g.strokeCircle(e.x, e.y, e.radius + 8);
        }

        if (e.aiTimer <= 0) {
          e.aiTimer = e.phase === 1 ? 3.2 : 2.5;
          this.shockwaves.push({
            x: e.x,
            y: e.y,
            radius: e.radius,
            maxRadius: 340,
            speed: 230,
            damage: e.damage,
            hitPlayer: false,
          });
          if (e.phase >= 2) {
            const spawns = e.phase === 3 ? 2 : 1;
            for (let i = 0; i < spawns; i++) {
              this.spawn(ENEMIES.bomber, e.x + (i === 0 ? -50 : 50), e.y + 40, 1.4, 1.1);
            }
          }
        }
        break;
      }

      case 'overmind': {
        if (dist < 280) {
          vx = -ny * e.speed * 0.6;
          vy = nx * e.speed * 0.6;
        }
        if (e.aiTimer <= 0) {
          e.aiTimer = e.phase === 1 ? 1.5 : 1.15;
          const base = Math.atan2(ny, nx);
          for (let s = -2; s <= 2; s++) {
            this.fireBossBolt(e.x, e.y, base + s * 0.16, 330, e.damage);
          }
          if (e.phase >= 2) {
            this.lasers.push({
              x1: player.x - 420,
              y1: player.y,
              x2: player.x + 420,
              y2: player.y,
              timer: 1.1,
              armTime: 0.85,
              fired: false,
              damage: e.damage,
            });
            this.lasers.push({
              x1: player.x,
              y1: player.y - 420,
              x2: player.x,
              y2: player.y + 420,
              timer: 1.1,
              armTime: 0.85,
              fired: false,
              damage: e.damage,
            });
          }
        }
        if (e.phase >= 3 && e.aiAuxTimer <= 0) {
          e.aiAuxTimer = 5.0;
          this.shockwaves.push({
            x: e.x,
            y: e.y,
            radius: e.radius,
            maxRadius: 380,
            speed: 260,
            damage: e.damage,
            hitPlayer: false,
          });
          this.spawn(ENEMIES.dasher, e.x + 65, e.y, 1.4, 1.15);
          this.spawn(ENEMIES.spitter, e.x - 65, e.y, 1.4, 1.15);
        }
        break;
      }
    }

    return { vx, vy };
  }

  private fireBossBolt(x: number, y: number, angle: number, speed: number, damage: number): void {
    this.projectiles?.spawn({
      x,
      y,
      angle,
      speed,
      damage: Math.round(damage),
      life: 3.4,
      radius: 8,
      isEnemy: true,
      texture: TEXTURE.EnemyBolt,
    });
  }

  private updateLasers(dt: number, player: Player, g: Phaser.GameObjects.Graphics): void {
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const l = this.lasers[i];
      l.timer -= dt;
      if (l.timer <= 0) {
        this.lasers.splice(i, 1);
        continue;
      }
      const armed = l.timer <= l.timer - l.armTime || l.timer <= 0.25;
      if (!armed) {
        g.lineStyle(2, COLOR.danger, 0.35);
        g.lineBetween(l.x1, l.y1, l.x2, l.y2);
      } else {
        g.lineStyle(12, COLOR.danger, 0.55);
        g.lineBetween(l.x1, l.y1, l.x2, l.y2);
        g.lineStyle(4, COLOR.white, 0.95);
        g.lineBetween(l.x1, l.y1, l.x2, l.y2);
        if (!l.fired) {
          l.fired = true;
          if (this.pointToSegDist(player.x, player.y, l.x1, l.y1, l.x2, l.y2) <= player.radius + 8) {
            if (player.takeDamage(l.damage)) {
              this.bus.emit('player:damaged', { hp: player.hp, amount: l.damage });
            }
          }
        }
      }
    }
  }

  private updateShockwaves(dt: number, player: Player, g: Phaser.GameObjects.Graphics): void {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.radius += s.speed * dt;
      if (s.radius >= s.maxRadius) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const alpha = 1 - s.radius / s.maxRadius;
      g.lineStyle(6, COLOR.orange, alpha * 0.85);
      g.strokeCircle(s.x, s.y, s.radius);

      if (!s.hitPlayer) {
        const d = Math.hypot(player.x - s.x, player.y - s.y);
        if (Math.abs(d - s.radius) <= player.radius + 10) {
          s.hitPlayer = true;
          if (player.takeDamage(s.damage)) {
            this.bus.emit('player:damaged', { hp: player.hp, amount: s.damage });
          }
        }
      }
    }
  }

  private pointToSegDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  clear(): void {
    this.lasers.length = 0;
    this.shockwaves.length = 0;
    this.telegraphGfx.clear();
    for (let i = this.list.length - 1; i >= 0; i--) this.remove(this.list[i]);
  }

  private remove(e: Enemy): void {
    const list = this.list;
    const last = list[list.length - 1];
    list[e.listIndex] = last;
    last.listIndex = e.listIndex;
    list.pop();
    e.listIndex = -1;
    this.pool.release(e);
  }
}
