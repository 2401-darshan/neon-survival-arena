import Phaser from 'phaser';
import { COLOR, CSS } from '../../config/palette';
import { FONT } from '../../config/constants';

/** Reusable neon button. Works with mouse, touch and (via the scene) keyboard. */
export class Button extends Phaser.GameObjects.Container {
  private readonly bg: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    text: string,
    private readonly onClick: () => void,
    private readonly btnW = 300,
    private readonly btnH = 76,
    fontSize?: number,
    private readonly cornerRadius = 16,
  ) {
    super(scene, x, y);
    const size = fontSize ?? Math.min(30, Math.max(15, Math.round(this.btnH * 0.4)));
    this.bg = scene.add.graphics();
    this.label = scene.add
      .text(0, 0, text, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: 'bold', color: CSS.player })
      .setOrigin(0.5);

    const maxTextW = Math.max(20, this.btnW - 18);
    if (this.label.width > maxTextW) {
      this.label.setScale(maxTextW / this.label.width);
    }

    this.add([this.bg, this.label]);
    this.setSize(this.btnW, this.btnH);
    this.draw(false);

    this.setInteractive({ useHandCursor: true })
      .on('pointerover', () => this.hover(true))
      .on('pointerout', () => this.hover(false))
      .on('pointerdown', () => this.setScale(0.97))
      .on('pointerup', () => {
        this.setScale(1.04);
        this.onClick();
      });

    scene.add.existing(this);
  }

  private hover(on: boolean): void {
    this.draw(on);
    this.scene.tweens.add({ targets: this, scale: on ? 1.04 : 1, duration: 110 });
  }

  private draw(active: boolean): void {
    const w = this.btnW;
    const h = this.btnH;
    const r = Math.min(this.cornerRadius, h / 2);
    this.bg.clear();
    this.bg.fillStyle(active ? 0x0b2a36 : 0x0a1220, 0.92);
    this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, r);
    this.bg.lineStyle(active ? 4 : 3, COLOR.player, active ? 1 : 0.8);
    this.bg.strokeRoundedRect(-w / 2, -h / 2, w, h, r);
  }
}
