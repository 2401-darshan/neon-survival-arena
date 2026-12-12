import Phaser from 'phaser';
import { TEXTURE } from '../config/constants';

export class XpShard extends Phaser.GameObjects.Image {
  value = 1;
  magnetized = false;
  speed = 0;
  vx = 0;
  vy = 0;
  alive = false;
  listIndex = -1;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0, TEXTURE.XpShard);
    scene.add.existing(this);
    this.setActive(false).setVisible(false).setDepth(8).setBlendMode(Phaser.BlendModes.ADD);
  }

  init(x: number, y: number, value: number, vx: number, vy: number): this {
    this.setPosition(x, y).setActive(true).setVisible(true);
    this.value = value;
    this.magnetized = false;
    this.speed = 0;
    this.vx = vx;
    this.vy = vy;
    this.alive = true;
    this.setScale(value >= 5 ? 1.35 : 1);
    return this;
  }

  release(): void {
    this.alive = false;
    this.setActive(false).setVisible(false);
  }
}
