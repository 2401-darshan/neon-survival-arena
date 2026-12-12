import type Phaser from 'phaser';
import type { AudioManager } from '../audio/AudioManager';
import { GAME_HEIGHT } from '../config/constants';
import type { EventBus } from '../core/EventBus';
import {
  computeTargetGameWidth,
  enterFullscreenLandscape,
  isFullscreenSupported,
  isMobileDevice,
} from './fullscreen';

/**
 * Enforces landscape-only gameplay on mobile devices and expands logical width
 * to match the full edge-to-edge landscape aspect ratio.
 */
export function setupMobileOrientationGuard(
  game: Phaser.Game,
  bus: EventBus,
  audio: AudioManager,
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!isMobileDevice()) return;

  const overlay = document.getElementById('rotate-overlay');
  const fsBtn = document.getElementById('rotate-fs-btn');

  if (fsBtn) {
    if (!isFullscreenSupported()) {
      fsBtn.style.display = 'none';
    } else {
      fsBtn.addEventListener('click', () => {
        audio.unlock();
        void enterFullscreenLandscape().then(() => evaluate());
      });
    }
  }

  let wasPortrait = false;
  const evaluate = () => {
    const portrait = window.innerHeight > window.innerWidth;
    if (overlay) overlay.style.display = portrait ? 'flex' : 'none';
    if (portrait !== wasPortrait) {
      wasPortrait = portrait;
      audio.setVisibilityMuted(portrait);
      bus.emit('app:orientation', { portrait });
    }
    if (!portrait) {
      const targetW = computeTargetGameWidth();
      if (Math.abs(game.scale.width - targetW) > 2) {
        game.scale.setGameSize(targetW, GAME_HEIGHT);
      }
    }
  };

  evaluate();
  window.addEventListener('resize', evaluate, { passive: true });
  window.addEventListener('orientationchange', evaluate, { passive: true });
  document.addEventListener('fullscreenchange', evaluate, { passive: true });
}
