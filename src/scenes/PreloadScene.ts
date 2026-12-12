import Phaser from 'phaser';
import { SCENE } from '../config/constants';
import { COLOR } from '../config/palette';
import { Services } from '../core/Services';
import { generateTextures } from '../utils/textures';

/**
 * Loads real assets (atlas, audio arrive in later milestones) and generates
 * procedural textures so the game stays tiny and fully original.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENE.Preload);
  }

  preload(): void {
    const w = 420;
    const sw = this.scale.width;
    const sh = this.scale.height;
    const x = (sw - w) / 2;
    const y = sh / 2;
    const track = this.add.rectangle(sw / 2, y, w, 8, 0x12182b).setOrigin(0.5);
    const bar = this.add.rectangle(x, y, 0, 8, COLOR.player).setOrigin(0, 0.5);
    this.load.on('progress', (p: number) => (bar.width = w * p));
    this.events.once('shutdown', () => track.destroy());
  }

  create(): void {
    generateTextures(this);
    Services.get('platform').gameLoadingFinished();
    this.scene.launch(SCENE.Debug);
    this.scene.start(SCENE.Menu);
  }
}
