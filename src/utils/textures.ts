import Phaser from 'phaser';
import { TEXTURE } from '../config/constants';
import { COLOR } from '../config/palette';

type Draw = (g: Phaser.GameObjects.Graphics) => void;

function make(scene: Phaser.Scene, key: string, w: number, h: number, draw: Draw): void {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}

function poly(g: Phaser.GameObjects.Graphics, pts: number[][]): void {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
  g.fillPath();
  g.strokePath();
}

function regularPoly(g: Phaser.GameObjects.Graphics, cx: number, cy: number, r: number, sides: number, rot = 0): void {
  const pts: number[][] = [];
  for (let i = 0; i < sides; i++) {
    const a = rot + (i / sides) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  poly(g, pts);
}

function halo(g: Phaser.GameObjects.Graphics, color: number, cx: number, cy: number, r: number): void {
  for (let i = r; i > 4; i -= 2) {
    g.fillStyle(color, 0.025);
    g.fillCircle(cx, cy, i);
  }
}

/** Every sprite is drawn in code: tiny download, fully original look. Shapes point right (angle 0). */
export function generateTextures(scene: Phaser.Scene): void {
  make(scene, TEXTURE.GlowDot, 64, 64, (g) => {
    for (let i = 16; i > 0; i--) {
      g.fillStyle(0xffffff, 0.035 + (16 - i) * 0.012);
      g.fillCircle(32, 32, i * 2);
    }
  });

  make(scene, TEXTURE.GridTile, 64, 64, (g) => {
    g.lineStyle(2, COLOR.grid, 1);
    g.lineBetween(0, 0, 64, 0);
    g.lineBetween(0, 0, 0, 64);
  });

  // Chassis textures
  make(scene, TEXTURE.Player, 64, 64, (g) => {
    halo(g, COLOR.player, 32, 32, 30);
    g.lineStyle(3, COLOR.player, 1);
    g.fillStyle(COLOR.player, 0.25);
    poly(g, [[54, 32], [14, 11], [24, 32], [14, 53]]);
    g.fillStyle(COLOR.white, 0.95);
    g.fillCircle(31, 32, 3);
  });

  make(scene, TEXTURE.PlayerVanta, 64, 64, (g) => {
    halo(g, COLOR.violet, 32, 32, 30);
    g.lineStyle(3, COLOR.violet, 1);
    g.fillStyle(COLOR.violet, 0.28);
    poly(g, [[56, 32], [12, 16], [22, 32], [12, 48]]);
    g.lineStyle(2, COLOR.player, 0.9);
    g.lineBetween(20, 20, 44, 32);
    g.lineBetween(20, 44, 44, 32);
  });

  make(scene, TEXTURE.PlayerBastion, 64, 64, (g) => {
    halo(g, COLOR.lime, 32, 32, 30);
    g.lineStyle(3.5, COLOR.lime, 1);
    g.fillStyle(COLOR.lime, 0.24);
    regularPoly(g, 32, 32, 21, 6, 0);
    g.lineStyle(2.5, COLOR.white, 0.9);
    g.lineBetween(32, 32, 52, 32);
  });

  // 8 Regular Enemy Silhouettes
  make(scene, TEXTURE.Drifter, 48, 48, (g) => {
    halo(g, COLOR.magenta, 24, 24, 23);
    g.lineStyle(3, COLOR.magenta, 1);
    g.fillStyle(COLOR.magenta, 0.25);
    poly(g, [[41, 24], [8, 7], [8, 41]]);
  });

  make(scene, TEXTURE.Swarmer, 32, 32, (g) => {
    halo(g, COLOR.lime, 16, 16, 14);
    g.lineStyle(2.5, COLOR.lime, 1);
    g.fillStyle(COLOR.lime, 0.55);
    g.fillCircle(16, 16, 7);
    g.strokeCircle(16, 16, 7);
  });

  make(scene, TEXTURE.Brute, 68, 68, (g) => {
    halo(g, COLOR.orange, 34, 34, 32);
    g.lineStyle(3.5, COLOR.orange, 1);
    g.fillStyle(COLOR.orange, 0.25);
    regularPoly(g, 34, 34, 24, 6, 0);
    g.lineStyle(2, COLOR.orange, 0.7);
    regularPoly(g, 34, 34, 13, 6, Math.PI / 6);
  });

  make(scene, TEXTURE.Dasher, 48, 48, (g) => {
    halo(g, COLOR.violet, 24, 24, 22);
    g.lineStyle(3, COLOR.violet, 1);
    g.fillStyle(COLOR.violet, 0.28);
    poly(g, [[44, 24], [24, 8], [6, 24], [24, 40]]);
  });

  make(scene, TEXTURE.Spitter, 48, 48, (g) => {
    halo(g, COLOR.orange, 24, 24, 22);
    g.lineStyle(3.5, COLOR.orange, 1);
    g.strokeCircle(24, 24, 15);
    g.fillStyle(COLOR.danger, 0.7);
    g.fillCircle(31, 24, 5);
  });

  make(scene, TEXTURE.Splitter, 52, 52, (g) => {
    halo(g, COLOR.lime, 26, 26, 24);
    g.lineStyle(3, COLOR.lime, 1);
    g.fillStyle(COLOR.lime, 0.24);
    g.fillRect(10, 10, 32, 32);
    g.strokeRect(10, 10, 32, 32);
    g.lineStyle(2, COLOR.lime, 0.75);
    g.lineBetween(10, 10, 42, 42);
  });

  make(scene, TEXTURE.Bomber, 48, 48, (g) => {
    halo(g, COLOR.danger, 24, 24, 22);
    g.lineStyle(3, COLOR.danger, 1);
    g.fillStyle(COLOR.danger, 0.35);
    g.fillCircle(24, 24, 15);
    g.strokeCircle(24, 24, 15);
    g.fillStyle(COLOR.shard, 0.95);
    g.fillCircle(24, 24, 5);
  });

  make(scene, TEXTURE.Shielder, 56, 56, (g) => {
    halo(g, COLOR.player, 28, 28, 25);
    g.lineStyle(3, COLOR.player, 1);
    g.fillStyle(COLOR.player, 0.22);
    poly(g, [[42, 28], [13, 12], [13, 44]]);
    g.lineStyle(3, COLOR.white, 0.85);
    g.beginPath();
    g.arc(28, 28, 21, -Math.PI / 3, Math.PI / 3, false);
    g.strokePath();
  });

  // Projectiles & Pickups
  make(scene, TEXTURE.Bolt, 28, 12, (g) => {
    g.fillStyle(COLOR.player, 0.3);
    g.fillRoundedRect(0, 0, 28, 12, 6);
    g.fillStyle(COLOR.player, 1);
    g.fillRoundedRect(4, 3, 20, 6, 3);
    g.fillStyle(COLOR.white, 1);
    g.fillRoundedRect(8, 4.5, 14, 3, 1.5);
  });

  make(scene, TEXTURE.EnemyBolt, 20, 20, (g) => {
    halo(g, COLOR.danger, 10, 10, 10);
    g.fillStyle(COLOR.danger, 1);
    g.fillCircle(10, 10, 6);
    g.fillStyle(COLOR.orange, 1);
    g.fillCircle(10, 10, 3);
  });

  make(scene, TEXTURE.Missile, 28, 16, (g) => {
    g.fillStyle(COLOR.shard, 0.35);
    g.fillRoundedRect(0, 2, 28, 12, 5);
    g.lineStyle(2, COLOR.shard, 1);
    g.fillStyle(COLOR.shard, 0.75);
    poly(g, [[26, 8], [8, 2], [11, 8], [8, 14]]);
  });

  make(scene, TEXTURE.Mine, 32, 32, (g) => {
    halo(g, COLOR.orange, 16, 16, 15);
    g.lineStyle(2.5, COLOR.orange, 1);
    g.fillStyle(COLOR.orange, 0.3);
    regularPoly(g, 16, 16, 10, 4, Math.PI / 4);
    g.fillStyle(COLOR.danger, 1);
    g.fillCircle(16, 16, 3.5);
  });

  make(scene, TEXTURE.Spark, 8, 8, (g) => {
    g.fillStyle(0xffffff, 0.4);
    g.fillCircle(4, 4, 4);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(4, 4, 2.5);
  });

  make(scene, TEXTURE.XpShard, 22, 22, (g) => {
    halo(g, COLOR.shard, 11, 11, 10);
    g.lineStyle(2, COLOR.shard, 1);
    g.fillStyle(COLOR.shard, 0.75);
    poly(g, [[11, 3], [17, 11], [11, 19], [5, 11]]);
    g.fillStyle(COLOR.white, 0.9);
    g.fillCircle(11, 11, 2);
  });

  make(scene, TEXTURE.OrbitBlade, 36, 18, (g) => {
    halo(g, COLOR.lime, 18, 9, 10);
    g.lineStyle(2, COLOR.lime, 1);
    g.fillStyle(COLOR.lime, 0.45);
    poly(g, [[33, 9], [14, 2], [3, 9], [14, 16]]);
    g.fillStyle(COLOR.white, 0.95);
    poly(g, [[29, 9], [15, 6], [8, 9], [15, 12]]);
  });

  make(scene, TEXTURE.RepairNode, 34, 34, (g) => {
    halo(g, COLOR.lime, 17, 17, 16);
    g.lineStyle(2.5, COLOR.lime, 1);
    g.fillStyle(COLOR.lime, 0.22);
    g.fillCircle(17, 17, 12);
    g.strokeCircle(17, 17, 12);
    g.fillStyle(COLOR.white, 0.95);
    g.fillRect(15, 10, 4, 14);
    g.fillRect(10, 15, 14, 4);
  });

  make(scene, TEXTURE.CoreChest, 42, 42, (g) => {
    halo(g, COLOR.gold, 21, 21, 20);
    g.lineStyle(3, COLOR.gold, 1);
    g.fillStyle(COLOR.gold, 0.28);
    regularPoly(g, 21, 21, 15, 4, 0);
    g.fillStyle(COLOR.white, 0.95);
    regularPoly(g, 21, 21, 6, 4, 0);
  });

  // 4 Bosses
  make(scene, TEXTURE.BossWarden, 112, 112, (g) => {
    halo(g, COLOR.magenta, 56, 56, 52);
    g.lineStyle(4, COLOR.magenta, 1);
    g.fillStyle(COLOR.magenta, 0.22);
    g.strokeCircle(56, 56, 42);
    g.fillCircle(56, 56, 28);
    g.strokeCircle(56, 56, 28);
    g.lineStyle(3, COLOR.white, 0.9);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      g.lineBetween(56 + Math.cos(a) * 28, 56 + Math.sin(a) * 28, 56 + Math.cos(a) * 48, 56 + Math.sin(a) * 48);
    }
    g.fillStyle(COLOR.white, 0.95);
    g.fillCircle(56, 56, 8);
  });

  make(scene, TEXTURE.BossWeaver, 112, 112, (g) => {
    halo(g, COLOR.violet, 56, 56, 50);
    g.lineStyle(4, COLOR.violet, 1);
    g.fillStyle(COLOR.violet, 0.25);
    regularPoly(g, 56, 56, 28, 4, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.lineBetween(56 + Math.cos(a) * 20, 56 + Math.sin(a) * 20, 56 + Math.cos(a) * 48, 56 + Math.sin(a) * 48);
    }
    g.fillStyle(COLOR.danger, 0.95);
    g.fillCircle(56, 56, 7);
  });

  make(scene, TEXTURE.BossColossus, 132, 132, (g) => {
    halo(g, COLOR.orange, 66, 66, 60);
    g.lineStyle(5, COLOR.orange, 1);
    g.fillStyle(COLOR.orange, 0.25);
    regularPoly(g, 66, 66, 52, 6, 0);
    g.lineStyle(3, COLOR.shard, 0.85);
    regularPoly(g, 66, 66, 28, 6, Math.PI / 6);
    g.fillStyle(COLOR.white, 0.95);
    g.fillCircle(66, 66, 10);
  });

  make(scene, TEXTURE.BossOvermind, 132, 132, (g) => {
    halo(g, COLOR.gold, 66, 66, 62);
    g.lineStyle(4, COLOR.gold, 1);
    g.fillStyle(COLOR.magenta, 0.25);
    regularPoly(g, 66, 66, 50, 8, 0);
    g.lineStyle(3, COLOR.player, 0.95);
    regularPoly(g, 66, 66, 34, 4, Math.PI / 4);
    g.fillStyle(COLOR.white, 1);
    g.fillCircle(66, 66, 11);
  });
}
