import Phaser from 'phaser';
import { AudioManager } from './audio/AudioManager';
import { MusicDirector } from './audio/MusicDirector';
import { gameConfig } from './config/gameConfig';
import { createEventBus } from './core/EventBus';
import { Services } from './core/Services';
import { NullPlatform } from './platform/NullPlatform';
import { SaveManager } from './save/SaveManager';
import { computeTargetGameWidth } from './utils/fullscreen';
import { setupMobileOrientationGuard } from './utils/orientation';

async function bootstrap(): Promise<void> {
  const bus = createEventBus();
  const platform = new NullPlatform();
  await platform.init();

  const save = new SaveManager(platform);
  await save.load();

  const audio = new AudioManager(save.data.settings);
  const music = new MusicDirector(audio);

  Services.register('bus', bus);
  Services.register('platform', platform);
  Services.register('save', save);
  Services.register('audio', audio);
  Services.register('music', music);

  const initialWidth = computeTargetGameWidth();
  const game = new Phaser.Game({ ...gameConfig, width: initialWidth });
  setupMobileOrientationGuard(game, bus, audio);

  // Unlock Web Audio on first user gesture anywhere on the page (handles iOS/Android Safari reliably).
  const tryUnlock = () => {
    if (audio.unlock()) {
      window.removeEventListener('pointerdown', tryUnlock);
      window.removeEventListener('pointerup', tryUnlock);
      window.removeEventListener('touchend', tryUnlock);
      window.removeEventListener('keydown', tryUnlock);
    }
  };
  window.addEventListener('pointerdown', tryUnlock, { passive: true });
  window.addEventListener('pointerup', tryUnlock, { passive: true });
  window.addEventListener('touchend', tryUnlock, { passive: true });
  window.addEventListener('keydown', tryUnlock, { passive: true });

  // Drive adaptive synth music globally across all scenes.
  game.events.on(Phaser.Core.Events.STEP, (_time: number, delta: number) => {
    music.update(delta / 1000);
  });

  game.events.on(Phaser.Core.Events.HIDDEN, () => {
    audio.setVisibilityMuted(true);
    bus.emit('app:visibility', { visible: false });
  });
  game.events.on(Phaser.Core.Events.VISIBLE, () => {
    audio.setVisibilityMuted(false);
    bus.emit('app:visibility', { visible: true });
  });
}

void bootstrap();
