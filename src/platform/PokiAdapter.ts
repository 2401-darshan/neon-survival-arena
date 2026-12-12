import { NullPlatform } from './NullPlatform';

/**
 * Optional Poki SDK adapter stub.
 * Swap NullPlatform in main.ts at build time when targeting Poki.
 */
export class PokiAdapter extends NullPlatform {
  override readonly name = 'poki';

  private get poki(): Record<string, (...args: unknown[]) => unknown> | undefined {
    const w = window as unknown as { PokiSDK?: Record<string, (...args: unknown[]) => unknown> };
    return w.PokiSDK;
  }

  override async init(): Promise<void> {
    const fn = this.poki?.init;
    if (fn) await Promise.resolve(fn()).catch(() => {});
  }

  override gameLoadingFinished(): void {
    this.poki?.gameLoadingFinished?.();
  }

  override gameplayStart(): void {
    this.poki?.gameplayStart?.();
  }

  override gameplayStop(): void {
    this.poki?.gameplayStop?.();
  }

  override async requestBreak(): Promise<void> {
    const fn = this.poki?.commercialBreak;
    if (fn) await Promise.resolve(fn()).catch(() => {});
  }

  override async requestRewarded(): Promise<boolean> {
    const fn = this.poki?.rewardedBreak;
    if (!fn) return false;
    try {
      return Boolean(await Promise.resolve(fn()));
    } catch {
      return false;
    }
  }
}
