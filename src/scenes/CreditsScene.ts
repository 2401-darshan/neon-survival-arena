import Phaser from 'phaser';
import { FONT, SCENE } from '../config/constants';
import { COLOR, CSS } from '../config/palette';
import { Services } from '../core/Services';
import { EN } from '../i18n/en';
import { Button } from '../ui/components/Button';
import { drawGrid } from '../utils/draw';

export class CreditsScene extends Phaser.Scene {
  constructor() {
    super(SCENE.Credits);
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLOR.bg);
    drawGrid(this);
    const w = this.scale.width;
    const h = this.scale.height;
    const cx = w / 2;

    this.add
      .text(cx, 120, 'CREDITS', { fontFamily: FONT, fontSize: '60px', fontStyle: 'bold', color: CSS.player })
      .setOrigin(0.5);

    EN.creditsLines.forEach((line, idx) => {
      this.add
        .text(cx, 240 + idx * 54, line, {
          fontFamily: FONT,
          fontSize: idx === 0 ? '30px' : '22px',
          fontStyle: idx === 0 ? 'bold' : 'normal',
          color: idx === 0 ? CSS.magenta : CSS.text,
        })
        .setOrigin(0.5);
    });

    new Button(
      this,
      cx,
      h - 100,
      EN.back,
      () => {
        Services.get('audio').play('click');
        this.scene.start(SCENE.Menu);
      },
      240,
      64,
    );

    this.input.keyboard?.once('keydown-ESC', () => this.scene.start(SCENE.Menu));
    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
    });
  }

  private onResize(): void {
    if (this.scene.isActive()) this.scene.restart();
  }
}
