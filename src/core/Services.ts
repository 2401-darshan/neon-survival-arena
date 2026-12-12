import type { AudioManager } from '../audio/AudioManager';
import type { MusicDirector } from '../audio/MusicDirector';
import type { PlatformService } from '../platform/PlatformService';
import type { SaveManager } from '../save/SaveManager';
import type { EventBus } from './EventBus';

export interface ServiceMap {
  bus: EventBus;
  platform: PlatformService;
  save: SaveManager;
  audio: AudioManager;
  music: MusicDirector;
}

const registry: Partial<ServiceMap> = {};

/** Minimal service locator for cross-cutting services. */
export const Services = {
  register<K extends keyof ServiceMap>(key: K, instance: ServiceMap[K]): void {
    registry[key] = instance;
  },
  get<K extends keyof ServiceMap>(key: K): ServiceMap[K] {
    const s = registry[key];
    if (!s) throw new Error(`Service "${key}" has not been registered`);
    return s as ServiceMap[K];
  },
};
