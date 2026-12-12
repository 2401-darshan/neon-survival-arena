import { SAVE_PREFIX } from '../config/constants';
import type { PlatformService } from './PlatformService';

/** Default platform: no portal, saves to localStorage with an in-memory fallback. */
export class NullPlatform implements PlatformService {
  readonly name: string = 'null';
  private readonly memory = new Map<string, string>();

  async init(): Promise<void> {}
  gameLoadingStart(): void {}
  gameLoadingFinished(): void {}
  gameplayStart(): void {}
  gameplayStop(): void {}
  async requestBreak(): Promise<void> {}
  async requestRewarded(): Promise<boolean> {
    return false;
  }
  happyTime(): void {}

  async saveData(key: string, value: string): Promise<void> {
    this.memory.set(key, value);
    try {
      localStorage.setItem(SAVE_PREFIX + key, value);
    } catch {
      // Private mode or storage disabled: memory copy is kept for this session.
    }
  }

  async loadData(key: string): Promise<string | null> {
    try {
      const v = localStorage.getItem(SAVE_PREFIX + key);
      if (v !== null) return v;
    } catch {
      // ignore
    }
    return this.memory.get(key) ?? null;
  }
}
