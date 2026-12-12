import Phaser from 'phaser';
import { SCENE } from '../config/constants';
import { Services } from '../core/Services';

/** Loads only what is needed to show a loading bar, then hands over to Preload. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE.Boot);
  }

  create(): void {
    Services.get('platform').gameLoadingStart();
    this.scene.start(SCENE.Preload);
  }
}
