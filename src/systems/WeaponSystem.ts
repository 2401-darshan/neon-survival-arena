import type Phaser from 'phaser';
import type { WeaponId } from '../data/weapons';
import { ArcLance } from '../weapons/ArcLance';
import { BeamPrism } from '../weapons/BeamPrism';
import { NovaRing } from '../weapons/NovaRing';
import { OrbitBlades } from '../weapons/OrbitBlades';
import { PulseBlaster } from '../weapons/PulseBlaster';
import { SeekerSwarm } from '../weapons/SeekerSwarm';
import { ShardMines } from '../weapons/ShardMines';
import type { Weapon, WeaponContext } from '../weapons/Weapon';

/** Owns the player's equipped weapons, updates them, and handles upgrades/evolutions. */
export class WeaponSystem {
  readonly list: Weapon[] = [];
  private readonly byId = new Map<WeaponId, Weapon>();

  constructor(private readonly scene: Phaser.Scene) {}

  addOrUpgrade(id: WeaponId, targetLevel: number): void {
    const existing = this.byId.get(id);
    if (existing) {
      existing.setLevel(targetLevel);
      return;
    }
    const weapon = this.createWeapon(id);
    weapon.setLevel(targetLevel);
    this.byId.set(id, weapon);
    this.list.push(weapon);
  }

  evolve(id: WeaponId): void {
    const existing = this.byId.get(id);
    if (existing) existing.evolve();
  }

  private createWeapon(id: WeaponId): Weapon {
    switch (id) {
      case 'pulse-blaster':
        return new PulseBlaster();
      case 'orbit-blades':
        return new OrbitBlades(this.scene);
      case 'arc-lance':
        return new ArcLance(this.scene);
      case 'shard-mines':
        return new ShardMines(this.scene);
      case 'nova-ring':
        return new NovaRing(this.scene);
      case 'seeker-swarm':
        return new SeekerSwarm();
      case 'beam-prism':
        return new BeamPrism(this.scene);
    }
  }

  update(dt: number, ctx: WeaponContext): void {
    for (let i = 0; i < this.list.length; i++) {
      this.list[i].update(dt, ctx);
    }
  }

  destroy(): void {
    for (const w of this.list) w.destroy?.();
    this.list.length = 0;
    this.byId.clear();
  }
}
