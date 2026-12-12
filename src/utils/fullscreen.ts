import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';

export function isMobileDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)) return true;
  return Boolean(window.matchMedia?.('(pointer: coarse)').matches);
}

/**
 * Returns a logical game width matching the mobile landscape aspect ratio
 * so the canvas fills edge-to-edge without sidebars or distortion.
 */
export function computeTargetGameWidth(): number {
  if (typeof window === 'undefined' || !isMobileDevice()) return GAME_WIDTH;
  if (window.innerWidth <= window.innerHeight || window.innerHeight <= 0) return GAME_WIDTH;
  const aspect = window.innerWidth / window.innerHeight;
  return Math.min(2200, Math.max(GAME_WIDTH, Math.round(GAME_HEIGHT * aspect)));
}

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as Document & { webkitFullscreenEnabled?: boolean };
  const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
  return Boolean(doc.fullscreenEnabled || doc.webkitFullscreenEnabled || el.requestFullscreen || el.webkitRequestFullscreen);
}

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
}

async function lockLandscape(): Promise<void> {
  try {
    const orientation = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> };
    await orientation?.lock?.('landscape');
  } catch {
    // Some mobile browsers (e.g. iOS Safari) disallow programmatic orientation lock.
  }
}

export async function enterFullscreenLandscape(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  try {
    if (!isFullscreenActive()) {
      if (el.requestFullscreen) {
        await el.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
      } else if (el.webkitRequestFullscreen) {
        await Promise.resolve(el.webkitRequestFullscreen());
      } else {
        return false;
      }
    }
    await lockLandscape();
    return true;
  } catch {
    return false;
  }
}

export async function toggleFullscreen(): Promise<'entered' | 'exited' | 'unsupported'> {
  if (typeof document === 'undefined') return 'unsupported';
  const doc = document as Document & { webkitExitFullscreen?: () => Promise<void> | void };

  if (isFullscreenActive()) {
    try {
      if (document.exitFullscreen) await document.exitFullscreen();
      else if (doc.webkitExitFullscreen) await Promise.resolve(doc.webkitExitFullscreen());
    } catch {
      // ignore exit failure
    }
    return 'exited';
  }

  const ok = await enterFullscreenLandscape();
  return ok ? 'entered' : 'unsupported';
}
