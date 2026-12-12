/**
 * All portal or host hooks live behind this interface so gameplay code never
 * depends on a specific SDK. Portal adapters can be added as separate files.
 */
export interface PlatformService {
  readonly name: string;
  init(): Promise<void>;
  gameLoadingStart(): void;
  gameLoadingFinished(): void;
  gameplayStart(): void;
  gameplayStop(): void;
  /** A natural pause point between runs. Resolves when the game may continue. */
  requestBreak(): Promise<void>;
  /** Optional rewarded bonus hook. Resolves true if granted. */
  requestRewarded(): Promise<boolean>;
  /** Celebratory moment hook (new best, boss defeat). */
  happyTime(): void;
  saveData(key: string, value: string): Promise<void>;
  loadData(key: string): Promise<string | null>;
}
