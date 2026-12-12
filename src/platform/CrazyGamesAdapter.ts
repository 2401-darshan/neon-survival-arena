import { NullPlatform } from './NullPlatform';

interface CrazyGamesSdk {
  init?: () => Promise<void>;
  game?: {
    sdkGameLoadingStart?: () => void;
    sdkGameLoadingStop?: () => void;
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happytime?: () => void;
  };
}

/**
 * Optional CrazyGames SDK v3 adapter stub.
 * Swap NullPlatform in main.ts at build time when targeting CrazyGames.
 */
export class CrazyGamesAdapter extends NullPlatform {
  override readonly name = 'crazygames';

  private get sdk(): CrazyGamesSdk | undefined {
    return (window as unknown as { CrazyGames?: { SDK?: CrazyGamesSdk } }).CrazyGames?.SDK;
  }

  override async init(): Promise<void> {
    await this.sdk?.init?.().catch(() => {});
  }

  override gameLoadingStart(): void {
    this.sdk?.game?.sdkGameLoadingStart?.();
  }

  override gameLoadingFinished(): void {
    this.sdk?.game?.sdkGameLoadingStop?.();
  }

  override gameplayStart(): void {
    this.sdk?.game?.gameplayStart?.();
  }

  override gameplayStop(): void {
    this.sdk?.game?.gameplayStop?.();
  }

  override happyTime(): void {
    this.sdk?.game?.happytime?.();
  }
}
