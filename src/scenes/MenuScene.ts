import Phaser from 'phaser';
import { FONT, SCENE, TEXTURE } from '../config/constants';
import { COLOR, CSS } from '../config/palette';
import { Services } from '../core/Services';
import { CHASSIS_MAP } from '../data/chassis';
import { EN } from '../i18n/en';
import { Button } from '../ui/components/Button';
import { drawGrid } from '../utils/draw';
import { formatTime } from '../utils/format';
import { isFullscreenActive, isFullscreenSupported, isMobileDevice, toggleFullscreen } from '../utils/fullscreen';

interface Dot {
  img: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
}

export class MenuScene extends Phaser.Scene {
  private dots: Dot[] = [];

  constructor() {
    super(SCENE.Menu);
  }

  create(): void {
    const save = Services.get('save').data;
    const audio = Services.get('audio');
    const music = Services.get('music');
    music.setIntensity('menu');
    music.setPaused(false);

    this.cameras.main.setBackgroundColor(COLOR.bg);
    drawGrid(this);
    this.createDrift();

    const w = this.scale.width;
    const h = this.scale.height;
    const cx = w / 2;
    this.add
      .text(cx, 130, EN.titleTop, {
        fontFamily: FONT,
        fontSize: '108px',
        fontStyle: 'bold',
        color: CSS.player,
        stroke: '#003a44',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setShadow(0, 0, CSS.player, 24, true, true);

    this.add
      .text(cx, 224, EN.titleSub, {
        fontFamily: FONT,
        fontSize: '44px',
        fontStyle: 'bold',
        color: CSS.magenta,
        letterSpacing: 10,
      } as Phaser.Types.GameObjects.Text.TextStyle)
      .setOrigin(0.5)
      .setShadow(0, 0, CSS.magenta, 18, true, true);

    this.add
      .text(cx, 272, EN.subtitle, {
        fontFamily: FONT,
        fontSize: '18px',
        color: CSS.dim,
      })
      .setOrigin(0.5);

    const chassis = CHASSIS_MAP[save.selectedChassis];
    const statsLine =
      save.runsPlayed > 0
        ? `CHASSIS: ${chassis.name.toUpperCase()}  ·  CORES: ${save.cores}  ·  BEST: ${save.bestScore} (${formatTime(save.bestTime)})`
        : `CHASSIS: ${chassis.name.toUpperCase()}  ·  CORES: ${save.cores}`;
    this.add
      .text(cx, 314, statsLine, {
        fontFamily: FONT,
        fontSize: '18px',
        fontStyle: 'bold',
        color: CSS.shard,
      })
      .setOrigin(0.5);

    const play = new Button(
      this,
      cx,
      400,
      EN.play,
      () => {
        audio.play('click');
        this.startGame();
      },
      320,
      74,
    );
    this.tweens.add({ targets: play, alpha: { from: 0.82, to: 1 }, duration: 900, yoyo: true, repeat: -1 });

    new Button(
      this,
      cx,
      490,
      EN.hangar,
      () => {
        audio.play('click');
        this.scene.start(SCENE.Hangar);
      },
      320,
      64,
    );

    new Button(
      this,
      cx - 105,
      572,
      EN.settings,
      () => {
        audio.play('click');
        this.scene.start(SCENE.Settings);
      },
      195,
      58,
    );

    new Button(
      this,
      cx + 105,
      572,
      EN.credits,
      () => {
        audio.play('click');
        this.scene.start(SCENE.Credits);
      },
      195,
      58,
    );

    this.add
      .text(cx, h - 30, 'Enter / Space: Play  ·  H: Hangar  ·  S: Settings', {
        fontFamily: FONT,
        fontSize: '17px',
        color: CSS.dim,
      })
      .setOrigin(0.5);

    const kb = this.input.keyboard;
    kb?.once('keydown-ENTER', () => this.startGame());
    kb?.once('keydown-SPACE', () => this.startGame());
    kb?.once('keydown-H', () => this.scene.start(SCENE.Hangar));
    kb?.once('keydown-S', () => this.scene.start(SCENE.Settings));

    if (isMobileDevice() && isFullscreenSupported()) {
      this.createFullscreenButton();
    }

    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
    });
  }

  private onResize(): void {
    if (this.scene.isActive()) this.scene.restart();
  }

  private createFullscreenButton(): void {
    const audio = Services.get('audio');
    let btn: Button;
    const rebuild = () => {
      btn?.destroy();
      const label = isFullscreenActive() ? 'EXIT FS' : 'FULLSCREEN';
      btn = new Button(
        this,
        this.scale.width - 96,
        42,
        label,
        () => {
          audio.play('click');
          void toggleFullscreen().then(() => rebuild());
        },
        148,
        48,
        15,
        24,
      );
    };
    rebuild();
    const onFsChange = () => rebuild();
    document.addEventListener('fullscreenchange', onFsChange);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      document.removeEventListener('fullscreenchange', onFsChange);
    });
  }

  private startGame(): void {
    this.scene.start(SCENE.Game);
  }

  private createDrift(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const tints = [COLOR.player, COLOR.magenta, COLOR.violet, COLOR.lime, COLOR.orange];
    for (let i = 0; i < 32; i++) {
      const img = this.add
        .image(Phaser.Math.Between(0, w), Phaser.Math.Between(0, h), TEXTURE.GlowDot)
        .setTint(Phaser.Utils.Array.GetRandom(tints))
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(Phaser.Math.FloatBetween(0.25, 0.7))
        .setScale(Phaser.Math.FloatBetween(0.4, 1.4));
      this.dots.push({
        img,
        vx: Phaser.Math.FloatBetween(-18, 18),
        vy: Phaser.Math.FloatBetween(-18, 18),
      });
    }
  }

  override update(_time: number, delta: number): void {
    const dt = delta / 1000;
    const w = this.scale.width;
    const h = this.scale.height;
    for (const d of this.dots) {
      d.img.x += d.vx * dt;
      d.img.y += d.vy * dt;
      if (d.img.x < -40) d.img.x = w + 40;
      else if (d.img.x > w + 40) d.img.x = -40;
      if (d.img.y < -40) d.img.y = h + 40;
      else if (d.img.y > h + 40) d.img.y = -40;
    }
  }

  shutdown(): void {
    this.dots = [];
  }
}
