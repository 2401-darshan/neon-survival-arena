import Phaser from 'phaser';
import { TEXTURE } from '../config/constants';
import { COLOR } from '../config/palette';

interface Ring {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: number;
  life: number;
  maxLife: number;
}

/** Central particle bursts, dash trail, and expanding neon rings. */
export class ParticlePresets {
  private readonly sparks: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly ringGfx: Phaser.GameObjects.Graphics;
  private readonly rings: Ring[] = [];
  qualityLow = false;
  reducedFlash = false;

  constructor(scene: Phaser.Scene) {
    this.sparks = scene.add
      .particles(0, 0, TEXTURE.Spark, {
        speed: { min: 65, max: 260 },
        lifespan: { min: 180, max: 400 },
        scale: { start: 1.25, end: 0 },
        alpha: { start: 1, end: 0 },
        blendMode: 'ADD',
        emitting: false,
      })
      .setDepth(26);
    this.ringGfx = scene.add.graphics().setDepth(24).setBlendMode(Phaser.BlendModes.ADD);
  }

  burst(x: number, y: number, color: number, count: number): void {
    const n = this.qualityLow ? Math.max(2, Math.floor(count * 0.45)) : count;
    this.sparks.setParticleTint(color);
    this.sparks.explode(n, x, y);
  }

  dashTrail(x: number, y: number, color: number): void {
    this.sparks.setParticleTint(color);
    this.sparks.explode(this.qualityLow ? 3 : 7, x, y);
  }

  ring(x: number, y: number, color: number, maxR = 140, duration = 0.35): void {
    if (this.reducedFlash && color === COLOR.white) return;
    this.rings.push({ x, y, r: 10, maxR, color, life: duration, maxLife: duration });
  }

  update(dt: number): void {
    this.ringGfx.clear();
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const p = 1 - r.life / r.maxLife;
      const rad = 12 + (r.maxR - 12) * p;
      const alpha = (1 - p) * (this.reducedFlash ? 0.45 : 0.85);
      this.ringGfx.lineStyle(4 * (1 - p * 0.5), r.color, alpha);
      this.ringGfx.strokeCircle(r.x, r.y, rad);
    }
  }

  destroy(): void {
    this.sparks.destroy();
    this.ringGfx.destroy();
    this.rings.length = 0;
  }
}
