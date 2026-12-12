import { COLOR } from '../config/palette';

export type PassiveId =
  | 'overclock'
  | 'amplifier'
  | 'magnet-coil'
  | 'thruster'
  | 'plating'
  | 'reactor'
  | 'scope'
  | 'lucky-chip'
  | 'capacitor'
  | 'salvage';

export interface PassiveDef {
  readonly id: PassiveId;
  readonly name: string;
  readonly shortName: string;
  readonly color: number;
  readonly maxLevel: number;
  readonly description: string;
  readonly formatDiff: (prevLevel: number, nextLevel: number, baseHp?: number, baseSpeed?: number) => string;
}

export const PASSIVE_TUNING = {
  baseMaxHp: 100,
  baseSpeed: 220,
  basePickupRadius: 70,
  baseCritChance: 0.05,
  overclockPerLevel: 0.08, // -8% cooldown
  amplifierPerLevel: 0.15, // +15% damage
  magnetPerLevel: 0.35, // +35% pickup radius
  thrusterPerLevel: 0.1, // +10% move speed
  platingPerLevel: 2, // +2 armor
  reactorHpPerLevel: 20, // +20 max HP
  reactorRegenPerLevel: 0.6, // +0.6 HP/s
  scopePerLevel: 0.12, // +12% proj speed & range
  luckyCritPerLevel: 0.05, // +5% crit chance (+1 card choice at lv>=1)
  capacitorPerLevel: 0.12, // -12% dash cooldown
  salvagePerLevel: 0.15, // +15% XP gain
} as const;

export const PASSIVE_LIST: readonly PassiveDef[] = [
  {
    id: 'overclock',
    name: 'Overclock',
    shortName: 'CLK',
    color: COLOR.player,
    maxLevel: 5,
    description: 'Increases fire rate of all weapons.',
    formatDiff(prev, next) {
      const before = Math.round(prev * PASSIVE_TUNING.overclockPerLevel * 100);
      const after = Math.round(next * PASSIVE_TUNING.overclockPerLevel * 100);
      return `COOLDOWN -${before}% -> -${after}%`;
    },
  },
  {
    id: 'amplifier',
    name: 'Amplifier',
    shortName: 'AMP',
    color: COLOR.magenta,
    maxLevel: 5,
    description: 'Boosts damage dealt by all weapons.',
    formatDiff(prev, next) {
      const before = Math.round(prev * PASSIVE_TUNING.amplifierPerLevel * 100);
      const after = Math.round(next * PASSIVE_TUNING.amplifierPerLevel * 100);
      return `DAMAGE +${before}% -> +${after}%`;
    },
  },
  {
    id: 'magnet-coil',
    name: 'Magnet Coil',
    shortName: 'MAG',
    color: COLOR.shard,
    maxLevel: 5,
    description: 'Pulls energy shards from farther away.',
    formatDiff(prev, next) {
      const r0 = Math.round(PASSIVE_TUNING.basePickupRadius * (1 + prev * PASSIVE_TUNING.magnetPerLevel));
      const r1 = Math.round(PASSIVE_TUNING.basePickupRadius * (1 + next * PASSIVE_TUNING.magnetPerLevel));
      return `RADIUS ${r0} -> ${r1} px`;
    },
  },
  {
    id: 'thruster',
    name: 'Thruster',
    shortName: 'SPD',
    color: COLOR.lime,
    maxLevel: 5,
    description: 'Increases drone movement speed.',
    formatDiff(prev, next, _hp, baseSpeed = PASSIVE_TUNING.baseSpeed) {
      const s0 = Math.round(baseSpeed * (1 + prev * PASSIVE_TUNING.thrusterPerLevel));
      const s1 = Math.round(baseSpeed * (1 + next * PASSIVE_TUNING.thrusterPerLevel));
      return `SPEED ${s0} -> ${s1}`;
    },
  },
  {
    id: 'plating',
    name: 'Plating',
    shortName: 'ARM',
    color: COLOR.orange,
    maxLevel: 5,
    description: 'Reduces incoming collision damage.',
    formatDiff(prev, next) {
      const a0 = prev * PASSIVE_TUNING.platingPerLevel;
      const a1 = next * PASSIVE_TUNING.platingPerLevel;
      return `ARMOR ${a0} -> ${a1}`;
    },
  },
  {
    id: 'reactor',
    name: 'Reactor',
    shortName: 'HP+',
    color: COLOR.violet,
    maxLevel: 5,
    description: 'Raises max HP and restores hull over time.',
    formatDiff(prev, next, baseHp = PASSIVE_TUNING.baseMaxHp) {
      const hp0 = baseHp + prev * PASSIVE_TUNING.reactorHpPerLevel;
      const hp1 = baseHp + next * PASSIVE_TUNING.reactorHpPerLevel;
      const reg1 = (next * PASSIVE_TUNING.reactorRegenPerLevel).toFixed(1);
      return `MAX HP ${hp0} -> ${hp1} · +${reg1}/s`;
    },
  },
  {
    id: 'scope',
    name: 'Scope',
    shortName: 'SCP',
    color: COLOR.player,
    maxLevel: 5,
    description: 'Boosts projectile velocity and weapon range.',
    formatDiff(prev, next) {
      const p0 = Math.round(prev * PASSIVE_TUNING.scopePerLevel * 100);
      const p1 = Math.round(next * PASSIVE_TUNING.scopePerLevel * 100);
      return `RANGE/VEL +${p0}% -> +${p1}%`;
    },
  },
  {
    id: 'lucky-chip',
    name: 'Lucky Chip',
    shortName: 'LCK',
    color: COLOR.gold,
    maxLevel: 5,
    description: 'Raises crit chance and unlocks a 4th upgrade card.',
    formatDiff(prev, next) {
      const c0 = Math.round((PASSIVE_TUNING.baseCritChance + prev * PASSIVE_TUNING.luckyCritPerLevel) * 100);
      const c1 = Math.round((PASSIVE_TUNING.baseCritChance + next * PASSIVE_TUNING.luckyCritPerLevel) * 100);
      return prev === 0 ? `CRIT ${c0}% -> ${c1}% · +1 CARD` : `CRIT ${c0}% -> ${c1}%`;
    },
  },
  {
    id: 'capacitor',
    name: 'Capacitor',
    shortName: 'CAP',
    color: COLOR.player,
    maxLevel: 5,
    description: 'Reduces Pulse Dash recharge cooldown.',
    formatDiff(prev, next) {
      const c0 = Math.round(prev * PASSIVE_TUNING.capacitorPerLevel * 100);
      const c1 = Math.round(next * PASSIVE_TUNING.capacitorPerLevel * 100);
      return `DASH CD -${c0}% -> -${c1}%`;
    },
  },
  {
    id: 'salvage',
    name: 'Salvage',
    shortName: 'EXP',
    color: COLOR.shard,
    maxLevel: 5,
    description: 'Extracts bonus XP from collected shards.',
    formatDiff(prev, next) {
      const x0 = Math.round(prev * PASSIVE_TUNING.salvagePerLevel * 100);
      const x1 = Math.round(next * PASSIVE_TUNING.salvagePerLevel * 100);
      return `XP GAIN +${x0}% -> +${x1}%`;
    },
  },
];

export const PASSIVE_MAP: Record<PassiveId, PassiveDef> = Object.fromEntries(
  PASSIVE_LIST.map((p) => [p.id, p]),
) as Record<PassiveId, PassiveDef>;
