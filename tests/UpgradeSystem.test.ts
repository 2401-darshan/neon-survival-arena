import { describe, expect, it, vi } from 'vitest';
import { Rng } from '../src/core/Rng';
import { xpToNext } from '../src/data/upgrades';
import { UpgradeSystem, type UpgradeApplyTarget } from '../src/systems/UpgradeSystem';

function makeTarget() {
  const stats = {
    maxHp: 100,
    speed: 220,
    armor: 0,
    pickupRadius: 70,
    damageMul: 1,
    cooldownMul: 1,
    regen: 0,
    critChance: 0.05,
    rangeMul: 1,
    projSpeedMul: 1,
    xpMul: 1,
    dashCooldownMul: 1,
  };
  const setWeaponLevel = vi.fn();
  const heal = vi.fn();
  const addScore = vi.fn();
  const syncBuild = vi.fn();
  const target: UpgradeApplyTarget = { stats, heal, setWeaponLevel, addScore, syncBuild };
  return { stats, setWeaponLevel, heal, addScore, syncBuild, target };
}

describe('xpToNext', () => {
  it('scales monotonically across early and mid levels', () => {
    let prev = 0;
    for (let lv = 1; lv <= 25; lv++) {
      const req = xpToNext(lv);
      expect(req).toBeGreaterThan(prev);
      prev = req;
    }
  });
});

describe('UpgradeSystem', () => {
  it('guarantees at least one new option while slots remain and avoids duplicates', () => {
    const sys = new UpgradeSystem(new Rng(42), 'pulse-blaster');
    const choices = sys.rollChoices(3);
    expect(choices).toHaveLength(3);

    const ids = new Set(choices.map((c) => c.id));
    expect(ids.size).toBe(3);
    expect(choices.some((c) => c.isNew)).toBe(true);
  });

  it('weights owned items higher than new items across many rolls', () => {
    let ownedPicks = 0;
    let newPicks = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const sys = new UpgradeSystem(new Rng(seed), 'pulse-blaster');
      sys.weaponLevels.set('orbit-blades', 1);
      sys.passiveLevels.set('amplifier', 1);
      const choices = sys.rollChoices(3);
      for (const c of choices) {
        if (c.isNew) newPicks++;
        else ownedPicks++;
      }
    }
    // Average picks per owned item must clearly exceed average picks per new item.
    expect(ownedPicks / 3).toBeGreaterThan((newPicks / 14) * 1.3);
    expect(newPicks).toBeGreaterThan(200);
  });

  it('applies weapon and passive upgrades and recalculates player stats', () => {
    const sys = new UpgradeSystem(new Rng(7), 'pulse-blaster');
    const { stats, setWeaponLevel, heal, syncBuild, target } = makeTarget();

    const choices = sys.rollChoices(3);
    const orbit = choices.find((c) => c.id === 'orbit-blades') ?? {
      id: 'orbit-blades',
      kind: 'weapon' as const,
      name: 'Orbit Blades',
      shortName: 'ORBIT',
      color: 0xb6ff3b,
      currentLevel: 0,
      nextLevel: 1,
      maxLevel: 8,
      description: '',
      diffText: '',
      isNew: true,
    };
    sys.applyChoice(orbit, target);
    expect(sys.weaponLevels.get('orbit-blades')).toBe(1);
    expect(setWeaponLevel).toHaveBeenCalledWith('orbit-blades', 1);
    expect(syncBuild).toHaveBeenCalled();

    sys.applyChoice(
      {
        id: 'reactor',
        kind: 'passive',
        name: 'Reactor',
        shortName: 'HP+',
        color: 0x9b5cff,
        currentLevel: 0,
        nextLevel: 1,
        maxLevel: 5,
        description: '',
        diffText: '',
        isNew: true,
      },
      target,
    );
    expect(stats.maxHp).toBe(120);
    expect(stats.regen).toBeCloseTo(0.6);
    expect(heal).toHaveBeenCalledWith(20);
  });

  it('respects weapon/passive slot caps and falls back when maxed', () => {
    const sys = new UpgradeSystem(new Rng(99), 'pulse-blaster', 1, 1);
    const { heal, addScore, target } = makeTarget();

    // Weapon slots are full (1/1), so no other weapons can appear as new.
    const initial = sys.rollChoices(3);
    expect(initial.some((c) => c.kind === 'weapon' && c.isNew)).toBe(false);

    // Fill passive slot with 1 passive and max both out.
    sys.weaponLevels.set('pulse-blaster', 8);
    sys.passiveLevels.set('amplifier', 5);

    const maxed = sys.rollChoices(3);
    expect(maxed).toHaveLength(1);
    expect(maxed[0].kind).toBe('fallback');
    sys.applyChoice(maxed[0], target);
    expect(heal).toHaveBeenCalled();
    expect(addScore).toHaveBeenCalled();
  });

  it('offers evolution in chest when weapon is level 8 and matching passive is owned', () => {
    const sys = new UpgradeSystem(new Rng(11), 'pulse-blaster');
    sys.weaponLevels.set('pulse-blaster', 8);
    sys.passiveLevels.set('overclock', 1);

    const evos = sys.getAvailableEvolutions();
    expect(evos).toHaveLength(1);
    expect(evos[0].kind).toBe('evolution');
    expect(evos[0].name).toBe('Storm Cannon');

    const chest = sys.rollChestChoices();
    expect(chest[0].kind).toBe('evolution');

    const evolveWeapon = vi.fn();
    const { target } = makeTarget();
    target.evolveWeapon = evolveWeapon;
    sys.applyChoice(chest[0], target);
    expect(sys.evolvedWeapons.has('pulse-blaster')).toBe(true);
    expect(evolveWeapon).toHaveBeenCalledWith('pulse-blaster');
  });

  it('adds a 4th choice when Lucky Chip is owned', () => {
    const sys = new UpgradeSystem(new Rng(5), 'pulse-blaster');
    expect(sys.getChoiceCount()).toBe(3);
    sys.passiveLevels.set('lucky-chip', 1);
    expect(sys.getChoiceCount()).toBe(4);
    expect(sys.rollChoices()).toHaveLength(4);
  });
});
