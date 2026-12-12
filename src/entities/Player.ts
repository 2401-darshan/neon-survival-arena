import Phaser from 'phaser';
import { TEXTURE, WORLD_HEIGHT, WORLD_WIDTH } from '../config/constants';
import type { EventBus } from '../core/EventBus';
import { CHASSIS_MAP } from '../data/chassis';
import type { Intent } from '../input/InputManager';
import type { ChassisId } from '../save/schema';

export interface PlayerStats {
  maxHp: number;
  speed: number;
  armor: number;
  pickupRadius: number;
  damageMul: number;
  cooldownMul: number;
  regen: number;
  critChance: number;
  critMul: number;
  rangeMul: number;
  projSpeedMul: number;
  xpMul: number;
  dashCooldownMul: number;
}

const DASH_SPEED = 740;
const DASH_TIME = 0.16;
const IFRAMES = 0.6;

export class Player extends Phaser.GameObjects.Image {
  readonly radius = 16;
  readonly stats: PlayerStats = {
    maxHp: 100,
    speed: 220,
    armor: 0,
    pickupRadius: 70,
    damageMul: 1,
    cooldownMul: 1,
    regen: 0,
    critChance: 0.05,
    critMul: 1.85,
    rangeMul: 1,
    projSpeedMul: 1,
    xpMul: 1,
    dashCooldownMul: 1,
  };
  hp: number;
  invuln = 0;
  dashCooldown = 0;
  readonly dashCooldownMax = 3;
  dashCharges = 1;
  dashMaxCharges = 1;
  godMode = false;
  vx = 0;
  vy = 0;
  /** Set by weapons each frame when they have a target; the ship turns to face it. */
  aimTarget: number | null = null;

  private dashTime = 0;
  private dashX = 1;
  private dashY = 0;
  private faceAngle = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    chassisId: ChassisId = 'halo-7',
    private readonly bus?: EventBus,
  ) {
    super(scene, x, y, Player.textureForChassis(chassisId));
    scene.add.existing(this);
    this.setDepth(30);
    const ch = CHASSIS_MAP[chassisId];
    this.stats.maxHp = ch.baseHp;
    this.stats.speed = ch.baseSpeed;
    this.stats.armor = ch.baseArmor;
    this.hp = this.stats.maxHp;
  }

  static textureForChassis(id: ChassisId): string {
    if (id === 'vanta') return TEXTURE.PlayerVanta;
    if (id === 'bastion') return TEXTURE.PlayerBastion;
    return TEXTURE.Player;
  }

  effectiveDashCooldown(): number {
    return this.dashCooldownMax * this.stats.dashCooldownMul;
  }

  isDashing(): boolean {
    return this.dashTime > 0;
  }

  tick(dt: number, intent: Intent): void {
    this.invuln = Math.max(0, this.invuln - dt);

    const cdMax = this.effectiveDashCooldown();
    if (this.dashCharges < this.dashMaxCharges) {
      this.dashCooldown -= dt;
      if (this.dashCooldown <= 0) {
        this.dashCharges++;
        this.dashCooldown = this.dashCharges < this.dashMaxCharges ? cdMax : 0;
      }
    } else {
      this.dashCooldown = 0;
    }

    if (this.stats.regen > 0 && this.hp > 0 && this.hp < this.stats.maxHp) {
      this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.regen * dt);
    }

    const mag = Math.hypot(intent.moveX, intent.moveY);

    if (intent.dash && this.dashCharges > 0 && this.dashTime <= 0) {
      if (mag > 0.1) {
        this.dashX = intent.moveX / mag;
        this.dashY = intent.moveY / mag;
      } else {
        this.dashX = Math.cos(this.faceAngle);
        this.dashY = Math.sin(this.faceAngle);
      }
      this.dashTime = DASH_TIME;
      if (this.dashCharges === this.dashMaxCharges) {
        this.dashCooldown = cdMax;
      }
      this.dashCharges--;
      this.invuln = Math.max(this.invuln, DASH_TIME + 0.1);
      this.bus?.emit('player:dashed', { x: this.x, y: this.y });
    }

    if (this.dashTime > 0) {
      this.dashTime -= dt;
      this.vx = this.dashX * DASH_SPEED;
      this.vy = this.dashY * DASH_SPEED;
    } else {
      this.vx = intent.moveX * this.stats.speed;
      this.vy = intent.moveY * this.stats.speed;
    }

    const m = this.radius + 4;
    this.x = Phaser.Math.Clamp(this.x + this.vx * dt, m, WORLD_WIDTH - m);
    this.y = Phaser.Math.Clamp(this.y + this.vy * dt, m, WORLD_HEIGHT - m);

    const desired = this.aimTarget ?? (mag > 0.1 ? Math.atan2(intent.moveY, intent.moveX) : this.faceAngle);
    this.aimTarget = null;
    this.faceAngle = Phaser.Math.Angle.RotateTo(this.faceAngle, desired, 14 * dt);
    this.setRotation(this.faceAngle);

    if (this.dashTime > 0) this.setAlpha(0.6);
    else if (this.invuln > 0) this.setAlpha(Math.floor(this.invuln * 24) % 2 === 0 ? 1 : 0.35);
    else this.setAlpha(1);
  }

  rollDamage(baseDamage: number): { amount: number; crit: boolean } {
    const crit = Math.random() < this.stats.critChance;
    const raw = baseDamage * this.stats.damageMul * (crit ? this.stats.critMul : 1);
    return { amount: Math.round(raw), crit };
  }

  /** Returns true if damage was applied (false while invulnerable). */
  takeDamage(amount: number): boolean {
    if (this.godMode || this.invuln > 0 || this.hp <= 0) return false;
    this.hp -= Math.max(1, amount - this.stats.armor);
    this.invuln = IFRAMES;
    return true;
  }

  heal(amount: number): void {
    if (this.hp <= 0) return;
    this.hp = Math.min(this.stats.maxHp, this.hp + amount);
  }
}
