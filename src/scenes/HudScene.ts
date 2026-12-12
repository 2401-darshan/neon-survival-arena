import Phaser from 'phaser';
import { FONT, SCENE } from '../config/constants';
import { COLOR, CSS } from '../config/palette';
import type { RunState } from '../core/RunState';
import { Services } from '../core/Services';
import { EN } from '../i18n/en';
import { SAFE_MARGIN } from '../ui/layout';
import { formatTime } from '../utils/format';
import { isFullscreenActive, isFullscreenSupported, isMobileDevice, toggleFullscreen } from '../utils/fullscreen';

const BAR_W = 320;
const DASH_R = 54;
const BOSS_BAR_W = 480;

/** Overlay scene so UI ignores camera zoom and shake. Reads the shared RunState. */
export class HudScene extends Phaser.Scene {
  private state!: RunState;
  private hpFill!: Phaser.GameObjects.Rectangle;
  private hpText!: Phaser.GameObjects.Text;
  private xpFill!: Phaser.GameObjects.Rectangle;
  private levelText!: Phaser.GameObjects.Text;
  private buildText!: Phaser.GameObjects.Text;
  private timeText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private killText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private bossGroup!: Phaser.GameObjects.Container;
  private bossNameText!: Phaser.GameObjects.Text;
  private bossFill!: Phaser.GameObjects.Rectangle;
  private warningText!: Phaser.GameObjects.Text;
  private tutorialText!: Phaser.GameObjects.Text;
  private vignette!: Phaser.GameObjects.Graphics;
  private fogOverlay!: Phaser.GameObjects.Graphics;
  private pauseBtn!: Phaser.GameObjects.Rectangle;
  private pauseLabel!: Phaser.GameObjects.Text;
  private fsBtn?: Phaser.GameObjects.Rectangle;
  private fsLabel?: Phaser.GameObjects.Text;
  private dashBtn!: Phaser.GameObjects.Arc;
  private dashRing!: Phaser.GameObjects.Graphics;
  private dashLabel!: Phaser.GameObjects.Text;
  private dashX = 1170;
  private dashY = 610;
  private stick!: Phaser.GameObjects.Graphics;
  private stickShown = false;
  private lastTouch = false;
  private lastHp = -1;
  private lastMaxHp = -1;
  private lastXp = -1;
  private lastLevel = -1;
  private lastBuildKey = '';
  private lastCombo = 1;
  private pulsePhase = 0;
  private showFs = false;
  private joystickSide: 'left' | 'right' = 'left';

  constructor() {
    super(SCENE.Hud);
  }

  init(data: { state: RunState }): void {
    this.state = data.state;
  }

  create(): void {
    const bus = Services.get('bus');
    const save = Services.get('save').data;
    this.joystickSide = save.settings.joystickSide;
    this.showFs = isMobileDevice() && isFullscreenSupported();

    const text = (x: number, y: number, size: number, color: string = CSS.text) =>
      this.add.text(x, y, '', { fontFamily: FONT, fontSize: `${size}px`, fontStyle: 'bold', color });

    this.fogOverlay = this.add.graphics().setDepth(0);
    this.vignette = this.add.graphics().setDepth(1).setAlpha(0);

    // Health & XP inside safe margins
    this.add.rectangle(SAFE_MARGIN, SAFE_MARGIN, BAR_W, 24, 0x12182b).setOrigin(0).setStrokeStyle(2, COLOR.player, 0.6);
    this.hpFill = this.add.rectangle(SAFE_MARGIN + 2, SAFE_MARGIN + 2, BAR_W - 4, 20, COLOR.player).setOrigin(0);
    this.hpText = text(SAFE_MARGIN + 10, SAFE_MARGIN + 2, 16, '#031014');

    this.add
      .rectangle(SAFE_MARGIN, SAFE_MARGIN + 30, BAR_W, 12, 0x12182b)
      .setOrigin(0)
      .setStrokeStyle(1.5, COLOR.shard, 0.55);
    this.xpFill = this.add.rectangle(SAFE_MARGIN + 2, SAFE_MARGIN + 32, 0, 8, COLOR.shard).setOrigin(0);
    this.levelText = text(SAFE_MARGIN + BAR_W + 14, SAFE_MARGIN - 2, 26, CSS.shard);
    this.buildText = text(SAFE_MARGIN, SAFE_MARGIN + 50, 15, CSS.dim);

    // Time, score, kills, combo
    this.timeText = text(0, SAFE_MARGIN - 4, 38).setOrigin(0.5, 0);
    this.scoreText = text(0, SAFE_MARGIN - 2, 26, CSS.player).setOrigin(1, 0);
    this.killText = text(0, SAFE_MARGIN + 30, 18, CSS.dim).setOrigin(1, 0);
    this.comboText = text(0, SAFE_MARGIN + 54, 22, CSS.gold).setOrigin(1, 0).setAlpha(0);

    // Boss HP bar
    this.bossGroup = this.add.container(0, 86).setVisible(false);
    this.bossNameText = this.add
      .text(0, -18, '', { fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: CSS.magenta })
      .setOrigin(0.5);
    const bossBg = this.add.rectangle(0, 4, BOSS_BAR_W, 14, 0x12182b).setStrokeStyle(2, COLOR.magenta, 0.85);
    this.bossFill = this.add.rectangle(-BOSS_BAR_W / 2 + 2, 4, BOSS_BAR_W - 4, 10, COLOR.magenta).setOrigin(0, 0.5);
    this.bossGroup.add([this.bossNameText, bossBg, this.bossFill]);

    // Warning banner
    this.warningText = this.add
      .text(0, 148, '', {
        fontFamily: FONT,
        fontSize: '34px',
        fontStyle: 'bold',
        color: CSS.danger,
        stroke: '#07080f',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setVisible(false);

    // Mobile Fullscreen toggle (>= 48px touch target)
    if (this.showFs) {
      this.fsBtn = this.add
        .rectangle(0, 44, 56, 56, 0x0a1220, 0.8)
        .setStrokeStyle(3, COLOR.player, 0.8)
        .setInteractive({ useHandCursor: true });
      this.fsLabel = this.add
        .text(0, 44, isFullscreenActive() ? '][' : '[ ]', {
          fontFamily: FONT,
          fontSize: '20px',
          fontStyle: 'bold',
          color: CSS.player,
        })
        .setOrigin(0.5);
      this.fsBtn.on('pointerdown', () => {
        void toggleFullscreen().then(() => {
          this.fsLabel?.setText(isFullscreenActive() ? '][' : '[ ]');
        });
      });
      const onFsChange = () => this.fsLabel?.setText(isFullscreenActive() ? '][' : '[ ]');
      document.addEventListener('fullscreenchange', onFsChange);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        document.removeEventListener('fullscreenchange', onFsChange);
      });
    }

    // Pause button (>= 48px touch target)
    this.pauseBtn = this.add
      .rectangle(0, 44, 56, 56, 0x0a1220, 0.8)
      .setStrokeStyle(3, COLOR.player, 0.8)
      .setInteractive({ useHandCursor: true });
    this.pauseLabel = this.add
      .text(0, 44, 'II', { fontFamily: FONT, fontSize: '26px', fontStyle: 'bold', color: CSS.player })
      .setOrigin(0.5);
    this.pauseBtn.on('pointerdown', () => bus.emit('ui:pause'));

    // Dash button
    this.dashBtn = this.add
      .circle(0, 0, DASH_R, 0x0a1220, 0.72)
      .setStrokeStyle(3, COLOR.player, 0.5)
      .setInteractive({ useHandCursor: true });
    this.dashBtn.on('pointerdown', () => bus.emit('ui:dash'));
    this.dashRing = this.add.graphics();
    this.dashLabel = this.add
      .text(0, 0, '', { fontFamily: FONT, fontSize: '20px', fontStyle: 'bold', color: CSS.player })
      .setOrigin(0.5);

    this.stick = this.add.graphics().setDepth(5);

    // First-run contextual 20s onboarding hint
    this.tutorialText = this.add
      .text(0, 0, '', {
        fontFamily: FONT,
        fontSize: '24px',
        fontStyle: 'bold',
        color: CSS.text,
        stroke: '#07080f',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setVisible(false);

    this.layout();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
    });

    this.refreshDashLabel();
  }

  private layout(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const cx = w / 2;

    this.timeText.setX(cx);
    this.bossGroup.setX(cx);
    this.warningText.setX(cx);
    this.tutorialText.setPosition(cx, h - 68);

    const scoreRightX = this.showFs ? w - 166 : w - 104;
    this.scoreText.setX(scoreRightX);
    this.killText.setX(scoreRightX);
    this.comboText.setX(scoreRightX);

    this.pauseBtn.setX(w - 52);
    this.pauseLabel.setX(w - 52);
    this.fsBtn?.setX(w - 118);
    this.fsLabel?.setX(w - 118);

    this.dashX = this.joystickSide === 'right' ? 110 : w - 110;
    this.dashY = h - 110;
    this.dashBtn.setPosition(this.dashX, this.dashY);
    this.dashLabel.setPosition(this.dashX, this.dashY);

    this.drawVignette(w, h);
    if (this.state.activeModifiers.includes('fog-lattice')) {
      this.drawFogLattice(w, h);
    }
  }

  override update(_time: number, delta: number): void {
    const dt = delta / 1000;
    const s = this.state;
    this.pulsePhase += dt * 6;

    const hp = Math.ceil(s.hp);
    const hpRatio = s.maxHp > 0 ? s.hp / s.maxHp : 0;
    if (hp !== this.lastHp || s.maxHp !== this.lastMaxHp) {
      this.lastHp = hp;
      this.lastMaxHp = s.maxHp;
      this.hpFill.width = Math.max(0, (BAR_W - 4) * hpRatio);
      this.hpFill.setFillStyle(hpRatio < 0.3 ? COLOR.danger : COLOR.player);
      this.hpText.setText(`${hp} / ${s.maxHp}`);
    }

    if (hpRatio > 0 && hpRatio < 0.3) {
      this.vignette.setAlpha(0.35 + Math.sin(this.pulsePhase) * 0.2);
    } else {
      this.vignette.setAlpha(0);
    }

    if (s.xp !== this.lastXp || s.level !== this.lastLevel) {
      this.lastXp = s.xp;
      this.lastLevel = s.level;
      const ratio = s.xpToNext > 0 ? Math.min(1, s.xp / s.xpToNext) : 0;
      this.xpFill.width = Math.max(0, (BAR_W - 4) * ratio);
      this.levelText.setText(`LV ${s.level}`);
    }

    const wKey = s.weapons.map((w) => `${w.shortName}${w.evolved ? '*' : ':' + w.level}`).join(' ');
    const pKey = s.passives.map((p) => `${p.shortName}:${p.level}`).join(' ');
    const buildKey = `${wKey}|${pKey}`;
    if (buildKey !== this.lastBuildKey) {
      this.lastBuildKey = buildKey;
      this.buildText.setText(pKey ? `${wKey}   ·   ${pKey}` : wKey);
    }

    this.timeText.setText(formatTime(s.time));
    this.scoreText.setText(`SCORE ${s.score}`);
    this.killText.setText(`${s.kills} KILLS`);

    if (s.comboMultiplier > 1) {
      if (s.comboMultiplier !== this.lastCombo) {
        this.lastCombo = s.comboMultiplier;
        this.comboText.setText(`x${s.comboMultiplier.toFixed(2)} COMBO`);
      }
      this.comboText.setAlpha(Math.min(1, s.comboTimer / 1.0));
    } else if (this.lastCombo !== 1) {
      this.lastCombo = 1;
      this.comboText.setAlpha(0);
    }

    if (s.boss.active) {
      this.bossGroup.setVisible(true);
      this.bossNameText.setText(s.boss.name);
      this.bossFill.width = Math.max(0, (BOSS_BAR_W - 4) * (s.boss.hp / s.boss.maxHp));
    } else {
      this.bossGroup.setVisible(false);
    }

    if (s.warningTimer > 0) {
      this.warningText.setVisible(true);
      this.warningText.setText(s.warningText);
      this.warningText.setAlpha(0.6 + Math.abs(Math.sin(this.pulsePhase)) * 0.4);
    } else {
      this.warningText.setVisible(false);
    }

    if (s.tutorialTimer > 0) {
      const hints = s.touch ? EN.tutorialTouch : EN.tutorialDesktop;
      const elapsed = 20 - s.tutorialTimer;
      const idx = Math.min(hints.length - 1, Math.floor(elapsed / 6.7));
      this.tutorialText.setVisible(true);
      this.tutorialText.setText(hints[idx]);
    } else {
      this.tutorialText.setVisible(false);
    }

    const ready = s.dashCharges > 0;
    const progress = s.dashCooldownMax > 0 ? 1 - s.dashCooldown / s.dashCooldownMax : 1;
    this.dashRing.clear();
    this.dashRing.lineStyle(6, ready ? COLOR.player : COLOR.violet, ready ? 1 : 0.9);
    if (s.dashCharges >= s.dashMaxCharges) {
      this.dashRing.strokeCircle(this.dashX, this.dashY, DASH_R - 6);
    } else {
      this.dashRing.beginPath();
      this.dashRing.arc(
        this.dashX,
        this.dashY,
        DASH_R - 6,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, progress)),
      );
      this.dashRing.strokePath();
    }

    if (s.touch !== this.lastTouch) this.refreshDashLabel();

    const j = s.joystick;
    if (j.active) {
      this.stick.clear();
      this.stick.lineStyle(3, COLOR.white, 0.25).strokeCircle(j.baseX, j.baseY, j.radius);
      this.stick.fillStyle(COLOR.player, 0.5).fillCircle(j.knobX, j.knobY, 30);
      this.stickShown = true;
    } else if (this.stickShown) {
      this.stick.clear();
      this.stickShown = false;
    }
  }

  private refreshDashLabel(): void {
    this.lastTouch = this.state.touch;
    const charges = this.state.dashMaxCharges > 1 ? ` (${this.state.dashCharges})` : '';
    this.dashLabel.setText((this.state.touch ? 'DASH' : 'SPACE') + charges);
  }

  private drawVignette(w: number, h: number): void {
    const g = this.vignette;
    g.clear();
    for (let i = 0; i < 6; i++) {
      g.lineStyle(22, COLOR.danger, 0.08 * (6 - i));
      g.strokeRect(i * 10, i * 10, w - i * 20, h - i * 20);
    }
  }

  private drawFogLattice(w: number, h: number): void {
    const g = this.fogOverlay;
    g.clear();
    for (let i = 0; i < 10; i++) {
      const alpha = 0.08 + i * 0.06;
      const pad = 180 - i * 18;
      g.lineStyle(28, 0x030408, Math.min(0.85, alpha));
      g.strokeRect(pad, pad * 0.6, w - pad * 2, h - pad * 1.2);
    }
  }
}
