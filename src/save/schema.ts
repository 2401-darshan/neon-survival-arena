export const SAVE_VERSION = 2;
export const SAVE_KEY = 'save';

export type PerformanceTier = 'auto' | 'high' | 'low';
export type JoystickSize = 'small' | 'medium' | 'large';
export type JoystickSide = 'left' | 'right';
export type ChassisId = 'halo-7' | 'vanta' | 'bastion';
export type ModifierId = 'swarm-night' | 'glass-cannon' | 'fog-lattice' | 'double-bosses';
export type HangarUpgradeId =
  | 'startingHp'
  | 'damage'
  | 'magnetRadius'
  | 'extraReroll'
  | 'xpGain'
  | 'dashCharges';

export type TrailId = 'cyan' | 'magenta' | 'prism' | 'lime';
export type PaletteId = 'default' | 'crimson' | 'emerald' | 'gold';

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  screenshake: boolean;
  damageNumbers: boolean;
  reducedFlashing: boolean;
  highContrast: boolean;
  joystickSize: JoystickSize;
  joystickSide: JoystickSide;
  performanceTier: PerformanceTier;
}

export interface SaveData {
  version: number;
  bestScore: number;
  bestTime: number;
  totalKills: number;
  runsPlayed: number;
  bossesDefeated: number;
  firstKills: Record<string, boolean>;
  cores: number;
  hangarTiers: Record<HangarUpgradeId, number>;
  unlockedChassis: ChassisId[];
  selectedChassis: ChassisId;
  activeModifiers: ModifierId[];
  achievements: string[];
  selectedTrail: TrailId;
  selectedPalette: PaletteId;
  tutorialSeen: boolean;
  settings: GameSettings;
}

export function createDefaultSettings(): GameSettings {
  return {
    masterVolume: 0.8,
    musicVolume: 0.55,
    sfxVolume: 0.85,
    screenshake: true,
    damageNumbers: true,
    reducedFlashing: false,
    highContrast: false,
    joystickSize: 'medium',
    joystickSide: 'left',
    performanceTier: 'auto',
  };
}

export function createDefaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    bestScore: 0,
    bestTime: 0,
    totalKills: 0,
    runsPlayed: 0,
    bossesDefeated: 0,
    firstKills: {},
    cores: 0,
    hangarTiers: {
      startingHp: 0,
      damage: 0,
      magnetRadius: 0,
      extraReroll: 0,
      xpGain: 0,
      dashCharges: 0,
    },
    unlockedChassis: ['halo-7'],
    selectedChassis: 'halo-7',
    activeModifiers: [],
    achievements: [],
    selectedTrail: 'cyan',
    selectedPalette: 'default',
    tutorialSeen: false,
    settings: createDefaultSettings(),
  };
}
