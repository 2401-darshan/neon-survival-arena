import Phaser from 'phaser';
import { COLOR } from '../config/palette';

/** Draws the neon grid backdrop across the current scene viewport. */
export function drawGrid(scene: Phaser.Scene, cell = 64): Phaser.GameObjects.Graphics {
  const w = scene.scale.width;
  const h = scene.scale.height;
  const g = scene.add.graphics();
  g.lineStyle(1, COLOR.grid, 1);
  for (let x = 0; x <= w; x += cell) g.lineBetween(x, 0, x, h);
  for (let y = 0; y <= h; y += cell) g.lineBetween(0, y, w, y);
  return g;
}
