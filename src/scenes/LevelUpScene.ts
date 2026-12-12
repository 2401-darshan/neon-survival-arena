import Phaser from 'phaser';
import { FONT, SCENE } from '../config/constants';
import { COLOR, CSS } from '../config/palette';
import type { EventBus } from '../core/EventBus';
import type { RunState } from '../core/RunState';
import { Services } from '../core/Services';
import { UPGRADE_TUNING } from '../data/upgrades';
import { EN } from '../i18n/en';
import type { UpgradeApplyTarget, UpgradeChoice, UpgradeSystem } from '../systems/UpgradeSystem';
import { Button } from '../ui/components/Button';

export interface LevelUpSceneData {
  mode?: 'levelup' | 'chest';
  state: RunState;
  upgrades: UpgradeSystem;
  target: UpgradeApplyTarget;
  bus: EventBus;
  onDone: () => void;
}

const INPUT_GUARD_MS = 180;

export class LevelUpScene extends Phaser.Scene {
  private data_!: LevelUpSceneData;
  private choices: UpgradeChoice[] = [];
  private cardContainer!: Phaser.GameObjects.Container;
  private rerollBtn?: Button;
  private readyAt = 0;

  constructor() {
    super(SCENE.LevelUp);
  }

  init(data: LevelUpSceneData): void {
    this.data_ = data;
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const cx = w / 2;
    const isChest = this.data_.mode === 'chest';
    this.readyAt = this.time.now + INPUT_GUARD_MS;

    const audio = Services.get('audio');
    audio.setDucked(true);
    audio.play(isChest ? 'chest' : 'levelup');

    this.add.rectangle(cx, h / 2, w, h, 0x05070e, 0.82).setInteractive();

    this.choices = isChest ? this.data_.upgrades.rollChestChoices() : this.data_.upgrades.rollChoices();
    const hasEvo = this.choices.some((c) => c.kind === 'evolution');

    const title = isChest ? (hasEvo ? EN.evolutionReady : EN.chestFound) : EN.levelUp;
    const titleColor = isChest ? CSS.gold : CSS.player;

    this.add
      .text(cx, 66, title, {
        fontFamily: FONT,
        fontSize: '54px',
        fontStyle: 'bold',
        color: titleColor,
      })
      .setOrigin(0.5)
      .setShadow(0, 0, titleColor, 18, true, true);

    const sub = isChest
      ? 'SELECT REWARD FROM THE CORE CHEST'
      : `LEVEL ${this.data_.state.level}  ·  CHOOSE AN UPGRADE`;
    this.add
      .text(cx, 118, sub, {
        fontFamily: FONT,
        fontSize: '20px',
        fontStyle: 'bold',
        color: CSS.shard,
      })
      .setOrigin(0.5);

    this.cardContainer = this.add.container(0, 0);
    this.renderCards();
    this.createActionButtons(cx, isChest);

    const kb = this.input.keyboard;
    kb?.on('keydown-ONE', () => this.pickIndex(0));
    kb?.on('keydown-TWO', () => this.pickIndex(1));
    kb?.on('keydown-THREE', () => this.pickIndex(2));
    kb?.on('keydown-FOUR', () => this.pickIndex(3));
    if (!isChest) kb?.on('keydown-R', () => this.reroll());

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      audio.setDucked(false);
      kb?.off('keydown-ONE');
      kb?.off('keydown-TWO');
      kb?.off('keydown-THREE');
      kb?.off('keydown-FOUR');
      kb?.off('keydown-R');
    });
  }

  private createActionButtons(cx: number, isChest: boolean): void {
    const y = this.scale.height - 80;
    if (isChest) {
      new Button(this, cx, y, 'CLOSE', () => this.close(), 260, 58);
      return;
    }
    this.rebuildRerollButton(cx - 170, y);
    new Button(this, cx + 170, y, `SKIP (+${UPGRADE_TUNING.skipHeal} HP)`, () => this.skip(), 290, 60);
  }

  private rebuildRerollButton(x: number, y: number): void {
    this.rerollBtn?.destroy();
    const rerolls = this.data_.state.rerolls;
    const label = rerolls > 0 ? `REROLL (${rerolls}) [R]` : 'NO REROLLS';
    const btn = new Button(this, x, y, label, () => this.reroll(), 290, 60);
    if (rerolls <= 0) {
      btn.setAlpha(0.45);
      btn.disableInteractive();
    }
    this.rerollBtn = btn;
  }

  private renderCards(): void {
    this.cardContainer.removeAll(true);
    const n = this.choices.length;
    const cardW = n >= 4 ? 268 : 310;
    const cardH = 340;
    const cardGap = n >= 4 ? 20 : 32;
    const totalW = n * cardW + (n - 1) * cardGap;
    const startX = (this.scale.width - totalW) / 2 + cardW / 2;
    const cardY = 358;

    for (let i = 0; i < n; i++) {
      const card = this.buildCard(this.choices[i], i, startX + i * (cardW + cardGap), cardY, cardW, cardH);
      card.setScale(0.86).setAlpha(0);
      this.tweens.add({
        targets: card,
        scale: 1,
        alpha: 1,
        duration: 185,
        delay: i * 50,
        ease: 'Back.easeOut',
      });
      this.cardContainer.add(card);
    }
  }

  private buildCard(
    choice: UpgradeChoice,
    index: number,
    x: number,
    y: number,
    cardW: number,
    cardH: number,
  ): Phaser.GameObjects.Container {
    const card = this.add.container(x, y);
    const bg = this.add.graphics();
    const colorHex = `#${choice.color.toString(16).padStart(6, '0')}`;

    const drawBg = (hover: boolean) => {
      bg.clear();
      bg.fillStyle(hover ? 0x101d34 : 0x0a1220, 0.96);
      bg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 18);
      bg.lineStyle(hover ? 4 : 2.5, choice.color, hover ? 1 : 0.78);
      bg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 18);
    };
    drawBg(false);
    card.add(bg);

    card.add(
      this.add
        .text(-cardW / 2 + 16, -cardH / 2 + 16, `[${index + 1}]`, {
          fontFamily: FONT,
          fontSize: '17px',
          fontStyle: 'bold',
          color: CSS.dim,
        })
        .setOrigin(0, 0),
    );

    const badge =
      choice.kind === 'evolution'
        ? 'EVOLVE!'
        : choice.kind === 'fallback'
          ? 'BONUS'
          : choice.isNew
            ? 'NEW!'
            : `LV ${choice.currentLevel} -> ${choice.nextLevel}`;

    card.add(
      this.add
        .text(cardW / 2 - 16, -cardH / 2 + 16, badge, {
          fontFamily: FONT,
          fontSize: '17px',
          fontStyle: 'bold',
          color: choice.isNew ? CSS.shard : colorHex,
        })
        .setOrigin(1, 0),
    );

    const iconG = this.add.graphics();
    this.drawIcon(iconG, choice, 0, -76);
    card.add(iconG);

    card.add(
      this.add
        .text(0, -10, choice.name, {
          fontFamily: FONT,
          fontSize: cardW < 280 ? '23px' : '25px',
          fontStyle: 'bold',
          color: CSS.text,
        })
        .setOrigin(0.5),
    );
    card.add(
      this.add
        .text(0, 18, choice.kind.toUpperCase(), {
          fontFamily: FONT,
          fontSize: '13px',
          fontStyle: 'bold',
          color: colorHex,
        })
        .setOrigin(0.5),
    );

    card.add(
      this.add
        .text(0, 70, choice.description, {
          fontFamily: FONT,
          fontSize: '16px',
          color: CSS.dim,
          align: 'center',
          wordWrap: { width: cardW - 36 },
        })
        .setOrigin(0.5),
    );

    const diffBg = this.add.graphics();
    diffBg.fillStyle(0x12182b, 0.95);
    diffBg.fillRoundedRect(-cardW / 2 + 14, cardH / 2 - 64, cardW - 28, 44, 10);
    diffBg.lineStyle(1.5, choice.color, 0.45);
    diffBg.strokeRoundedRect(-cardW / 2 + 14, cardH / 2 - 64, cardW - 28, 44, 10);
    card.add(diffBg);
    card.add(
      this.add
        .text(0, cardH / 2 - 42, choice.diffText, {
          fontFamily: FONT,
          fontSize: cardW < 280 ? '14px' : '16px',
          fontStyle: 'bold',
          color: CSS.shard,
        })
        .setOrigin(0.5),
    );

    card.setSize(cardW, cardH);
    card
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => {
        drawBg(true);
        this.tweens.add({ targets: card, scale: 1.04, duration: 100 });
      })
      .on('pointerout', () => {
        drawBg(false);
        this.tweens.add({ targets: card, scale: 1, duration: 100 });
      })
      .on('pointerup', () => this.pickIndex(index));

    return card;
  }

  private drawIcon(g: Phaser.GameObjects.Graphics, choice: UpgradeChoice, cx: number, cy: number): void {
    g.fillStyle(choice.color, 0.14);
    g.fillCircle(cx, cy, 36);
    g.lineStyle(2.5, choice.color, 0.85);
    g.strokeCircle(cx, cy, 36);

    g.lineStyle(3, choice.color, 1);
    g.fillStyle(choice.color, 0.35);

    switch (choice.id) {
      case 'pulse-blaster':
        g.fillRoundedRect(cx - 17, cy - 5, 34, 10, 5);
        g.strokeRoundedRect(cx - 17, cy - 5, 34, 10, 5);
        g.fillStyle(COLOR.white, 0.95);
        g.fillCircle(cx + 11, cy, 4);
        break;
      case 'orbit-blades':
        g.strokeCircle(cx, cy, 19);
        g.fillCircle(cx + 19, cy, 5);
        g.fillCircle(cx - 19, cy, 5);
        break;
      case 'arc-lance':
        g.beginPath();
        g.moveTo(cx - 11, cy - 19);
        g.lineTo(cx + 6, cy - 3);
        g.lineTo(cx - 4, cy + 2);
        g.lineTo(cx + 11, cy + 19);
        g.strokePath();
        break;
      case 'shard-mines':
        g.strokeCircle(cx, cy, 12);
        g.lineBetween(cx - 17, cy, cx + 17, cy);
        g.lineBetween(cx, cy - 17, cx, cy + 17);
        break;
      case 'nova-ring':
        g.strokeCircle(cx, cy, 20);
        g.strokeCircle(cx, cy, 10);
        break;
      case 'seeker-swarm':
        g.beginPath();
        g.moveTo(cx + 17, cy - 6);
        g.lineTo(cx - 12, cy - 14);
        g.lineTo(cx - 4, cy);
        g.lineTo(cx - 12, cy + 14);
        g.closePath();
        g.fillPath();
        g.strokePath();
        break;
      case 'beam-prism':
        g.lineBetween(cx - 18, cy + 12, cx + 18, cy - 12);
        g.strokeCircle(cx, cy, 8);
        break;
      case 'overclock':
        g.strokeCircle(cx, cy, 17);
        g.lineBetween(cx, cy, cx, cy - 11);
        g.lineBetween(cx, cy, cx + 9, cy + 5);
        break;
      case 'amplifier':
        g.beginPath();
        g.moveTo(cx, cy - 19);
        g.lineTo(cx + 17, cy + 13);
        g.lineTo(cx - 17, cy + 13);
        g.closePath();
        g.fillPath();
        g.strokePath();
        break;
      case 'magnet-coil':
        g.beginPath();
        g.arc(cx, cy + 4, 14, Math.PI, 0, false);
        g.strokePath();
        g.lineBetween(cx - 14, cy + 4, cx - 14, cy + 15);
        g.lineBetween(cx + 14, cy + 4, cx + 14, cy + 15);
        break;
      case 'thruster':
        g.beginPath();
        g.moveTo(cx + 17, cy);
        g.lineTo(cx - 13, cy - 13);
        g.lineTo(cx - 5, cy);
        g.lineTo(cx - 13, cy + 13);
        g.closePath();
        g.fillPath();
        g.strokePath();
        break;
      case 'plating':
        g.strokeRect(cx - 14, cy - 14, 28, 28);
        g.fillRect(cx - 7, cy - 7, 14, 14);
        break;
      case 'reactor':
        g.fillRect(cx - 5, cy - 15, 10, 30);
        g.fillRect(cx - 15, cy - 5, 30, 10);
        break;
      case 'scope':
        g.strokeCircle(cx, cy, 16);
        g.lineBetween(cx - 21, cy, cx + 21, cy);
        g.lineBetween(cx, cy - 21, cx, cy + 21);
        break;
      case 'lucky-chip':
        g.fillCircle(cx, cy, 14);
        g.strokeCircle(cx, cy, 14);
        break;
      case 'capacitor':
        g.lineBetween(cx - 8, cy - 16, cx - 8, cy + 16);
        g.lineBetween(cx + 8, cy - 16, cx + 8, cy + 16);
        break;
      case 'salvage':
        g.beginPath();
        g.moveTo(cx, cy - 18);
        g.lineTo(cx + 14, cy);
        g.lineTo(cx, cy + 18);
        g.lineTo(cx - 14, cy);
        g.closePath();
        g.fillPath();
        g.strokePath();
        break;
      default:
        g.fillCircle(cx, cy, 12);
        break;
    }
  }

  private pickIndex(index: number): void {
    if (this.time.now < this.readyAt) return;
    const choice = this.choices[index];
    if (!choice) return;
    Services.get('audio').play('pick');
    this.data_.upgrades.applyChoice(choice, this.data_.target);
    this.data_.bus.emit('upgrade:picked', {
      id: choice.id,
      kind: choice.kind,
      level: choice.nextLevel,
    });
    this.close();
  }

  private reroll(): void {
    if (this.time.now < this.readyAt) return;
    if (this.data_.state.rerolls <= 0) return;
    Services.get('audio').play('click');
    this.data_.state.rerolls--;
    this.choices = this.data_.upgrades.rollChoices();
    this.renderCards();
    this.rebuildRerollButton(this.scale.width / 2 - 170, this.scale.height - 80);
  }

  private skip(): void {
    if (this.time.now < this.readyAt) return;
    Services.get('audio').play('click');
    this.data_.target.heal(UPGRADE_TUNING.skipHeal);
    this.close();
  }

  private close(): void {
    this.scene.stop();
    this.data_.onDone();
  }
}
