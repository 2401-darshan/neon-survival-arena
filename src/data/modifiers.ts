import type { ModifierId } from '../save/schema';

export interface ModifierDef {
  readonly id: ModifierId;
  readonly name: string;
  readonly description: string;
  readonly coreBonus: number;
}

export const MODIFIER_LIST: readonly ModifierDef[] = [
  {
    id: 'swarm-night',
    name: 'Swarm Night',
    description: '+35% enemy spawn budget · +25% Cores',
    coreBonus: 0.25,
  },
  {
    id: 'glass-cannon',
    name: 'Glass Cannon',
    description: '+40% damage, -40% Max HP · +35% Cores',
    coreBonus: 0.35,
  },
  {
    id: 'fog-lattice',
    name: 'Fog Lattice',
    description: 'Darkened arena visibility · +30% Cores',
    coreBonus: 0.3,
  },
  {
    id: 'double-bosses',
    name: 'Double Bosses',
    description: 'Two bosses spawn each cycle · +50% Cores',
    coreBonus: 0.5,
  },
];

export function modifierCoreMultiplier(active: readonly ModifierId[]): number {
  let bonus = 0;
  for (const m of MODIFIER_LIST) {
    if (active.includes(m.id)) bonus += m.coreBonus;
  }
  return 1 + bonus;
}
