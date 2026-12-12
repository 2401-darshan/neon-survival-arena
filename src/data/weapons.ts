import { COLOR } from '../config/palette';
import type { PassiveId } from './passives';

export interface PulseBlasterLevel {
  damage: number;
  cooldown: number;
  shots: number;
  pierce: number;
  range: number;
  speed: number;
  lifetime: number;
  radius: number;
  muzzleOffset: number;
}

export interface OrbitBladesLevel {
  count: number;
  damage: number;
  radius: number;
  angularSpeed: number;
  hitCooldown: number;
  bladeRadius: number;
}

export interface ArcLanceLevel {
  damage: number;
  cooldown: number;
  jumps: number;
  range: number;
  jumpRange: number;
}

export interface ShardMinesLevel {
  damage: number;
  cooldown: number;
  count: number;
  blastRadius: number;
  triggerRadius: number;
  lifetime: number;
}

export interface NovaRingLevel {
  damage: number;
  cooldown: number;
  maxRadius: number;
  knockback: number;
}

export interface SeekerSwarmLevel {
  damage: number;
  cooldown: number;
  count: number;
  speed: number;
  turnRate: number;
  splashRadius: number;
  lifetime: number;
}

export interface BeamPrismLevel {
  damagePerTick: number;
  tickInterval: number;
  length: number;
  width: number;
  sweepSpeed: number;
  beams: number;
}

export type WeaponId =
  | 'pulse-blaster'
  | 'orbit-blades'
  | 'arc-lance'
  | 'shard-mines'
  | 'nova-ring'
  | 'seeker-swarm'
  | 'beam-prism';

export interface EvolutionDef {
  readonly weaponId: WeaponId;
  readonly passiveId: PassiveId;
  readonly evolvedName: string;
  readonly shortName: string;
  readonly description: string;
  readonly color: number;
}

export interface WeaponDef<L> {
  readonly id: WeaponId;
  readonly name: string;
  readonly shortName: string;
  readonly color: number;
  readonly description: string;
  readonly maxLevel: number;
  readonly levels: readonly L[];
  readonly formatDiff: (prev: L | null, next: L) => string;
}

export const PULSE_BLASTER_DEF: WeaponDef<PulseBlasterLevel> = {
  id: 'pulse-blaster',
  name: 'Pulse Blaster',
  shortName: 'BLASTER',
  color: COLOR.player,
  description: 'Fires high-velocity bolts at the nearest threat.',
  maxLevel: 8,
  levels: [
    { damage: 10, cooldown: 0.21, shots: 1, pierce: 0, range: 620, speed: 760, lifetime: 0.9, radius: 7, muzzleOffset: 24 },
    { damage: 13, cooldown: 0.2, shots: 1, pierce: 0, range: 630, speed: 780, lifetime: 0.9, radius: 7, muzzleOffset: 24 },
    { damage: 13, cooldown: 0.19, shots: 2, pierce: 0, range: 640, speed: 800, lifetime: 0.9, radius: 7, muzzleOffset: 24 },
    { damage: 16, cooldown: 0.17, shots: 2, pierce: 1, range: 650, speed: 820, lifetime: 0.92, radius: 7, muzzleOffset: 24 },
    { damage: 20, cooldown: 0.16, shots: 2, pierce: 1, range: 660, speed: 840, lifetime: 0.92, radius: 7, muzzleOffset: 24 },
    { damage: 20, cooldown: 0.15, shots: 3, pierce: 1, range: 670, speed: 860, lifetime: 0.95, radius: 8, muzzleOffset: 24 },
    { damage: 25, cooldown: 0.13, shots: 3, pierce: 2, range: 690, speed: 880, lifetime: 0.95, radius: 8, muzzleOffset: 24 },
    { damage: 30, cooldown: 0.11, shots: 4, pierce: 2, range: 720, speed: 920, lifetime: 1.0, radius: 8, muzzleOffset: 24 },
  ],
  formatDiff(prev, next) {
    if (!prev) return `DMG ${next.damage} · ${next.shots} SHOT`;
    const parts: string[] = [];
    if (next.damage !== prev.damage) parts.push(`DMG ${prev.damage} -> ${next.damage}`);
    if (next.shots !== prev.shots) parts.push(`SHOTS ${prev.shots} -> ${next.shots}`);
    if (next.pierce !== prev.pierce) parts.push(`PIERCE ${prev.pierce} -> ${next.pierce}`);
    if (parts.length === 0 || next.cooldown < prev.cooldown) {
      parts.push(`CD ${prev.cooldown.toFixed(2)}s -> ${next.cooldown.toFixed(2)}s`);
    }
    return parts.slice(0, 2).join('  ·  ');
  },
};

export const ORBIT_BLADES_DEF: WeaponDef<OrbitBladesLevel> = {
  id: 'orbit-blades',
  name: 'Orbit Blades',
  shortName: 'ORBIT',
  color: COLOR.lime,
  description: 'Spinning energy blades slice enemies on contact.',
  maxLevel: 8,
  levels: [
    { count: 2, damage: 12, radius: 74, angularSpeed: 4.65, hitCooldown: 0.23, bladeRadius: 14 },
    { count: 2, damage: 16, radius: 78, angularSpeed: 5.25, hitCooldown: 0.21, bladeRadius: 14 },
    { count: 3, damage: 16, radius: 84, angularSpeed: 5.55, hitCooldown: 0.2, bladeRadius: 15 },
    { count: 3, damage: 21, radius: 90, angularSpeed: 6.15, hitCooldown: 0.19, bladeRadius: 15 },
    { count: 4, damage: 21, radius: 96, angularSpeed: 6.6, hitCooldown: 0.17, bladeRadius: 15 },
    { count: 4, damage: 27, radius: 102, angularSpeed: 7.2, hitCooldown: 0.16, bladeRadius: 16 },
    { count: 5, damage: 27, radius: 108, angularSpeed: 7.65, hitCooldown: 0.15, bladeRadius: 16 },
    { count: 6, damage: 34, radius: 116, angularSpeed: 8.4, hitCooldown: 0.13, bladeRadius: 16 },
  ],
  formatDiff(prev, next) {
    if (!prev) return `${next.count} BLADES · DMG ${next.damage}`;
    const parts: string[] = [];
    if (next.count !== prev.count) parts.push(`BLADES ${prev.count} -> ${next.count}`);
    if (next.damage !== prev.damage) parts.push(`DMG ${prev.damage} -> ${next.damage}`);
    if (next.radius !== prev.radius && parts.length < 2) parts.push(`RADIUS ${prev.radius} -> ${next.radius}`);
    return parts.slice(0, 2).join('  ·  ');
  },
};

export const ARC_LANCE_DEF: WeaponDef<ArcLanceLevel> = {
  id: 'arc-lance',
  name: 'Arc Lance',
  shortName: 'ARC',
  color: COLOR.violet,
  description: 'High-voltage lightning arcs across nearby enemies.',
  maxLevel: 8,
  levels: [
    { damage: 15, cooldown: 0.77, jumps: 2, range: 280, jumpRange: 170 },
    { damage: 19, cooldown: 0.7, jumps: 3, range: 300, jumpRange: 180 },
    { damage: 23, cooldown: 0.65, jumps: 3, range: 320, jumpRange: 195 },
    { damage: 23, cooldown: 0.6, jumps: 4, range: 340, jumpRange: 205 },
    { damage: 29, cooldown: 0.55, jumps: 5, range: 360, jumpRange: 220 },
    { damage: 34, cooldown: 0.5, jumps: 5, range: 380, jumpRange: 230 },
    { damage: 39, cooldown: 0.45, jumps: 6, range: 400, jumpRange: 245 },
    { damage: 46, cooldown: 0.39, jumps: 8, range: 430, jumpRange: 260 },
  ],
  formatDiff(prev, next) {
    if (!prev) return `DMG ${next.damage} · ${next.jumps} JUMPS`;
    const parts: string[] = [];
    if (next.jumps !== prev.jumps) parts.push(`JUMPS ${prev.jumps} -> ${next.jumps}`);
    if (next.damage !== prev.damage) parts.push(`DMG ${prev.damage} -> ${next.damage}`);
    if (parts.length < 2 && next.cooldown < prev.cooldown) {
      parts.push(`CD ${prev.cooldown.toFixed(2)}s -> ${next.cooldown.toFixed(2)}s`);
    }
    return parts.slice(0, 2).join('  ·  ');
  },
};

export const SHARD_MINES_DEF: WeaponDef<ShardMinesLevel> = {
  id: 'shard-mines',
  name: 'Shard Mines',
  shortName: 'MINES',
  color: COLOR.orange,
  description: 'Drops proximity mines behind you that detonate in an area.',
  maxLevel: 8,
  levels: [
    { damage: 22, cooldown: 1.33, count: 1, blastRadius: 85, triggerRadius: 36, lifetime: 8 },
    { damage: 28, cooldown: 1.23, count: 1, blastRadius: 95, triggerRadius: 38, lifetime: 8 },
    { damage: 28, cooldown: 1.13, count: 2, blastRadius: 100, triggerRadius: 40, lifetime: 9 },
    { damage: 35, cooldown: 1.03, count: 2, blastRadius: 112, triggerRadius: 42, lifetime: 9 },
    { damage: 42, cooldown: 0.93, count: 2, blastRadius: 120, triggerRadius: 44, lifetime: 10 },
    { damage: 42, cooldown: 0.87, count: 3, blastRadius: 128, triggerRadius: 46, lifetime: 10 },
    { damage: 52, cooldown: 0.77, count: 3, blastRadius: 138, triggerRadius: 48, lifetime: 11 },
    { damage: 64, cooldown: 0.67, count: 4, blastRadius: 152, triggerRadius: 50, lifetime: 12 },
  ],
  formatDiff(prev, next) {
    if (!prev) return `DMG ${next.damage} · BLAST ${next.blastRadius}`;
    const parts: string[] = [];
    if (next.count !== prev.count) parts.push(`MINES ${prev.count} -> ${next.count}`);
    if (next.damage !== prev.damage) parts.push(`DMG ${prev.damage} -> ${next.damage}`);
    if (parts.length < 2 && next.blastRadius !== prev.blastRadius) {
      parts.push(`BLAST ${prev.blastRadius} -> ${next.blastRadius}`);
    }
    return parts.slice(0, 2).join('  ·  ');
  },
};

export const NOVA_RING_DEF: WeaponDef<NovaRingLevel> = {
  id: 'nova-ring',
  name: 'Nova Ring',
  shortName: 'NOVA',
  color: COLOR.magenta,
  description: 'Emits periodic shockwaves that damage and knock back foes.',
  maxLevel: 8,
  levels: [
    { damage: 16, cooldown: 1.87, maxRadius: 150, knockback: 260 },
    { damage: 21, cooldown: 1.73, maxRadius: 170, knockback: 280 },
    { damage: 26, cooldown: 1.6, maxRadius: 190, knockback: 300 },
    { damage: 32, cooldown: 1.47, maxRadius: 210, knockback: 330 },
    { damage: 38, cooldown: 1.33, maxRadius: 230, knockback: 360 },
    { damage: 46, cooldown: 1.23, maxRadius: 255, knockback: 390 },
    { damage: 54, cooldown: 1.13, maxRadius: 280, knockback: 420 },
    { damage: 66, cooldown: 1.0, maxRadius: 310, knockback: 460 },
  ],
  formatDiff(prev, next) {
    if (!prev) return `DMG ${next.damage} · RADIUS ${next.maxRadius}`;
    return `DMG ${prev.damage} -> ${next.damage}  ·  RAD ${prev.maxRadius} -> ${next.maxRadius}`;
  },
};

export const SEEKER_SWARM_DEF: WeaponDef<SeekerSwarmLevel> = {
  id: 'seeker-swarm',
  name: 'Seeker Swarm',
  shortName: 'SEEKER',
  color: COLOR.shard,
  description: 'Launches homing micro-missiles with splash explosions.',
  maxLevel: 8,
  levels: [
    { damage: 14, cooldown: 0.97, count: 2, speed: 420, turnRate: 5.5, splashRadius: 48, lifetime: 2.4 },
    { damage: 17, cooldown: 0.9, count: 2, speed: 450, turnRate: 6.0, splashRadius: 52, lifetime: 2.4 },
    { damage: 17, cooldown: 0.83, count: 3, speed: 470, turnRate: 6.4, splashRadius: 56, lifetime: 2.5 },
    { damage: 22, cooldown: 0.77, count: 3, speed: 490, turnRate: 6.8, splashRadius: 62, lifetime: 2.5 },
    { damage: 22, cooldown: 0.7, count: 4, speed: 510, turnRate: 7.2, splashRadius: 66, lifetime: 2.6 },
    { damage: 28, cooldown: 0.63, count: 4, speed: 540, turnRate: 7.8, splashRadius: 72, lifetime: 2.6 },
    { damage: 32, cooldown: 0.57, count: 5, speed: 560, turnRate: 8.4, splashRadius: 78, lifetime: 2.8 },
    { damage: 38, cooldown: 0.5, count: 6, speed: 600, turnRate: 9.2, splashRadius: 86, lifetime: 3.0 },
  ],
  formatDiff(prev, next) {
    if (!prev) return `${next.count} MISSILES · DMG ${next.damage}`;
    const parts: string[] = [];
    if (next.count !== prev.count) parts.push(`COUNT ${prev.count} -> ${next.count}`);
    if (next.damage !== prev.damage) parts.push(`DMG ${prev.damage} -> ${next.damage}`);
    if (parts.length < 2) parts.push(`SPLASH ${prev.splashRadius} -> ${next.splashRadius}`);
    return parts.slice(0, 2).join('  ·  ');
  },
};

export const BEAM_PRISM_DEF: WeaponDef<BeamPrismLevel> = {
  id: 'beam-prism',
  name: 'Beam Prism',
  shortName: 'PRISM',
  color: COLOR.player,
  description: 'Projects a sweeping thermal laser beam around your chassis.',
  maxLevel: 8,
  levels: [
    { damagePerTick: 6, tickInterval: 0.11, length: 170, width: 10, sweepSpeed: 2.7, beams: 1 },
    { damagePerTick: 8, tickInterval: 0.1, length: 190, width: 12, sweepSpeed: 3.0, beams: 1 },
    { damagePerTick: 10, tickInterval: 0.09, length: 215, width: 13, sweepSpeed: 3.3, beams: 1 },
    { damagePerTick: 12, tickInterval: 0.09, length: 235, width: 15, sweepSpeed: 3.6, beams: 1 },
    { damagePerTick: 13, tickInterval: 0.08, length: 255, width: 16, sweepSpeed: 3.75, beams: 2 },
    { damagePerTick: 16, tickInterval: 0.07, length: 275, width: 18, sweepSpeed: 4.05, beams: 2 },
    { damagePerTick: 19, tickInterval: 0.07, length: 300, width: 20, sweepSpeed: 4.35, beams: 2 },
    { damagePerTick: 24, tickInterval: 0.06, length: 330, width: 22, sweepSpeed: 4.8, beams: 2 },
  ],
  formatDiff(prev, next) {
    if (!prev) return `DMG ${next.damagePerTick}/tick · LEN ${next.length}`;
    const parts: string[] = [];
    if (next.beams !== prev.beams) parts.push(`BEAMS ${prev.beams} -> ${next.beams}`);
    if (next.damagePerTick !== prev.damagePerTick) parts.push(`TICK ${prev.damagePerTick} -> ${next.damagePerTick}`);
    if (parts.length < 2) parts.push(`LEN ${prev.length} -> ${next.length}`);
    return parts.slice(0, 2).join('  ·  ');
  },
};

export const EVOLUTIONS: Record<WeaponId, EvolutionDef> = {
  'pulse-blaster': {
    weaponId: 'pulse-blaster',
    passiveId: 'overclock',
    evolvedName: 'Storm Cannon',
    shortName: 'STORM',
    description: 'EVOLVED: Twin-stream hyper-velocity piercing barrage.',
    color: COLOR.gold,
  },
  'orbit-blades': {
    weaponId: 'orbit-blades',
    passiveId: 'thruster',
    evolvedName: 'Vortex Saw',
    shortName: 'VORTEX',
    description: 'EVOLVED: 8 high-RPM razor blades shredding a wide perimeter.',
    color: COLOR.gold,
  },
  'arc-lance': {
    weaponId: 'arc-lance',
    passiveId: 'amplifier',
    evolvedName: 'Tempest Coil',
    shortName: 'TEMPEST',
    description: 'EVOLVED: Continuous high-voltage storm jumping 12 targets.',
    color: COLOR.gold,
  },
  'shard-mines': {
    weaponId: 'shard-mines',
    passiveId: 'plating',
    evolvedName: 'Cluster Nova',
    shortName: 'CLUSTER',
    description: 'EVOLVED: Dense minefield with massive shockwave blasts.',
    color: COLOR.gold,
  },
  'nova-ring': {
    weaponId: 'nova-ring',
    passiveId: 'reactor',
    evolvedName: 'Solar Pulse',
    shortName: 'SOLAR',
    description: 'EVOLVED: Rapid screen-sweeping thermal shockwaves.',
    color: COLOR.gold,
  },
  'seeker-swarm': {
    weaponId: 'seeker-swarm',
    passiveId: 'scope',
    evolvedName: 'Swarm Hydra',
    shortName: 'HYDRA',
    description: 'EVOLVED: Relentless salvo of 8 high-yield homing missiles.',
    color: COLOR.gold,
  },
  'beam-prism': {
    weaponId: 'beam-prism',
    passiveId: 'lucky-chip',
    evolvedName: 'Prism Singularity',
    shortName: 'SINGUL',
    description: 'EVOLVED: Triple sweeping hyper-beams with rapid ticks.',
    color: COLOR.gold,
  },
};

export const WEAPON_DEFS = {
  'pulse-blaster': PULSE_BLASTER_DEF,
  'orbit-blades': ORBIT_BLADES_DEF,
  'arc-lance': ARC_LANCE_DEF,
  'shard-mines': SHARD_MINES_DEF,
  'nova-ring': NOVA_RING_DEF,
  'seeker-swarm': SEEKER_SWARM_DEF,
  'beam-prism': BEAM_PRISM_DEF,
} as const;

export const WEAPON_LIST = [
  PULSE_BLASTER_DEF,
  ORBIT_BLADES_DEF,
  ARC_LANCE_DEF,
  SHARD_MINES_DEF,
  NOVA_RING_DEF,
  SEEKER_SWARM_DEF,
  BEAM_PRISM_DEF,
] as const;

export const PULSE_BLASTER = PULSE_BLASTER_DEF.levels[0];
