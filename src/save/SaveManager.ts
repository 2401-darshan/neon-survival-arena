import type { PlatformService } from '../platform/PlatformService';
import {
  SAVE_KEY,
  SAVE_VERSION,
  createDefaultSave,
  createDefaultSettings,
  type ChassisId,
  type HangarUpgradeId,
  type ModifierId,
  type SaveData,
} from './schema';

export interface RunSummary {
  score: number;
  timeSeconds: number;
  kills: number;
  bossesDefeated: string[];
  coresEarned: number;
}

export interface RunSaveResult {
  newBestScore: boolean;
  newBestTime: boolean;
  newlyUnlockedAchievements: string[];
}

/** Handles versioned save loading, migration, and atomic updates through PlatformService. */
export class SaveManager {
  data: SaveData = createDefaultSave();

  constructor(private readonly platform: PlatformService) {}

  async load(): Promise<SaveData> {
    const raw = await this.platform.loadData(SAVE_KEY);
    if (!raw) {
      this.data = createDefaultSave();
      return this.data;
    }
    try {
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      this.data = migrateSave(parsed);
    } catch {
      this.data = createDefaultSave();
    }
    return this.data;
  }

  async save(): Promise<void> {
    await this.platform.saveData(SAVE_KEY, JSON.stringify(this.data));
  }

  recordRun(summary: RunSummary): RunSaveResult {
    const d = this.data;
    const newBestScore = summary.score > d.bestScore;
    const newBestTime = summary.timeSeconds > d.bestTime;
    if (newBestScore) d.bestScore = summary.score;
    if (newBestTime) d.bestTime = summary.timeSeconds;
    d.totalKills += summary.kills;
    d.runsPlayed++;
    d.bossesDefeated += summary.bossesDefeated.length;
    for (const bossId of summary.bossesDefeated) {
      d.firstKills[bossId] = true;
    }
    d.cores += summary.coresEarned;

    const newlyUnlockedAchievements = this.evaluateAchievements(summary);
    void this.save();
    return { newBestScore, newBestTime, newlyUnlockedAchievements };
  }

  hasDefeatedAnyBoss(): boolean {
    return this.data.bossesDefeated > 0;
  }

  toggleModifier(id: ModifierId): void {
    if (!this.hasDefeatedAnyBoss()) return;
    const idx = this.data.activeModifiers.indexOf(id);
    if (idx >= 0) this.data.activeModifiers.splice(idx, 1);
    else this.data.activeModifiers.push(id);
    void this.save();
  }

  getHangarTier(id: HangarUpgradeId): number {
    return this.data.hangarTiers[id] ?? 0;
  }

  buyHangarUpgrade(id: HangarUpgradeId, cost: number, maxTier: number): boolean {
    const current = this.getHangarTier(id);
    if (current >= maxTier || this.data.cores < cost) return false;
    this.data.cores -= cost;
    this.data.hangarTiers[id] = current + 1;
    void this.save();
    return true;
  }

  unlockOrSelectChassis(id: ChassisId, cost: number): boolean {
    if (this.data.unlockedChassis.includes(id)) {
      this.data.selectedChassis = id;
      void this.save();
      return true;
    }
    if (this.data.cores < cost) return false;
    this.data.cores -= cost;
    this.data.unlockedChassis.push(id);
    this.data.selectedChassis = id;
    void this.save();
    return true;
  }

  private evaluateAchievements(summary: RunSummary): string[] {
    const unlocked: string[] = [];
    const grant = (id: string, cond: boolean) => {
      if (cond && !this.data.achievements.includes(id)) {
        this.data.achievements.push(id);
        unlocked.push(id);
      }
    };
    grant('first-blood', this.data.totalKills >= 100);
    grant('survivor-5m', summary.timeSeconds >= 300 || this.data.bestTime >= 300);
    grant('warden-slayer', Boolean(this.data.firstKills['warden']));
    grant('overmind-slayer', Boolean(this.data.firstKills['overmind']));
    grant('high-roller', this.data.bestScore >= 15000);
    return unlocked;
  }
}

export function migrateSave(raw: Partial<SaveData> | null | undefined): SaveData {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object') return base;

  const settings = { ...createDefaultSettings(), ...(raw.settings ?? {}) };
  const hangarTiers = { ...base.hangarTiers, ...(raw.hangarTiers ?? {}) };

  const migrated: SaveData = {
    ...base,
    ...raw,
    version: SAVE_VERSION,
    hangarTiers,
    settings,
    firstKills: { ...(raw.firstKills ?? {}) },
    unlockedChassis: Array.isArray(raw.unlockedChassis) && raw.unlockedChassis.length > 0
      ? [...new Set(raw.unlockedChassis)]
      : ['halo-7'],
    activeModifiers: Array.isArray(raw.activeModifiers) ? [...raw.activeModifiers] : [],
    achievements: Array.isArray(raw.achievements) ? [...raw.achievements] : [],
  };

  if (!migrated.unlockedChassis.includes(migrated.selectedChassis)) {
    migrated.selectedChassis = 'halo-7';
  }
  return migrated;
}
