import { COLOR } from '../config/palette';
import type { ChassisId } from '../save/schema';

export interface ChassisDef {
  readonly id: ChassisId;
  readonly name: string;
  readonly tagline: string;
  readonly cost: number;
  readonly color: number;
  readonly startWeapon: 'pulse-blaster' | 'arc-lance' | 'orbit-blades';
  readonly baseHp: number;
  readonly baseSpeed: number;
  readonly baseArmor: number;
}

export const CHASSIS_LIST: readonly ChassisDef[] = [
  {
    id: 'halo-7',
    name: 'Halo-7',
    tagline: 'Balanced interceptor · Starts with Pulse Blaster',
    cost: 0,
    color: COLOR.player,
    startWeapon: 'pulse-blaster',
    baseHp: 100,
    baseSpeed: 220,
    baseArmor: 0,
  },
  {
    id: 'vanta',
    name: 'Vanta',
    tagline: 'High-speed striker (-20 HP, +35 SPD) · Starts with Arc Lance',
    cost: 120,
    color: COLOR.violet,
    startWeapon: 'arc-lance',
    baseHp: 80,
    baseSpeed: 255,
    baseArmor: 0,
  },
  {
    id: 'bastion',
    name: 'Bastion',
    tagline: 'Armored vanguard (+40 HP, +2 ARM, -20 SPD) · Starts with Orbit Blades',
    cost: 180,
    color: COLOR.lime,
    startWeapon: 'orbit-blades',
    baseHp: 140,
    baseSpeed: 200,
    baseArmor: 2,
  },
];

export const CHASSIS_MAP: Record<ChassisId, ChassisDef> = Object.fromEntries(
  CHASSIS_LIST.map((c) => [c.id, c]),
) as Record<ChassisId, ChassisDef>;
