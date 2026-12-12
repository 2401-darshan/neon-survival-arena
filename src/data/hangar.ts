import type { HangarUpgradeId } from '../save/schema';

export interface HangarUpgradeDef {
  readonly id: HangarUpgradeId;
  readonly name: string;
  readonly description: string;
  readonly maxTier: number;
  readonly baseCost: number;
  readonly costStep: number;
  readonly perTierLabel: string;
}

export const HANGAR_UPGRADES: readonly HangarUpgradeDef[] = [
  {
    id: 'startingHp',
    name: 'Hull Reinforcement',
    description: '+15 Max HP per tier',
    maxTier: 6,
    baseCost: 25,
    costStep: 20,
    perTierLabel: '+15 HP',
  },
  {
    id: 'damage',
    name: 'Core Overdrive',
    description: '+6% weapon damage per tier',
    maxTier: 6,
    baseCost: 30,
    costStep: 25,
    perTierLabel: '+6% DMG',
  },
  {
    id: 'magnetRadius',
    name: 'Flux Harvester',
    description: '+18 px pickup radius per tier',
    maxTier: 5,
    baseCost: 20,
    costStep: 15,
    perTierLabel: '+18 PX',
  },
  {
    id: 'extraReroll',
    name: 'Neural Reroll',
    description: '+1 upgrade reroll per run',
    maxTier: 3,
    baseCost: 45,
    costStep: 45,
    perTierLabel: '+1 REROLL',
  },
  {
    id: 'xpGain',
    name: 'Shard Refinery',
    description: '+8% XP gain per tier',
    maxTier: 5,
    baseCost: 25,
    costStep: 20,
    perTierLabel: '+8% XP',
  },
  {
    id: 'dashCharges',
    name: 'Pulse Capacitor',
    description: '+1 extra Pulse Dash charge (tiers 1 & 2) + faster recharge',
    maxTier: 5,
    baseCost: 40,
    costStep: 35,
    perTierLabel: '+DASH / CD',
  },
];

export function hangarCost(def: HangarUpgradeDef, currentTier: number): number {
  return def.baseCost + currentTier * def.costStep;
}

export function computeCoresEarned(
  timeSeconds: number,
  kills: number,
  bossesDefeated: number,
  coreMultiplier = 1,
): number {
  const base = Math.floor(timeSeconds / 15) + Math.floor(kills / 12) + bossesDefeated * 25;
  return Math.max(2, Math.round(base * coreMultiplier));
}
