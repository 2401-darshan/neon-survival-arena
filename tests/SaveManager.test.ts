import { describe, expect, it } from 'vitest';
import { NullPlatform } from '../src/platform/NullPlatform';
import { SaveManager, migrateSave } from '../src/save/SaveManager';
import { SAVE_VERSION } from '../src/save/schema';

describe('SaveManager', () => {
  it('migrates partial legacy save data safely', () => {
    const migrated = migrateSave({
      version: 1,
      bestScore: 4200,
      cores: 55,
      unlockedChassis: ['halo-7'],
    });
    expect(migrated.version).toBe(SAVE_VERSION);
    expect(migrated.bestScore).toBe(4200);
    expect(migrated.cores).toBe(55);
    expect(migrated.settings.masterVolume).toBeGreaterThan(0);
    expect(migrated.hangarTiers.startingHp).toBe(0);
  });

  it('persists runs, hangar purchases, chassis unlocks, and achievements', async () => {
    const platform = new NullPlatform();
    const mgr = new SaveManager(platform);
    await mgr.load();

    const res = mgr.recordRun({
      score: 16000,
      timeSeconds: 320,
      kills: 140,
      bossesDefeated: ['warden'],
      coresEarned: 200,
    });

    expect(res.newBestScore).toBe(true);
    expect(res.newBestTime).toBe(true);
    expect(res.newlyUnlockedAchievements).toContain('first-blood');
    expect(res.newlyUnlockedAchievements).toContain('warden-slayer');
    expect(res.newlyUnlockedAchievements).toContain('high-roller');

    expect(mgr.buyHangarUpgrade('startingHp', 25, 6)).toBe(true);
    expect(mgr.getHangarTier('startingHp')).toBe(1);
    expect(mgr.unlockOrSelectChassis('vanta', 120)).toBe(true);
    expect(mgr.data.selectedChassis).toBe('vanta');

    await mgr.save();

    const reloaded = new SaveManager(platform);
    await reloaded.load();
    expect(reloaded.data.bestScore).toBe(16000);
    expect(reloaded.data.selectedChassis).toBe('vanta');
    expect(reloaded.getHangarTier('startingHp')).toBe(1);
  });
});
