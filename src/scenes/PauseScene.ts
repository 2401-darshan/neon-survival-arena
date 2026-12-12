import Phaser from 'phaser';
import { FONT, SCENE } from '../config/constants';
import { CSS } from '../config/palette';
import { Services } from '../core/Services';
import { EN } from '../i18n/en';
import { Button } from '../ui/components/Button';
import { isFullscreenActive, isFullscreenSupported, isMobileDevice, toggleFullscreen } from '../utils/fullscreen';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super(SCENE.Pause);
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const cx = w / 2;
    const audio = Services.get('audio');
    audio.setDucked(true);
    Services.get('music').setPaused(true);

    const showFs = isMobileDevice() && isFullscreenSupported();

    this.add.rectangle(cx, h / 2, w, h, 0x000000, 0.68).setInteractive();
    this.add
      .text(cx, showFs ? 160 : 200, EN.paused, { fontFamily: FONT, fontSize: '80px', fontStyle: 'bold', color: CSS.player })
      .setOrigin(0.5);
    new Button(this, cx, showFs ? 290 : 350, EN.resume, () => this.resume());
    new Button(this, cx, showFs ? 386 : 446, 'RESTART', () => this.restart());
    if (showFs) {
      let fsBtn: Button;
      const rebuildFs = () => {
        fsBtn?.destroy();
        fsBtn = new Button(this, cx, 482, isFullscreenActive() ? 'EXIT FULLSCREEN' : 'FULLSCREEN', () => {
          audio.play('click');
          void toggleFullscreen().then(() => rebuildFs());
        });
      };
      rebuildFs();
    }
    new Button(this, cx, showFs ? 578 : 542, EN.quit, () => this.quit());

    this.input.keyboard?.once('keydown-ESC', () => this.resume());
    this.input.keyboard?.once('keydown-P', () => this.resume());

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      audio.setDucked(false);
      Services.get('music').setPaused(false);
    });
  }

  private resume(): void {
    Services.get('audio').play('click');
    this.scene.resume(SCENE.Game);
    this.scene.stop();
  }

  private restart(): void {
    Services.get('audio').play('click');
    this.scene.stop(SCENE.Game);
    this.scene.start(SCENE.Game);
  }

  private quit(): void {
    Services.get('audio').play('click');
    this.scene.stop(SCENE.Game);
    this.scene.start(SCENE.Menu);
  }
}
