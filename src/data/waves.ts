import type { EnemyId } from './enemies';

export type SpawnPattern = 'edgeRing' | 'pincer' | 'swarmBurst' | 'lineFormation' | 'surround';

export interface UnlockEntry {
  readonly id: EnemyId;
  readonly unlockTime: number;
  readonly weight: number;
  readonly minGroup: number;
  readonly maxGroup: number;
}

export const DIRECTOR_TUNING = {
  baseBudgetPerSec: 2.2,
  budgetGrowthPerMin: 1.9,
  maxBudgetBank: 60,
  spawnInterval: 0.95,
  eliteStartTime: 165, // elites begin appearing around 2:45
  eliteBaseChance: 0.06,
  bossIntervalSeconds: 180, // 3:00, 6:00, 9:00, 12:00
  bossWarningLeadSeconds: 2.5,
  bossSpawnLockSeconds: 5.0,
} as const;

export const ENEMY_UNLOCKS: readonly UnlockEntry[] = [
  { id: 'drifter', unlockTime: 0, weight: 6, minGroup: 2, maxGroup: 6 },
  { id: 'swarmer', unlockTime: 25, weight: 5, minGroup: 5, maxGroup: 11 },
  { id: 'dasher', unlockTime: 60, weight: 3, minGroup: 2, maxGroup: 4 },
  { id: 'brute', unlockTime: 85, weight: 2, minGroup: 1, maxGroup: 3 },
  { id: 'spitter', unlockTime: 185, weight: 3, minGroup: 1, maxGroup: 3 },
  { id: 'splitter', unlockTime: 210, weight: 3, minGroup: 2, maxGroup: 4 },
  { id: 'bomber', unlockTime: 360, weight: 3, minGroup: 1, maxGroup: 3 },
  { id: 'shielder', unlockTime: 390, weight: 2, minGroup: 1, maxGroup: 2 },
];

export const PATTERN_UNLOCKS: ReadonlyArray<{ pattern: SpawnPattern; unlockTime: number }> = [
  { pattern: 'edgeRing', unlockTime: 0 },
  { pattern: 'swarmBurst', unlockTime: 25 },
  { pattern: 'pincer', unlockTime: 75 },
  { pattern: 'lineFormation', unlockTime: 140 },
  { pattern: 'surround', unlockTime: 240 },
];
