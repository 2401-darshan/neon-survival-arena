import Phaser from 'phaser';

type KeyMap = Record<string, Phaser.Input.Keyboard.Key>;

export class KeyboardInput {
  private readonly k: KeyMap;

  constructor(keyboard: Phaser.Input.Keyboard.KeyboardPlugin) {
    this.k = keyboard.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT,SPACE,SHIFT,ESC,P') as KeyMap;
  }

  /** Writes a normalised movement vector into `out`. */
  readMove(out: { x: number; y: number }): void {
    const k = this.k;
    let x = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    let y = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    out.x = x;
    out.y = y;
  }

  dashPressed(): boolean {
    const a = Phaser.Input.Keyboard.JustDown(this.k.SPACE);
    const b = Phaser.Input.Keyboard.JustDown(this.k.SHIFT);
    return a || b;
  }

  pausePressed(): boolean {
    const a = Phaser.Input.Keyboard.JustDown(this.k.ESC);
    const b = Phaser.Input.Keyboard.JustDown(this.k.P);
    return a || b;
  }
}
