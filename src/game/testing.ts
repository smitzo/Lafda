import { STEP } from './constants';
import { stepMatch } from './match';
import type { Match, PlayerInput } from './types';

export const IDLE: PlayerInput = { move: 0, punch: false, throw: false, cycle: false, bhai: false, helper: false, dodge: false, skip: false };

export const press = (keys: Partial<PlayerInput>): PlayerInput => ({ ...IDLE, ...keys });

/** Runs the simulation for `seconds` of game time. Test helper only. */
export function run(m: Match, seconds: number, input: PlayerInput = IDLE, autoplay = false): void {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) stepMatch(m, input, { autoplay });
}

export function runUntil(m: Match, done: (m: Match) => boolean, maxSeconds: number, input: PlayerInput = IDLE, autoplay = false): number {
  let t = 0;
  while (!done(m) && t < maxSeconds) {
    stepMatch(m, input, { autoplay });
    t += STEP;
  }
  return t;
}
