import Phaser from 'phaser';
import { FONT } from '../config/constants';
import { CSS } from '../config/palette';
import { Pool } from '../core/Pool';

interface ActiveNum {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

/** Pooled floating damage numbers. Zero allocations per hit after pool warm-up. */
export class DamageNumbers {
  private readonly pool: Pool<Phaser.GameObjects.Text>;
  private readonly active: ActiveNum[] = [];
  enabled = true;
  maxActive = 55;

  constructor(scene: Phaser.Scene) {
    this.pool = new Pool<Phaser.GameObjects.Text>(
      () =>
        scene.add
          .text(0, 0, '', {
            fontFamily: FONT,
            fontSize: '18px',
            fontStyle: 'bold',
            color: CSS.text,
            stroke: '#07080f',
            strokeThickness: 3,
          })
          .setOrigin(0.5)
          .setDepth(35)
          .setActive(false)
          .setVisible(false),
      (t) => t.setActive(false).setVisible(false),
      28,
    );
  }

  spawn(x: number, y: number, amount: number, crit: boolean): void {
    if (!this.enabled || amount <= 0 || this.active.length >= this.maxActive) return;
    const t = this.pool.acquire();
    t.setPosition(x + (Math.random() - 0.5) * 16, y - 10);
    t.setText(crit ? `${amount}!` : String(amount));
    t.setColor(crit ? CSS.gold : CSS.text);
    t.setScale(crit ? 1.3 : 1);
    t.setAlpha(1).setActive(true).setVisible(true);
    this.active.push({ text: t, vy: crit ? -64 : -48, life: 0.45, maxLife: 0.45 });
  }

  update(dt: number): void {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const a = this.active[i];
      a.life -= dt;
      if (a.life <= 0) {
        this.pool.release(a.text);
        this.active.splice(i, 1);
        continue;
      }
      a.text.y += a.vy * dt;
      a.text.setAlpha(a.life / a.maxLife);
    }
  }

  destroy(): void {
    for (const a of this.active) this.pool.release(a.text);
    this.active.length = 0;
  }
}
