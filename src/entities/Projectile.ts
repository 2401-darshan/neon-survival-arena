import Phaser from 'phaser';
import { TEXTURE } from '../config/constants';
import type { Enemy } from './Enemy';

export interface ProjectileInit {
  x: number;
  y: number;
  angle: number;
  speed: number;
  damage: number;
  life: number;
  radius: number;
  pierce?: number;
  isEnemy?: boolean;
  texture?: string;
  homingTurnRate?: number;
  splashRadius?: number;
  crit?: boolean;
}

export class Projectile extends Phaser.GameObjects.Image {
  vx = 0;
  vy = 0;
  speed = 0;
  damage = 0;
  life = 0;
  radius = 7;
  pierceLeft = 0;
  isEnemy = false;
  homingTurnRate = 0;
  splashRadius = 0;
  crit = false;
  listIndex = -1;
  readonly hitEnemies = new Set<Enemy>();

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0, TEXTURE.Bolt);
    scene.add.existing(this);
    this.setActive(false).setVisible(false).setDepth(20).setBlendMode(Phaser.BlendModes.ADD);
  }

  init(cfg: ProjectileInit): this {
    this.setTexture(cfg.texture ?? (cfg.isEnemy ? TEXTURE.EnemyBolt : TEXTURE.Bolt));
    this.setPosition(cfg.x, cfg.y).setRotation(cfg.angle).setActive(true).setVisible(true);
    this.speed = cfg.speed;
    this.vx = Math.cos(cfg.angle) * cfg.speed;
    this.vy = Math.sin(cfg.angle) * cfg.speed;
    this.damage = cfg.damage;
    this.life = cfg.life;
    this.radius = cfg.radius;
    this.pierceLeft = cfg.pierce ?? 0;
    this.isEnemy = cfg.isEnemy ?? false;
    this.homingTurnRate = cfg.homingTurnRate ?? 0;
    this.splashRadius = cfg.splashRadius ?? 0;
    this.crit = cfg.crit ?? false;
    this.hitEnemies.clear();
    return this;
  }

  release(): void {
    this.hitEnemies.clear();
    this.setActive(false).setVisible(false);
  }
}
