import Phaser from 'phaser';
import { FONT, SCENE } from '../config/constants';
import { COLOR, CSS } from '../config/palette';
import { Services } from '../core/Services';
import { EN } from '../i18n/en';
import type { JoystickSide, JoystickSize, PerformanceTier } from '../save/schema';
import { Button } from '../ui/components/Button';
import { drawGrid } from '../utils/draw';

export class SettingsScene extends Phaser.Scene {
  private rowsContainer!: Phaser.GameObjects.Container;

  constructor() {
    super(SCENE.Settings);
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLOR.bg);
    drawGrid(this);

    const cx = this.scale.width / 2;
    const h = this.scale.height;
    this.add
      .text(cx, 54, 'SETTINGS', { fontFamily: FONT, fontSize: '50px', fontStyle: 'bold', color: CSS.player })
      .setOrigin(0.5);

    this.rowsContainer = this.add.container(0, 0);
    this.renderRows();

    new Button(
      this,
      cx,
      h - 56,
      EN.back,
      () => {
        Services.get('audio').play('click');
        this.scene.start(SCENE.Menu);
      },
      240,
      58,
    );

    this.input.keyboard?.once('keydown-ESC', () => this.scene.start(SCENE.Menu));
    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
    });
  }

  private onResize(): void {
    if (this.scene.isActive()) this.scene.restart();
  }

  private renderRows(): void {
    this.rowsContainer.removeAll(true);
    const save = Services.get('save');
    const audio = Services.get('audio');
    const s = save.data.settings;

    const commit = () => {
      audio.updateSettings(s);
      audio.play('click');
      void save.save();
      this.renderRows();
    };

    const makeToggle = (x: number, y: number, label: string, valText: string, onClick: () => void) => {
      const lbl = this.add
        .text(x - 240, y, label, { fontFamily: FONT, fontSize: '21px', fontStyle: 'bold', color: CSS.text })
        .setOrigin(0, 0.5);
      const btn = new Button(this, x + 160, y, valText, onClick, 170, 48);
      this.rowsContainer.add([lbl, btn]);
    };

    const makeStepper = (
      x: number,
      y: number,
      label: string,
      valText: string,
      onMinus: () => void,
      onPlus: () => void,
    ) => {
      const lbl = this.add
        .text(x - 240, y, label, { fontFamily: FONT, fontSize: '21px', fontStyle: 'bold', color: CSS.text })
        .setOrigin(0, 0.5);
      const minus = new Button(this, x + 80, y, '-', onMinus, 56, 48);
      const val = this.add
        .text(x + 150, y, valText, { fontFamily: FONT, fontSize: '20px', fontStyle: 'bold', color: CSS.shard })
        .setOrigin(0.5);
      const plus = new Button(this, x + 220, y, '+', onPlus, 56, 48);
      this.rowsContainer.add([lbl, minus, val, plus]);
    };

    const ox = (this.scale.width - 1280) / 2;
    const leftX = ox + 330;
    const rightX = ox + 930;

    makeStepper(
      leftX,
      150,
      'Master Volume',
      `${Math.round(s.masterVolume * 100)}%`,
      () => {
        s.masterVolume = Math.max(0, Math.round((s.masterVolume - 0.1) * 10) / 10);
        commit();
      },
      () => {
        s.masterVolume = Math.min(1, Math.round((s.masterVolume + 0.1) * 10) / 10);
        commit();
      },
    );

    makeStepper(
      leftX,
      225,
      'Music Volume',
      `${Math.round(s.musicVolume * 100)}%`,
      () => {
        s.musicVolume = Math.max(0, Math.round((s.musicVolume - 0.1) * 10) / 10);
        commit();
      },
      () => {
        s.musicVolume = Math.min(1, Math.round((s.musicVolume + 0.1) * 10) / 10);
        commit();
      },
    );

    makeStepper(
      leftX,
      300,
      'SFX Volume',
      `${Math.round(s.sfxVolume * 100)}%`,
      () => {
        s.sfxVolume = Math.max(0, Math.round((s.sfxVolume - 0.1) * 10) / 10);
        commit();
      },
      () => {
        s.sfxVolume = Math.min(1, Math.round((s.sfxVolume + 0.1) * 10) / 10);
        commit();
      },
    );

    makeToggle(leftX, 375, 'Screenshake', s.screenshake ? 'ON' : 'OFF', () => {
      s.screenshake = !s.screenshake;
      commit();
    });

    makeToggle(leftX, 450, 'Damage Numbers', s.damageNumbers ? 'ON' : 'OFF', () => {
      s.damageNumbers = !s.damageNumbers;
      commit();
    });

    makeToggle(rightX, 150, 'Reduced Flashing', s.reducedFlashing ? 'ON' : 'OFF', () => {
      s.reducedFlashing = !s.reducedFlashing;
      commit();
    });

    makeToggle(rightX, 225, 'High Contrast', s.highContrast ? 'ON' : 'OFF', () => {
      s.highContrast = !s.highContrast;
      commit();
    });

    const sizes: JoystickSize[] = ['small', 'medium', 'large'];
    makeToggle(rightX, 300, 'Joystick Size', s.joystickSize.toUpperCase(), () => {
      s.joystickSize = sizes[(sizes.indexOf(s.joystickSize) + 1) % sizes.length];
      commit();
    });

    const sides: JoystickSide[] = ['left', 'right'];
    makeToggle(rightX, 375, 'Joystick Side', s.joystickSide.toUpperCase(), () => {
      s.joystickSide = sides[(sides.indexOf(s.joystickSide) + 1) % sides.length];
      commit();
    });

    const tiers: PerformanceTier[] = ['auto', 'high', 'low'];
    makeToggle(rightX, 450, 'Quality Tier', s.performanceTier.toUpperCase(), () => {
      s.performanceTier = tiers[(tiers.indexOf(s.performanceTier) + 1) % tiers.length];
      commit();
    });
  }
}
