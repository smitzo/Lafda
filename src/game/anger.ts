import type { Match, SideId, SideState } from './types';

export const ANGER = {
  max: 100,
  /** Slow passive build-up so every fight escalates eventually. */
  perSecond: 0.75,
  perDamageTaken: 0.2,
  perDamageDealt: 0.1,
} as const;

export function createSide(): SideState {
  return { anger: 0, bhaisCalled: 0, bhaiCd: 0, helperCd: 0, selected: null };
}

export function addAnger(m: Match, side: SideId, amount: number): void {
  const s = m.sides[side];
  s.anger = Math.max(0, Math.min(ANGER.max, s.anger + amount));
}

export function tickAnger(m: Match, dt: number): void {
  addAnger(m, 'A', ANGER.perSecond * dt);
  addAnger(m, 'B', ANGER.perSecond * dt);
}
