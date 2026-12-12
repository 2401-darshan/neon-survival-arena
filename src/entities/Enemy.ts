import Phaser from 'phaser';
import { COLOR } from '../config/palette';
import type { EnemyDef } from '../data/enemies';

export class Enemy extends Phaser.GameObjects.Image {
  def!: EnemyDef;
  hp = 0;
  maxHp = 0;
  radius = 16;
  speed = 0;
  damage = 0;
  kbx = 0;
  kby = 0;
  alive = false;
  isElite = false;
  isBoss = false;
  shielded = false;
  /** Index in EnemySystem.list, kept up to date for O(1) removal. */
  listIndex = -1;

  // Compact AI state (no per-enemy allocations)
  aiState = 0; // 0 = normal, 1 = telegraph, 2 = active action / dash
  aiTimer = 0;
  aiAuxTimer = 0;
  aiDirX = 0;
  aiDirY = 0;
  aiTargetX = 0;
  aiTargetY = 0;
  phase = 1;

  private flash = 0;
  private baseTint: number | null = null;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0, '__DEFAULT');
    scene.add.existing(this);
    this.setActive(false).setVisible(false).setDepth(10);
  }

  init(def: EnemyDef, x: number, y: number, hpMul: number, speedMul: number, isElite = false): this {
    this.def = def;
    this.isElite = isElite;
    this.isBoss = Boolean(def.isBoss);
    this.setTexture(def.texture);

    const scale = isElite ? 1.35 : 1;
    this.setScale(scale);
    this.setPosition(x, y).setActive(true).setVisible(true);
    this.setDepth(this.isBoss ? 15 : isElite ? 12 : 10);

    const eliteHpMul = isElite ? 3.2 : 1;
    const eliteSpdMul = isElite ? 1.15 : 1;
    this.maxHp = def.hp * hpMul * eliteHpMul;
    this.hp = this.maxHp;
    this.radius = def.radius * scale;
    this.speed = def.speed * speedMul * eliteSpdMul;
    this.damage = Math.round(def.damage * (isElite ? 1.35 : 1));
    this.kbx = this.kby = 0;
    this.flash = 0;
    this.shielded = false;
    this.aiState = 0;
    this.aiTimer = 0;
    this.aiAuxTimer = 0;
    this.aiDirX = 0;
    this.aiDirY = 0;
    this.aiTargetX = 0;
    this.aiTargetY = 0;
    this.phase = 1;
    this.alive = true;

    this.baseTint = isElite ? COLOR.gold : null;
    if (this.baseTint !== null) this.setTint(this.baseTint);
    else this.clearTint();
    return this;
  }

  /** Applies damage and knockback. Returns true if this hit killed the enemy. */
  hit(amount: number, dirX: number, dirY: number, kbMul = 1): boolean {
    const shieldMul = this.shielded ? 0.55 : 1;
    // Colossus armored state unless core is exposed (aiState === 2)
    const armorMul = this.def.bossId === 'colossus' && this.aiState !== 2 ? 0.45 : 1;
    this.hp -= amount * shieldMul * armorMul;

    const resist = this.def.kbResist ?? 0;
    const kb = 180 * kbMul * (1 - resist);
    this.kbx += dirX * kb;
    this.kby += dirY * kb;
    this.flash = 0.06;
    this.setTintFill(0xffffff);
    return this.hp <= 0;
  }

  tick(dt: number): void {
    if (this.flash > 0) {
      this.flash -= dt;
      if (this.flash <= 0) {
        if (this.baseTint !== null) this.setTint(this.baseTint);
        else this.clearTint();
      }
    }
  }

  release(): void {
    this.alive = false;
    this.isElite = false;
    this.isBoss = false;
    this.shielded = false;
    this.setActive(false).setVisible(false);
  }
}
