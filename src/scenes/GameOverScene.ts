import Phaser from 'phaser';
import { FONT, SCENE } from '../config/constants';
import { COLOR, CSS } from '../config/palette';
import type { BuildSlot } from '../core/RunState';
import { Services } from '../core/Services';
import { EN } from '../i18n/en';
import { Button } from '../ui/components/Button';
import { drawGrid } from '../utils/draw';
import { formatTime } from '../utils/format';

export interface GameOverData {
  score: number;
  timeSeconds: number;
  kills: number;
  level: number;
  coresEarned: number;
  newBestScore: boolean;
  newBestTime: boolean;
  weapons: BuildSlot[];
  passives: BuildSlot[];
  newlyUnlockedAchievements: string[];
}

export class GameOverScene extends Phaser.Scene {
  private data_: GameOverData = {
    score: 0,
    timeSeconds: 0,
    kills: 0,
    level: 1,
    coresEarned: 0,
    newBestScore: false,
    newBestTime: false,
    weapons: [],
    passives: [],
    newlyUnlockedAchievements: [],
  };

  constructor() {
    super(SCENE.GameOver);
  }

  init(data: GameOverData): void {
    this.data_ = data;
  }

  create(): void {
    const cx = this.scale.width / 2;
    const h = this.scale.height;
    const d = this.data_;
    const audio = Services.get('audio');
    const platform = Services.get('platform');
    Services.get('music').setIntensity('menu');

    this.cameras.main.setBackgroundColor(COLOR.bg);
    drawGrid(this);

    if (d.newBestScore || d.newBestTime) {
      platform.happyTime();
    }

    this.add
      .text(cx, 88, EN.runOver, { fontFamily: FONT, fontSize: '74px', fontStyle: 'bold', color: CSS.magenta })
      .setOrigin(0.5)
      .setShadow(0, 0, CSS.magenta, 20, true, true);

    const row = (y: number, label: string, value: string, badge?: string) => {
      this.add.text(cx - 24, y, label, { fontFamily: FONT, fontSize: '26px', color: CSS.dim }).setOrigin(1, 0.5);
      this.add
        .text(cx + 24, y, value, { fontFamily: FONT, fontSize: '30px', fontStyle: 'bold', color: CSS.text })
        .setOrigin(0, 0.5);
      if (badge) {
        this.add
          .text(cx + 210, y, badge, { fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: CSS.shard })
          .setOrigin(0, 0.5);
      }
    };

    row(188, 'SCORE', String(d.score), d.newBestScore ? 'NEW BEST!' : undefined);
    row(236, 'SURVIVED', formatTime(d.timeSeconds), d.newBestTime ? 'NEW BEST!' : undefined);
    row(284, 'KILLS', String(d.kills));
    row(332, 'LEVEL', String(d.level));
    row(380, 'CORES EARNED', `+${d.coresEarned}`, `TOTAL: ${Services.get('save').data.cores}`);

    // Build summary
    const wStr = d.weapons.map((w) => `${w.shortName}${w.evolved ? '*' : ' ' + w.level}`).join('  ·  ') || 'NONE';
    const pStr = d.passives.map((p) => `${p.shortName} ${p.level}`).join('  ·  ') || 'NONE';
    this.add
      .text(cx, 444, `WEAPONS: ${wStr}`, { fontFamily: FONT, fontSize: '17px', fontStyle: 'bold', color: CSS.player })
      .setOrigin(0.5);
    this.add
      .text(cx, 476, `PASSIVES: ${pStr}`, { fontFamily: FONT, fontSize: '16px', color: CSS.dim })
      .setOrigin(0.5);

    if (d.newlyUnlockedAchievements.length > 0) {
      this.add
        .text(cx, 518, `ACHIEVEMENT UNLOCKED: ${d.newlyUnlockedAchievements.join(', ').toUpperCase()}`, {
          fontFamily: FONT,
          fontSize: '18px',
          fontStyle: 'bold',
          color: CSS.gold,
        })
        .setOrigin(0.5);
    }

    const btnY = h - 102;
    new Button(
      this,
      cx - 260,
      btnY,
      EN.retry,
      () => {
        audio.play('click');
        void platform.requestBreak().then(() => this.scene.start(SCENE.Game));
      },
      230,
      68,
    );
    new Button(
      this,
      cx,
      btnY,
      EN.hangar,
      () => {
        audio.play('click');
        this.scene.start(SCENE.Hangar);
      },
      230,
      68,
    );
    new Button(
      this,
      cx + 260,
      btnY,
      EN.menu,
      () => {
        audio.play('click');
        this.scene.start(SCENE.Menu);
      },
      230,
      68,
    );

    this.input.keyboard?.once('keydown-ENTER', () => this.scene.start(SCENE.Game));
    this.input.keyboard?.once('keydown-SPACE', () => this.scene.start(SCENE.Game));
  }
}
