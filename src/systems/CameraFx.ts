import Phaser from 'phaser';
import type { Player } from '../entities/Player';

/**
 * Trauma-based screenshake, brief hit-stop freezes, and subtle crowd zoom + look-ahead.
 */
export class CameraFx {
  private trauma = 0;
  private hitStopTimer = 0;
  private hitStopCooldown = 0;
  private currentZoom = 1;

  enabled = true;
  reducedMotion = false;

  constructor(private readonly camera: Phaser.Cameras.Scene2D.Camera) {}

  addTrauma(amount: number): void {
    if (!this.enabled || this.reducedMotion) return;
    this.trauma = Math.min(1, this.trauma + amount);
  }

  triggerHitStop(seconds = 0.04): void {
    if (this.reducedMotion || this.hitStopCooldown > 0) return;
    this.hitStopTimer = Math.max(this.hitStopTimer, seconds);
    this.hitStopCooldown = 0.35;
  }

  /** Returns true while gameplay simulation is frozen by hit-stop. */
  consumeHitStop(rawDt: number): boolean {
    this.hitStopCooldown = Math.max(0, this.hitStopCooldown - rawDt);
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - rawDt);
      return true;
    }
    return false;
  }

  update(dt: number, player: Player, enemyCount: number, isBossActive: boolean): void {
    // Trauma shake
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - dt * 2.4);
      const shake = this.trauma * this.trauma;
      const ox = (Math.random() * 2 - 1) * 14 * shake;
      const oy = (Math.random() * 2 - 1) * 14 * shake;
      this.camera.setFollowOffset(
        Phaser.Math.Clamp(player.vx * 0.08, -28, 28) + ox,
        Phaser.Math.Clamp(player.vy * 0.08, -28, 28) + oy,
      );
    } else {
      const lx = Phaser.Math.Clamp(player.vx * 0.08, -24, 24);
      const ly = Phaser.Math.Clamp(player.vy * 0.08, -24, 24);
      this.camera.setFollowOffset(lx, ly);
    }

    // Subtle zoom-out when crowded or fighting a boss
    const targetZoom = isBossActive
      ? 0.9
      : 1 - Math.min(0.08, (enemyCount / 180) * 0.08);
    this.currentZoom = Phaser.Math.Linear(this.currentZoom, targetZoom, Math.min(1, dt * 2.5));
    this.camera.setZoom(this.currentZoom);
  }
}
