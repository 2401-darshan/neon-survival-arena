import Phaser from 'phaser';
import { FONT, GAME_WIDTH, SCENE } from '../config/constants';
import { COLOR, CSS } from '../config/palette';
import { Services } from '../core/Services';
import { ACHIEVEMENTS } from '../data/achievements';
import { CHASSIS_LIST } from '../data/chassis';
import { HANGAR_UPGRADES, hangarCost } from '../data/hangar';
import { MODIFIER_LIST } from '../data/modifiers';
import { EN } from '../i18n/en';
import type { PaletteId, TrailId } from '../save/schema';
import { Button } from '../ui/components/Button';
import { drawGrid } from '../utils/draw';

export class HangarScene extends Phaser.Scene {
  private content!: Phaser.GameObjects.Container;
  private coresText!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENE.Hangar);
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLOR.bg);
    drawGrid(this);

    const w = this.scale.width;
    const h = this.scale.height;
    const cx = w / 2;

    const save = Services.get('save').data;
    this.add
      .text(44, 34, 'HANGAR', { fontFamily: FONT, fontSize: '40px', fontStyle: 'bold', color: CSS.player })
      .setOrigin(0, 0.5);

    this.coresText = this.add
      .text(w - 44, 34, `CORES: ${save.cores}`, {
        fontFamily: FONT,
        fontSize: '24px',
        fontStyle: 'bold',
        color: CSS.shard,
      })
      .setOrigin(1, 0.5);

    this.content = this.add.container((w - GAME_WIDTH) / 2, 0);
    this.renderAll();

    new Button(
      this,
      cx - 160,
      h - 44,
      EN.back,
      () => {
        Services.get('audio').play('click');
        this.scene.start(SCENE.Menu);
      },
      220,
      50,
      20,
      25,
    );

    new Button(
      this,
      cx + 160,
      h - 44,
      'LAUNCH RUN',
      () => {
        Services.get('audio').play('click');
        this.scene.start(SCENE.Game);
      },
      240,
      50,
      20,
      25,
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

  private renderAll(): void {
    this.content.removeAll(true);
    const saveMgr = Services.get('save');
    const save = saveMgr.data;
    const audio = Services.get('audio');
    this.coresText.setText(`CORES: ${save.cores}`);

    // Column 1: Chassis (x = 40..385)
    this.addSectionTitle(40, 82, 'CHASSIS', CSS.player);
    CHASSIS_LIST.forEach((ch, idx) => {
      const y = 144 + idx * 102;
      const owned = save.unlockedChassis.includes(ch.id);
      const selected = save.selectedChassis === ch.id;
      const box = this.add.graphics();
      box.fillStyle(selected ? 0x0d2638 : 0x0a1220, 0.92);
      box.fillRoundedRect(40, y - 34, 345, 88, 12);
      box.lineStyle(selected ? 3 : 2, ch.color, selected ? 1 : 0.6);
      box.strokeRoundedRect(40, y - 34, 345, 88, 12);
      this.content.add(box);

      const title = this.add.text(54, y - 24, ch.name.toUpperCase(), {
        fontFamily: FONT,
        fontSize: '17px',
        fontStyle: 'bold',
        color: CSS.text,
      });
      const desc = this.add.text(54, y + 2, ch.tagline, {
        fontFamily: FONT,
        fontSize: '12px',
        color: CSS.dim,
        wordWrap: { width: 210 },
      });

      const btnLabel = selected ? 'ACTIVE' : owned ? 'SELECT' : `${ch.cost} C`;
      const btn = new Button(
        this,
        326,
        y + 10,
        btnLabel,
        () => {
          if (saveMgr.unlockOrSelectChassis(ch.id, ch.cost)) {
            audio.play('pick');
            this.renderAll();
          }
        },
        96,
        48,
        14,
        24,
      );
      if (selected || (!owned && save.cores < ch.cost)) btn.setAlpha(selected ? 0.85 : 0.45);
      this.content.add([title, desc, btn]);
    });

    // Cosmetics under Chassis
    this.addSectionTitle(40, 456, 'COSMETICS & ACHIEVEMENTS', CSS.gold);
    const unlockedAch = save.achievements.length;
    const trails: TrailId[] = ['cyan'];
    if (save.achievements.includes('first-blood')) trails.push('magenta');
    if (save.achievements.includes('warden-slayer')) trails.push('prism');
    if (save.achievements.includes('high-roller')) trails.push('lime');

    const palettes: PaletteId[] = ['default'];
    if (save.achievements.includes('survivor-5m')) palettes.push('emerald');
    if (save.achievements.includes('overmind-slayer')) palettes.push('gold');
    if (save.bossesDefeated > 0) palettes.push('crimson');

    const trailBtn = new Button(
      this,
      125,
      522,
      `TRAIL: ${save.selectedTrail.toUpperCase()}`,
      () => {
        save.selectedTrail = trails[(trails.indexOf(save.selectedTrail) + 1) % trails.length];
        audio.play('click');
        void saveMgr.save();
        this.renderAll();
      },
      166,
      48,
      14,
      24,
    );
    const palBtn = new Button(
      this,
      302,
      522,
      `GRID: ${save.selectedPalette.toUpperCase()}`,
      () => {
        save.selectedPalette = palettes[(palettes.indexOf(save.selectedPalette) + 1) % palettes.length];
        audio.play('click');
        void saveMgr.save();
        this.renderAll();
      },
      166,
      48,
      14,
      24,
    );
    const achTxt = this.add.text(40, 562, `Achievements Unlocked: ${unlockedAch} / ${ACHIEVEMENTS.length}`, {
      fontFamily: FONT,
      fontSize: '14px',
      color: CSS.dim,
    });
    this.content.add([trailBtn, palBtn, achTxt]);

    // Column 2: Permanent Hangar Upgrades (x = 420..870)
    this.addSectionTitle(420, 82, 'PERMANENT UPGRADES', CSS.magenta);
    HANGAR_UPGRADES.forEach((upg, idx) => {
      const y = 140 + idx * 80;
      const tier = saveMgr.getHangarTier(upg.id);
      const maxed = tier >= upg.maxTier;
      const cost = hangarCost(upg, tier);

      const box = this.add.graphics();
      box.fillStyle(0x0a1220, 0.92);
      box.fillRoundedRect(420, y - 28, 450, 68, 12);
      box.lineStyle(1.5, COLOR.magenta, 0.55);
      box.strokeRoundedRect(420, y - 28, 450, 68, 12);
      this.content.add(box);

      const title = this.add.text(434, y - 19, `${upg.name}  (${tier}/${upg.maxTier})`, {
        fontFamily: FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: CSS.text,
      });
      const desc = this.add.text(434, y + 4, upg.description, {
        fontFamily: FONT,
        fontSize: '12px',
        color: CSS.dim,
        wordWrap: { width: 295 },
      });

      const btn = new Button(
        this,
        808,
        y + 6,
        maxed ? 'MAXED' : `${cost} C`,
        () => {
          if (!maxed && saveMgr.buyHangarUpgrade(upg.id, cost, upg.maxTier)) {
            audio.play('pick');
            this.renderAll();
          }
        },
        104,
        48,
        14,
        24,
      );
      if (maxed || save.cores < cost) btn.setAlpha(0.45);
      this.content.add([title, desc, btn]);
    });

    // Column 3: Arena Modifiers (x = 900..1240)
    const modUnlocked = saveMgr.hasDefeatedAnyBoss();
    this.addSectionTitle(900, 82, 'ARENA MODIFIERS', CSS.orange);
    if (!modUnlocked) {
      this.content.add(
        this.add.text(900, 112, 'Defeat your first boss to unlock:', {
          fontFamily: FONT,
          fontSize: '14px',
          color: CSS.dim,
        }),
      );
    }

    const modStartY = modUnlocked ? 148 : 174;
    const modStep = modUnlocked ? 100 : 96;
    MODIFIER_LIST.forEach((mod, idx) => {
      const y = modStartY + idx * modStep;
      const active = save.activeModifiers.includes(mod.id);
      const box = this.add.graphics();
      box.fillStyle(active ? 0x261a0e : 0x0a1220, 0.92);
      box.fillRoundedRect(900, y - 30, 340, 82, 12);
      box.lineStyle(active ? 2.5 : 1.5, COLOR.orange, active ? 1 : 0.45);
      box.strokeRoundedRect(900, y - 30, 340, 82, 12);
      this.content.add(box);

      const title = this.add.text(914, y - 21, mod.name, {
        fontFamily: FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: modUnlocked ? CSS.text : CSS.dim,
      });
      const desc = this.add.text(914, y + 3, mod.description, {
        fontFamily: FONT,
        fontSize: '12px',
        color: CSS.dim,
        wordWrap: { width: 205 },
      });
      const btn = new Button(
        this,
        1182,
        y + 10,
        modUnlocked ? (active ? 'ON' : 'OFF') : 'LOCKED',
        () => {
          if (!modUnlocked) return;
          saveMgr.toggleModifier(mod.id);
          audio.play('click');
          this.renderAll();
        },
        90,
        48,
        14,
        24,
      );
      if (!modUnlocked) btn.setAlpha(0.4);
      this.content.add([title, desc, btn]);
    });
  }

  private addSectionTitle(x: number, y: number, text: string, color: string): void {
    this.content.add(
      this.add.text(x, y, text, {
        fontFamily: FONT,
        fontSize: '17px',
        fontStyle: 'bold',
        color,
      }),
    );
  }
}
