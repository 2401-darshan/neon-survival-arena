/** XP required to advance from `level` to `level + 1`. */
export function xpToNext(level: number): number {
  return Math.round(8 + level * 6 + Math.pow(level, 1.35));
}

export const UPGRADE_TUNING = {
  baseChoices: 3,
  startingRerolls: 1,
  skipHeal: 15,
  ownedWeight: 3,
  newWeight: 1,
  fallbackHeal: 25,
  fallbackScore: 250,
} as const;
