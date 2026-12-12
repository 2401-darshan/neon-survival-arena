import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './constants';
import { COLOR } from './palette';
import { BootScene } from '../scenes/BootScene';
import { CreditsScene } from '../scenes/CreditsScene';
import { DebugScene } from '../scenes/DebugScene';
import { GameOverScene } from '../scenes/GameOverScene';
import { GameScene } from '../scenes/GameScene';
import { HangarScene } from '../scenes/HangarScene';
import { HudScene } from '../scenes/HudScene';
import { LevelUpScene } from '../scenes/LevelUpScene';
import { MenuScene } from '../scenes/MenuScene';
import { PauseScene } from '../scenes/PauseScene';
import { PreloadScene } from '../scenes/PreloadScene';
import { SettingsScene } from '../scenes/SettingsScene';

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: COLOR.bg,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: {
    antialias: true,
    roundPixels: true,
    powerPreference: 'high-performance',
  },
  input: {
    activePointers: 3, // multi-touch: joystick plus dash button
    gamepad: true,
  },
  disableContextMenu: true,
  banner: false,
  // Order = draw order: later scenes render on top.
  scene: [
    BootScene,
    PreloadScene,
    MenuScene,
    HangarScene,
    SettingsScene,
    CreditsScene,
    GameScene,
    HudScene,
    LevelUpScene,
    PauseScene,
    GameOverScene,
    DebugScene,
  ],
};
