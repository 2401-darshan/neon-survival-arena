import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import type { JoystickSize } from '../save/schema';

export const SAFE_MARGIN = 24;

export function safeBounds() {
  return {
    left: SAFE_MARGIN,
    right: GAME_WIDTH - SAFE_MARGIN,
    top: SAFE_MARGIN,
    bottom: GAME_HEIGHT - SAFE_MARGIN,
  };
}

export function joystickRadiusFor(size: JoystickSize): number {
  if (size === 'small') return 52;
  if (size === 'large') return 92;
  return 70;
}
