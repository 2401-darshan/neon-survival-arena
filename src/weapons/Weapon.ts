import type Phaser from 'phaser';
import type { Rng } from '../core/Rng';
import type { WeaponId } from '../data/weapons';
import type { Player } from '../entities/Player';
import type { EnemySystem } from '../systems/EnemySystem';
import type { ProjectileSystem } from '../systems/ProjectileSystem';

export interface WeaponContext {
  scene: Phaser.Scene;
  player: Player;
  enemies: EnemySystem;
  projectiles: ProjectileSystem;
  rng: Rng;
  onShot?: () => void;
}

export interface Weapon {
  readonly id: WeaponId;
  level: number;
  readonly maxLevel: number;
  evolved: boolean;
  setLevel(level: number): void;
  evolve(): void;
  update(dt: number, ctx: WeaponContext): void;
  destroy?(): void;
}
