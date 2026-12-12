import Phaser from 'phaser';
import { TEXTURE } from '../config/constants';

export type PickupKind = 'repair' | 'chest';

export class Pickup extends Phaser.GameObjects.Image {
  kind: PickupKind = 'repair';
  magnetized = false;
  speed = 0;
  alive = false;
  listIndex = -1;
  private age = 0;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0, TEXTURE.RepairNode);
    scene.add.existing(this);
    this.setActive(false).setVisible(false).setDepth(12).setBlendMode(Phaser.BlendModes.ADD);
  }

  init(kind: PickupKind, x: number, y: number): this {
    this.kind = kind;
    this.setTexture(kind === 'chest' ? TEXTURE.CoreChest : TEXTURE.RepairNode);
    this.setPosition(x, y).setActive(true).setVisible(true).setScale(1);
    this.magnetized = false;
    this.speed = 0;
    this.age = 0;
    this.alive = true;
    return this;
  }

  tick(dt: number): void {
    this.age += dt;
    const pulse = 1 + Math.sin(this.age * 5) * 0.09;
    this.setScale(pulse);
  }

  release(): void {
    this.alive = false;
    this.setActive(false).setVisible(false);
  }
}
