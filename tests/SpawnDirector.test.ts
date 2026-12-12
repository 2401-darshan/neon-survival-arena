import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/Rng';
import { SpawnDirector } from '../src/systems/SpawnDirector';

describe('SpawnDirector', () => {
  it('spawns only drifters at 0:00 and unlocks swarmers and dashers over time', () => {
    const dir = new SpawnDirector(new Rng(12));
    const earlyTypes = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const batch = dir.update(1, {
        time: 5,
        playerX: 1200,
        playerY: 800,
        playerHpRatio: 1,
        recentKillsPerSec: 1,
        activeCount: 10,
        maxActive: 220,
        swarmNight: false,
      });
      for (const s of batch) earlyTypes.add(s.def.id);
    }
    expect(earlyTypes.has('drifter')).toBe(true);
    expect(earlyTypes.has('bomber')).toBe(false);

    const midTypes = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const batch = dir.update(1, {
        time: 400,
        playerX: 1200,
        playerY: 800,
        playerHpRatio: 1,
        recentKillsPerSec: 4,
        activeCount: 20,
        maxActive: 220,
        swarmNight: true,
      });
      for (const s of batch) midTypes.add(s.def.id);
    }
    expect(midTypes.size).toBeGreaterThan(2);
  });

  it('respects maxActive cap and boss lock', () => {
    const dir = new SpawnDirector(new Rng(99));
    dir.budget = 40;

    const capped = dir.update(1, {
      time: 120,
      playerX: 1000,
      playerY: 800,
      playerHpRatio: 1,
      recentKillsPerSec: 1,
      activeCount: 140,
      maxActive: 140,
      swarmNight: false,
    });
    expect(capped).toHaveLength(0);

    dir.lockForBoss(5);
    const locked = dir.update(1, {
      time: 185,
      playerX: 1000,
      playerY: 800,
      playerHpRatio: 1,
      recentKillsPerSec: 1,
      activeCount: 0,
      maxActive: 220,
      swarmNight: false,
    });
    expect(locked).toHaveLength(0);
  });
});
