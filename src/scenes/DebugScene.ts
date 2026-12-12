import Phaser from 'phaser';
import { SCENE } from '../config/constants';

/** Always-on-top overlay. F3 toggles it. Visible by default in dev builds only. */
export class DebugScene extends Phaser.Scene {
  private text!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENE.Debug);
  }

  create(): void {
    this.text = this.add
      .text(8, 6, '', { fontFamily: 'monospace', fontSize: '16px', color: '#9dffb0' })
      .setDepth(1000)
      .setVisible(import.meta.env.DEV);
    this.input.keyboard?.on('keydown-F3', () => this.text.setVisible(!this.text.visible));
  }

  override update(): void {
    if (!this.text.visible) return;
    const fps = Math.round(this.game.loop.actualFps);
    const renderer = this.game.renderer.type === Phaser.WEBGL ? 'WebGL' : 'Canvas';
    const info = (this.registry.get('debugInfo') as string | undefined) ?? '';
    this.text.setText(`${fps} FPS  ${renderer}  ${info}`);
  }
}
