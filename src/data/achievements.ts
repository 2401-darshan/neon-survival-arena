import type { PaletteId, TrailId } from '../save/schema';

export interface AchievementDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly rewardLabel: string;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  {
    id: 'first-blood',
    name: 'Lattice Sweeper',
    description: 'Destroy 100 hostile machines total',
    rewardLabel: 'Unlocks Magenta Trail',
  },
  {
    id: 'survivor-5m',
    name: 'Endurance Pilot',
    description: 'Survive for 5 minutes in a single run',
    rewardLabel: 'Unlocks Emerald Grid',
  },
  {
    id: 'warden-slayer',
    name: 'Warden Breaker',
    description: 'Defeat The Warden',
    rewardLabel: 'Unlocks Prism Trail',
  },
  {
    id: 'overmind-slayer',
    name: 'Master of the Lattice',
    description: 'Defeat The Overmind and reach Endless Mode',
    rewardLabel: 'Unlocks Gold Accents',
  },
  {
    id: 'high-roller',
    name: 'High Voltage',
    description: 'Reach 15,000 score in a run',
    rewardLabel: 'Unlocks Lime Trail',
  },
];

export const TRAIL_COLORS: Record<TrailId, number> = {
  cyan: 0x00f0ff,
  magenta: 0xff2e88,
  prism: 0x9b5cff,
  lime: 0xb6ff3b,
};

export const PALETTE_GRID_COLORS: Record<PaletteId, number> = {
  default: 0x12182b,
  crimson: 0x26111c,
  emerald: 0x0f251e,
  gold: 0x262010,
};
