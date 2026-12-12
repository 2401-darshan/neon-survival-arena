import { MAX_PASSIVE_SLOTS, MAX_WEAPON_SLOTS } from '../config/constants';
import { COLOR } from '../config/palette';
import type { Rng } from '../core/Rng';
import type { BuildSlot } from '../core/RunState';
import { PASSIVE_LIST, PASSIVE_MAP, PASSIVE_TUNING, type PassiveId } from '../data/passives';
import { UPGRADE_TUNING } from '../data/upgrades';
import { EVOLUTIONS, WEAPON_DEFS, WEAPON_LIST, type WeaponId } from '../data/weapons';
import type { HangarUpgradeId } from '../save/schema';

export interface UpgradeChoice {
  id: string;
  kind: 'weapon' | 'passive' | 'evolution' | 'fallback';
  name: string;
  shortName: string;
  color: number;
  currentLevel: number;
  nextLevel: number;
  maxLevel: number;
  description: string;
  diffText: string;
  isNew: boolean;
}

export interface UpgradablePlayerStats {
  maxHp: number;
  speed: number;
  armor: number;
  pickupRadius: number;
  damageMul: number;
  cooldownMul: number;
  regen: number;
  critChance: number;
  rangeMul: number;
  projSpeedMul: number;
  xpMul: number;
  dashCooldownMul: number;
}

export interface MetaBonuses {
  baseMaxHp?: number;
  baseSpeed?: number;
  baseArmor?: number;
  glassCannon?: boolean;
  hangarTiers?: Partial<Record<HangarUpgradeId, number>>;
}

export interface UpgradeApplyTarget {
  stats: UpgradablePlayerStats;
  heal: (amount: number) => void;
  setWeaponLevel: (id: WeaponId, level: number) => void;
  evolveWeapon?: (id: WeaponId) => void;
  addScore?: (amount: number) => void;
  syncBuild?: (weapons: BuildSlot[], passives: BuildSlot[]) => void;
}

interface Candidate {
  choice: UpgradeChoice;
  owned: boolean;
}

/**
 * Pure-logic build and upgrade manager.
 * Handles weapon/passive slots, weighted choice generation, evolutions, and stat recalculation.
 */
export class UpgradeSystem {
  readonly weaponLevels = new Map<WeaponId, number>();
  readonly passiveLevels = new Map<PassiveId, number>();
  readonly evolvedWeapons = new Set<WeaponId>();
  private readonly meta: Required<MetaBonuses>;

  constructor(
    private readonly rng: Rng,
    startingWeapon: WeaponId = 'pulse-blaster',
    private readonly maxWeaponSlots = MAX_WEAPON_SLOTS,
    private readonly maxPassiveSlots = MAX_PASSIVE_SLOTS,
    meta: MetaBonuses = {},
  ) {
    this.meta = {
      baseMaxHp: meta.baseMaxHp ?? PASSIVE_TUNING.baseMaxHp,
      baseSpeed: meta.baseSpeed ?? PASSIVE_TUNING.baseSpeed,
      baseArmor: meta.baseArmor ?? 0,
      glassCannon: meta.glassCannon ?? false,
      hangarTiers: meta.hangarTiers ?? {},
    };
    this.weaponLevels.set(startingWeapon, 1);
  }

  getChoiceCount(): number {
    const lucky = this.passiveLevels.get('lucky-chip') ?? 0;
    return UPGRADE_TUNING.baseChoices + (lucky > 0 ? 1 : 0);
  }

  getWeaponSlots(): BuildSlot[] {
    const out: BuildSlot[] = [];
    for (const [id, level] of this.weaponLevels) {
      const evolved = this.evolvedWeapons.has(id);
      const def = WEAPON_DEFS[id];
      const evo = EVOLUTIONS[id];
      out.push({
        id,
        shortName: evolved ? evo.shortName : def.shortName,
        level,
        color: evolved ? evo.color : def.color,
        evolved,
      });
    }
    return out;
  }

  getPassiveSlots(): BuildSlot[] {
    const out: BuildSlot[] = [];
    for (const [id, level] of this.passiveLevels) {
      const def = PASSIVE_MAP[id];
      out.push({ id, shortName: def.shortName, level, color: def.color });
    }
    return out;
  }

  getAvailableEvolutions(): UpgradeChoice[] {
    const out: UpgradeChoice[] = [];
    for (const [weaponId, level] of this.weaponLevels) {
      if (this.evolvedWeapons.has(weaponId)) continue;
      const def = WEAPON_DEFS[weaponId];
      if (level < def.maxLevel) continue;
      const evo = EVOLUTIONS[weaponId];
      if ((this.passiveLevels.get(evo.passiveId) ?? 0) <= 0) continue;
      out.push({
        id: weaponId,
        kind: 'evolution',
        name: evo.evolvedName,
        shortName: evo.shortName,
        color: evo.color,
        currentLevel: def.maxLevel,
        nextLevel: def.maxLevel,
        maxLevel: def.maxLevel,
        description: evo.description,
        diffText: `${def.name} -> ${evo.evolvedName}`,
        isNew: true,
      });
    }
    return out;
  }

  rollChestChoices(): UpgradeChoice[] {
    const evos = this.getAvailableEvolutions();
    if (evos.length > 0) return evos.slice(0, 3);
    return this.rollChoices(3);
  }

  rollChoices(count = this.getChoiceCount()): UpgradeChoice[] {
    const candidates = this.collectCandidates();
    if (candidates.length === 0) {
      return [this.makeFallbackChoice()];
    }

    const picked: UpgradeChoice[] = [];
    const newCandidates = candidates.filter((c) => !c.owned);

    if (newCandidates.length > 0 && picked.length < count) {
      const pick = this.rng.pick(newCandidates);
      picked.push(pick.choice);
      const idx = candidates.indexOf(pick);
      if (idx >= 0) candidates.splice(idx, 1);
    }

    while (picked.length < count && candidates.length > 0) {
      const pick = this.pickWeighted(candidates);
      picked.push(pick.choice);
      const idx = candidates.indexOf(pick);
      if (idx >= 0) candidates.splice(idx, 1);
    }

    for (let i = picked.length - 1; i > 0; i--) {
      const j = this.rng.int(0, i);
      const tmp = picked[i];
      picked[i] = picked[j];
      picked[j] = tmp;
    }

    return picked;
  }

  applyChoice(choice: UpgradeChoice, target: UpgradeApplyTarget): void {
    if (choice.kind === 'evolution') {
      const id = choice.id as WeaponId;
      this.evolvedWeapons.add(id);
      target.evolveWeapon?.(id);
    } else if (choice.kind === 'weapon') {
      const id = choice.id as WeaponId;
      this.weaponLevels.set(id, choice.nextLevel);
      target.setWeaponLevel(id, choice.nextLevel);
    } else if (choice.kind === 'passive') {
      const id = choice.id as PassiveId;
      const prevMaxHp = target.stats.maxHp;
      this.passiveLevels.set(id, choice.nextLevel);
      this.recomputeStats(target.stats);
      const hpGain = target.stats.maxHp - prevMaxHp;
      if (hpGain > 0) target.heal(hpGain);
    } else {
      target.heal(UPGRADE_TUNING.fallbackHeal);
      target.addScore?.(UPGRADE_TUNING.fallbackScore);
    }

    target.syncBuild?.(this.getWeaponSlots(), this.getPassiveSlots());
  }

  recomputeStats(stats: UpgradablePlayerStats): void {
    const overclock = this.passiveLevels.get('overclock') ?? 0;
    const amplifier = this.passiveLevels.get('amplifier') ?? 0;
    const magnet = this.passiveLevels.get('magnet-coil') ?? 0;
    const thruster = this.passiveLevels.get('thruster') ?? 0;
    const plating = this.passiveLevels.get('plating') ?? 0;
    const reactor = this.passiveLevels.get('reactor') ?? 0;
    const scope = this.passiveLevels.get('scope') ?? 0;
    const lucky = this.passiveLevels.get('lucky-chip') ?? 0;
    const capacitor = this.passiveLevels.get('capacitor') ?? 0;
    const salvage = this.passiveLevels.get('salvage') ?? 0;

    const h = this.meta.hangarTiers;
    const hpBonus = (h.startingHp ?? 0) * 15;
    const dmgBonus = (h.damage ?? 0) * 0.06;
    const magnetBonus = (h.magnetRadius ?? 0) * 18;
    const xpBonus = (h.xpGain ?? 0) * 0.08;
    const dashTier = h.dashCharges ?? 0;

    const rawMaxHp = this.meta.baseMaxHp + hpBonus + reactor * PASSIVE_TUNING.reactorHpPerLevel;
    stats.maxHp = this.meta.glassCannon ? Math.max(30, Math.round(rawMaxHp * 0.6)) : rawMaxHp;

    const glassDmg = this.meta.glassCannon ? 0.4 : 0;
    stats.damageMul = 1 + amplifier * PASSIVE_TUNING.amplifierPerLevel + dmgBonus + glassDmg;

    stats.cooldownMul = Math.max(0.35, 1 - overclock * PASSIVE_TUNING.overclockPerLevel);
    stats.pickupRadius = (PASSIVE_TUNING.basePickupRadius + magnetBonus) * (1 + magnet * PASSIVE_TUNING.magnetPerLevel);
    stats.speed = this.meta.baseSpeed * (1 + thruster * PASSIVE_TUNING.thrusterPerLevel);
    stats.armor = this.meta.baseArmor + plating * PASSIVE_TUNING.platingPerLevel;
    stats.regen = reactor * PASSIVE_TUNING.reactorRegenPerLevel;
    stats.rangeMul = 1 + scope * PASSIVE_TUNING.scopePerLevel;
    stats.projSpeedMul = 1 + scope * PASSIVE_TUNING.scopePerLevel;
    stats.critChance = PASSIVE_TUNING.baseCritChance + lucky * PASSIVE_TUNING.luckyCritPerLevel;
    stats.xpMul = 1 + salvage * PASSIVE_TUNING.salvagePerLevel + xpBonus;
    stats.dashCooldownMul = Math.max(0.35, 1 - capacitor * PASSIVE_TUNING.capacitorPerLevel - Math.max(0, dashTier - 2) * 0.07);
  }

  private collectCandidates(): Candidate[] {
    const out: Candidate[] = [];
    const weaponSlotsFull = this.weaponLevels.size >= this.maxWeaponSlots;
    const passiveSlotsFull = this.passiveLevels.size >= this.maxPassiveSlots;

    for (const def of WEAPON_LIST) {
      const current = this.weaponLevels.get(def.id) ?? 0;
      if (current === 0 && weaponSlotsFull) continue;
      if (current >= def.maxLevel) continue;
      const next = current + 1;
      const prevStats = current > 0 ? def.levels[current - 1] : null;
      const nextStats = def.levels[next - 1];
      out.push({
        owned: current > 0,
        choice: {
          id: def.id,
          kind: 'weapon',
          name: def.name,
          shortName: def.shortName,
          color: def.color,
          currentLevel: current,
          nextLevel: next,
          maxLevel: def.maxLevel,
          description: def.description,
          diffText: (def.formatDiff as (a: unknown, b: unknown) => string)(prevStats, nextStats),
          isNew: current === 0,
        },
      });
    }

    for (const def of PASSIVE_LIST) {
      const current = this.passiveLevels.get(def.id) ?? 0;
      if (current === 0 && passiveSlotsFull) continue;
      if (current >= def.maxLevel) continue;
      const next = current + 1;
      out.push({
        owned: current > 0,
        choice: {
          id: def.id,
          kind: 'passive',
          name: def.name,
          shortName: def.shortName,
          color: def.color,
          currentLevel: current,
          nextLevel: next,
          maxLevel: def.maxLevel,
          description: def.description,
          diffText: def.formatDiff(current, next, this.meta.baseMaxHp, this.meta.baseSpeed),
          isNew: current === 0,
        },
      });
    }

    return out;
  }

  private pickWeighted(candidates: readonly Candidate[]): Candidate {
    let total = 0;
    for (let i = 0; i < candidates.length; i++) {
      total += candidates[i].owned ? UPGRADE_TUNING.ownedWeight : UPGRADE_TUNING.newWeight;
    }
    let roll = this.rng.range(0, total);
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      roll -= c.owned ? UPGRADE_TUNING.ownedWeight : UPGRADE_TUNING.newWeight;
      if (roll <= 0) return c;
    }
    return candidates[candidates.length - 1];
  }

  private makeFallbackChoice(): UpgradeChoice {
    return {
      id: 'overdrive-surge',
      kind: 'fallback',
      name: 'Overdrive Surge',
      shortName: 'SURGE',
      color: COLOR.shard,
      currentLevel: 0,
      nextLevel: 1,
      maxLevel: 1,
      description: 'All slots maxed. Restore hull integrity and gain bonus score.',
      diffText: `+${UPGRADE_TUNING.fallbackHeal} HP  ·  +${UPGRADE_TUNING.fallbackScore} SCORE`,
      isNew: false,
    };
  }
}
