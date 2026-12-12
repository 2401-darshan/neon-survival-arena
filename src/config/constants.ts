/** Logical (reference) resolution. The canvas is scaled to fit any screen. */
export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

/** Playable arena size in world pixels (the camera follows the player inside it). */
export const WORLD_WIDTH = 2600;
export const WORLD_HEIGHT = 1800;

export const MAX_WEAPON_SLOTS = 5;
export const MAX_PASSIVE_SLOTS = 5;

export const SCENE = {
  Boot: 'Boot',
  Preload: 'Preload',
  Menu: 'Menu',
  Hangar: 'Hangar',
  Settings: 'Settings',
  Credits: 'Credits',
  Game: 'Game',
  Hud: 'Hud',
  LevelUp: 'LevelUp',
  Pause: 'Pause',
  GameOver: 'GameOver',
  Debug: 'Debug',
} as const;

export const TEXTURE = {
  GlowDot: 'glow-dot',
  GridTile: 'grid-tile',
  Player: 'player',
  PlayerVanta: 'player-vanta',
  PlayerBastion: 'player-bastion',
  Drifter: 'drifter',
  Swarmer: 'swarmer',
  Brute: 'brute',
  Dasher: 'dasher',
  Spitter: 'spitter',
  Splitter: 'splitter',
  Bomber: 'bomber',
  Shielder: 'shielder',
  Bolt: 'bolt',
  EnemyBolt: 'enemy-bolt',
  Missile: 'missile',
  Mine: 'mine',
  Spark: 'spark',
  XpShard: 'xp-shard',
  OrbitBlade: 'orbit-blade',
  RepairNode: 'repair-node',
  CoreChest: 'core-chest',
  BossWarden: 'boss-warden',
  BossWeaver: 'boss-weaver',
  BossColossus: 'boss-colossus',
  BossOvermind: 'boss-overmind',
} as const;

export const FONT = "'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
export const SAVE_PREFIX = 'nsa:';
