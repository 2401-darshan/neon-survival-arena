import Phaser from 'phaser';

const DEAD_ZONE = 0.2;

/** Optional Gamepad polling: left stick moves, A dashes, Start pauses. */
export class GamepadInput {
  private prevDash = false;
  private prevPause = false;

  constructor(private readonly input: Phaser.Input.InputPlugin) {}

  poll(out: { x: number; y: number }): { dash: boolean; pause: boolean } {
    const pad = this.input.gamepad?.pad1;
    if (!pad) {
      this.prevDash = false;
      this.prevPause = false;
      out.x = out.y = 0;
      return { dash: false, pause: false };
    }

    let x = pad.leftStick.x;
    let y = pad.leftStick.y;
    const mag = Math.hypot(x, y);
    if (mag < DEAD_ZONE) {
      x = 0;
      y = 0;
    } else if (mag > 1) {
      x /= mag;
      y /= mag;
    }
    out.x = x;
    out.y = y;

    const dashDown = pad.A;
    const pauseDown = Boolean(pad.buttons[9]?.pressed);
    const dash = dashDown && !this.prevDash;
    const pause = pauseDown && !this.prevPause;
    this.prevDash = dashDown;
    this.prevPause = pauseDown;
    return { dash, pause };
  }
}
