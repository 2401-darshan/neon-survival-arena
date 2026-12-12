import { UPGRADE_TUNING, xpToNext } from '../data/upgrades';
import type { ChassisId, ModifierId } from '../save/schema';

export interface JoystickState {
  active: boolean;
  baseX: number;
  baseY: number;
  knobX: number;
  knobY: number;
  radius: number;
}

export interface BuildSlot {
  id: string;
  shortName: string;
  level: number;
  color: number;
  evolved?: boolean;
}

export interface BossHudState {
  active: boolean;
  name: string;
  hp: number;
  maxHp: number;
}

/** Plain shared state for one run. The HUD reads it every frame; no events needed. */
export interface RunState {
  hp: number;
  maxHp: number;
  level: number;
  xp: number;
  xpToNext: number;
  rerolls: number;
  time: number;
  score: number;
  kills: number;
  comboMultiplier: number;
  comboTimer: number;
  comboWindow: number;
  dashCooldown: number;
  dashCooldownMax: number;
  dashCharges: number;
  dashMaxCharges: number;
  touch: boolean;
  joystick: JoystickState;
  weapons: BuildSlot[];
  passives: BuildSlot[];
  boss: BossHudState;
  warningText: string;
  warningTimer: number;
  endlessMode: boolean;
  chassisId: ChassisId;
  activeModifiers: ModifierId[];
  qualityLow: boolean;
  tutorialTimer: number;
}

export function createRunState(
  touch: boolean,
  chassisId: ChassisId = 'halo-7',
  activeModifiers: ModifierId[] = [],
): RunState {
  return {
    hp: 100,
    maxHp: 100,
    level: 1,
    xp: 0,
    xpToNext: xpToNext(1),
    rerolls: UPGRADE_TUNING.startingRerolls,
    time: 0,
    score: 0,
    kills: 0,
    comboMultiplier: 1,
    comboTimer: 0,
    comboWindow: 3.5,
    dashCooldown: 0,
    dashCooldownMax: 3,
    dashCharges: 1,
    dashMaxCharges: 1,
    touch,
    joystick: { active: false, baseX: 0, baseY: 0, knobX: 0, knobY: 0, radius: 70 },
    weapons: [],
    passives: [],
    boss: { active: false, name: '', hp: 0, maxHp: 1 },
    warningText: '',
    warningTimer: 0,
    endlessMode: false,
    chassisId,
    activeModifiers,
    qualityLow: false,
    tutorialTimer: 0,
  };
}
