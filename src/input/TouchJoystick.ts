import Phaser from 'phaser';
import type { JoystickState } from '../core/RunState';
import type { JoystickSide } from '../save/schema';

const DEAD_ZONE = 0.12;

/** Floating joystick: appears wherever the thumb lands in the configured screen side. */
export class TouchJoystick {
  readonly vector = { x: 0, y: 0 };
  private pointerId = -1;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly state: JoystickState,
    private readonly onFirstTouch: () => void,
    private side: JoystickSide = 'left',
  ) {
    scene.input.on('pointerdown', this.down, this);
    scene.input.on('pointermove', this.move, this);
    scene.input.on('pointerup', this.up, this);
    scene.input.on('pointerupoutside', this.up, this);
    scene.input.on('gameout', this.release, this);
  }

  setSide(side: JoystickSide): void {
    this.side = side;
  }

  private inZone(x: number): boolean {
    const w = this.scene.scale.width;
    return this.side === 'left' ? x <= w * 0.6 : x >= w * 0.4;
  }

  private down(p: Phaser.Input.Pointer): void {
    if (!p.wasTouch) return;
    this.onFirstTouch();
    if (this.state.active || !this.inZone(p.x)) return;
    this.pointerId = p.id;
    const s = this.state;
    s.active = true;
    s.baseX = s.knobX = p.x;
    s.baseY = s.knobY = p.y;
    this.vector.x = this.vector.y = 0;
  }

  private move(p: Phaser.Input.Pointer): void {
    if (!this.state.active || p.id !== this.pointerId) return;
    const s = this.state;
    let dx = p.x - s.baseX;
    let dy = p.y - s.baseY;
    const dist = Math.hypot(dx, dy);
    if (dist > s.radius) {
      dx = (dx / dist) * s.radius;
      dy = (dy / dist) * s.radius;
    }
    s.knobX = s.baseX + dx;
    s.knobY = s.baseY + dy;
    const mag = Math.min(1, Math.hypot(dx, dy) / s.radius);
    if (mag < DEAD_ZONE) {
      this.vector.x = this.vector.y = 0;
    } else {
      const len = Math.hypot(dx, dy) || 1;
      this.vector.x = (dx / len) * mag;
      this.vector.y = (dy / len) * mag;
    }
  }

  private up(p: Phaser.Input.Pointer): void {
    if (p.id === this.pointerId) this.release();
  }

  release(): void {
    this.state.active = false;
    this.pointerId = -1;
    this.vector.x = this.vector.y = 0;
  }

  destroy(): void {
    const i = this.scene.input;
    i.off('pointerdown', this.down, this);
    i.off('pointermove', this.move, this);
    i.off('pointerup', this.up, this);
    i.off('pointerupoutside', this.up, this);
    i.off('gameout', this.release, this);
  }
}
