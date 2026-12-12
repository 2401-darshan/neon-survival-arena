import { COLOR } from '../config/palette';
import { TEXTURE } from '../config/constants';

export type EnemyBehavior = 'chase' | 'dash' | 'ranged' | 'split' | 'bomb' | 'shield' | 'boss';
export type EnemyId =
  | 'drifter'
  | 'swarmer'
  | 'brute'
  | 'dasher'
  | 'spitter'
  | 'splitter'
  | 'bomber'
  | 'shielder';

export type BossId = 'warden' | 'weaver' | 'colossus' | 'overmind';

export interface EnemyDef {
  readonly id: string;
  readonly name: string;
  readonly texture: string;
  readonly radius: number;
  readonly hp: number;
  readonly speed: number;
  readonly damage: number;
  readonly score: number;
  readonly color: number;
  readonly behavior: EnemyBehavior;
  readonly cost: number;
  readonly kbResist?: number;
  readonly isBoss?: boolean;
  readonly bossId?: BossId;
}

/** Data-driven enemy roster. */
export const ENEMIES: Record<EnemyId, EnemyDef> = {
  drifter: {
    id: 'drifter',
    name: 'Drifter',
    texture: TEXTURE.Drifter,
    radius: 16,
    hp: 16,
    speed: 92,
    damage: 10,
    score: 10,
    color: COLOR.magenta,
    behavior: 'chase',
    cost: 2,
  },
  swarmer: {
    id: 'swarmer',
    name: 'Swarmer',
    texture: TEXTURE.Swarmer,
    radius: 10,
    hp: 7,
    speed: 148,
    damage: 6,
    score: 6,
    color: COLOR.lime,
    behavior: 'chase',
    cost: 1,
  },
  brute: {
    id: 'brute',
    name: 'Brute',
    texture: TEXTURE.Brute,
    radius: 26,
    hp: 72,
    speed: 64,
    damage: 18,
    score: 30,
    color: COLOR.orange,
    behavior: 'chase',
    cost: 7,
    kbResist: 0.78,
  },
  dasher: {
    id: 'dasher',
    name: 'Dasher',
    texture: TEXTURE.Dasher,
    radius: 16,
    hp: 24,
    speed: 104,
    damage: 14,
    score: 18,
    color: COLOR.violet,
    behavior: 'dash',
    cost: 4,
  },
  spitter: {
    id: 'spitter',
    name: 'Spitter',
    texture: TEXTURE.Spitter,
    radius: 17,
    hp: 26,
    speed: 84,
    damage: 12,
    score: 22,
    color: COLOR.orange,
    behavior: 'ranged',
    cost: 5,
  },
  splitter: {
    id: 'splitter',
    name: 'Splitter',
    texture: TEXTURE.Splitter,
    radius: 20,
    hp: 36,
    speed: 88,
    damage: 12,
    score: 24,
    color: COLOR.lime,
    behavior: 'split',
    cost: 5,
  },
  bomber: {
    id: 'bomber',
    name: 'Bomber',
    texture: TEXTURE.Bomber,
    radius: 17,
    hp: 28,
    speed: 118,
    damage: 26,
    score: 26,
    color: COLOR.danger,
    behavior: 'bomb',
    cost: 6,
  },
  shielder: {
    id: 'shielder',
    name: 'Shielder',
    texture: TEXTURE.Shielder,
    radius: 19,
    hp: 44,
    speed: 82,
    damage: 10,
    score: 28,
    color: COLOR.player,
    behavior: 'shield',
    cost: 6,
    kbResist: 0.4,
  },
};

export const BOSS_DEFS: Record<BossId, EnemyDef> = {
  warden: {
    id: 'boss-warden',
    name: 'THE WARDEN',
    texture: TEXTURE.BossWarden,
    radius: 44,
    hp: 1100,
    speed: 74,
    damage: 20,
    score: 500,
    color: COLOR.magenta,
    behavior: 'boss',
    cost: 0,
    kbResist: 0.96,
    isBoss: true,
    bossId: 'warden',
  },
  weaver: {
    id: 'boss-weaver',
    name: 'THE WEAVER',
    texture: TEXTURE.BossWeaver,
    radius: 42,
    hp: 2100,
    speed: 115,
    damage: 24,
    score: 900,
    color: COLOR.violet,
    behavior: 'boss',
    cost: 0,
    kbResist: 0.95,
    isBoss: true,
    bossId: 'weaver',
  },
  colossus: {
    id: 'boss-colossus',
    name: 'THE COLOSSUS',
    texture: TEXTURE.BossColossus,
    radius: 54,
    hp: 3600,
    speed: 56,
    damage: 28,
    score: 1400,
    color: COLOR.orange,
    behavior: 'boss',
    cost: 0,
    kbResist: 0.99,
    isBoss: true,
    bossId: 'colossus',
  },
  overmind: {
    id: 'boss-overmind',
    name: 'THE OVERMIND',
    texture: TEXTURE.BossOvermind,
    radius: 52,
    hp: 5500,
    speed: 88,
    damage: 32,
    score: 2500,
    color: COLOR.gold,
    behavior: 'boss',
    cost: 0,
    kbResist: 0.98,
    isBoss: true,
    bossId: 'overmind',
  },
};

export const BOSS_ORDER: readonly BossId[] = ['warden', 'weaver', 'colossus', 'overmind'];

/** Largest enemy radius in the game. Used to size broadphase queries. */
export const MAX_ENEMY_RADIUS = 58;
