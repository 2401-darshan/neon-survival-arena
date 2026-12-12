import Phaser from 'phaser';
import type { EventBus } from '../core/EventBus';
import type { RunState } from '../core/RunState';
import type { JoystickSide } from '../save/schema';
import { GamepadInput } from './GamepadInput';
import { KeyboardInput } from './KeyboardInput';
import { TouchJoystick } from './TouchJoystick';

/** Device-independent intent. Gameplay code never reads keys, pads, or touches directly. */
export interface Intent {
  moveX: number;
  moveY: number;
  dash: boolean;
  pause: boolean;
}

export class InputManager {
  private readonly keyboard?: KeyboardInput;
  private readonly gamepad: GamepadInput;
  private readonly joystick: TouchJoystick;
  private readonly intent: Intent = { moveX: 0, moveY: 0, dash: false, pause: false };
  private readonly tmp = { x: 0, y: 0 };
  private readonly padTmp = { x: 0, y: 0 };
  private dashQueued = false;
  private pauseQueued = false;
  private readonly unsubs: Array<() => void> = [];

  constructor(scene: Phaser.Scene, bus: EventBus, state: RunState, side: JoystickSide = 'left') {
    if (scene.input.keyboard) this.keyboard = new KeyboardInput(scene.input.keyboard);
    this.gamepad = new GamepadInput(scene.input);
    this.joystick = new TouchJoystick(scene, state.joystick, () => (state.touch = true), side);
    this.unsubs.push(bus.on('ui:dash', () => (this.dashQueued = true)));
    this.unsubs.push(bus.on('ui:pause', () => (this.pauseQueued = true)));
  }

  poll(): Intent {
    const i = this.intent;
    let mx = 0;
    let my = 0;
    if (this.keyboard) {
      this.keyboard.readMove(this.tmp);
      mx = this.tmp.x;
      my = this.tmp.y;
    }
    const padState = this.gamepad.poll(this.padTmp);
    if (this.padTmp.x !== 0 || this.padTmp.y !== 0) {
      mx = this.padTmp.x;
      my = this.padTmp.y;
    }
    const j = this.joystick.vector;
    if (j.x !== 0 || j.y !== 0) {
      mx = j.x;
      my = j.y;
    }
    i.moveX = mx;
    i.moveY = my;
    i.dash = (this.keyboard?.dashPressed() ?? false) || padState.dash || this.dashQueued;
    i.pause = (this.keyboard?.pausePressed() ?? false) || padState.pause || this.pauseQueued;
    this.dashQueued = false;
    this.pauseQueued = false;
    return i;
  }

  /** Clears queued presses and held touches, e.g. after the pause menu closes. */
  reset(): void {
    this.dashQueued = false;
    this.pauseQueued = false;
    this.joystick.release();
  }

  destroy(): void {
    this.unsubs.forEach((u) => u());
    this.joystick.destroy();
  }
}
