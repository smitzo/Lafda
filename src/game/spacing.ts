import { ARENA_MAX, ARENA_MIN } from './constants';
import { isActive } from './fighters';
import type { Fighter, Match } from './types';

export const SPACING = {
  /** Minimum gap between two standing fighters of the same gang. */
  ally: 46,
  /** Minimum gap between rivals; just under punch range so melee still connects. */
  enemy: 38,
  /** Fraction of the overlap resolved per step; soft so pushes look like shoving, not snapping. */
  stiffness: 0.35,
} as const;

const takesSpace = (f: Fighter): boolean => isActive(f) && f.state !== 'flee';

/** Pushes overlapping fighters apart so the crowd stays readable. */
export function separate(m: Match): void {
  const crowd = m.fighters.filter(takesSpace).sort((a, b) => a.x - b.x || a.id - b.id);
  for (let i = 0; i < crowd.length; i++) {
    for (let j = i + 1; j < crowd.length; j++) {
      const a = crowd[i];
      const b = crowd[j];
      const min = a.side === b.side ? SPACING.ally : SPACING.enemy;
      const gap = b.x - a.x;
      if (gap >= min) break;
      const total = (min - gap) * SPACING.stiffness;
      // Split the push; whatever one side cannot take because of a wall goes to the other.
      const aMove = Math.min(total / 2, a.x - ARENA_MIN);
      const bMove = Math.min(total - aMove, ARENA_MAX - b.x);
      a.x -= aMove + Math.max(0, total - aMove - bMove);
      a.x = Math.max(ARENA_MIN, a.x);
      b.x += bMove;
    }
  }
}

/** True when a teammate already stands between this fighter and its target, i.e. it is in the back row. */
export function blockedByAlly(m: Match, f: Fighter, target: Fighter): boolean {
  const lo = Math.min(f.x, target.x);
  const hi = Math.max(f.x, target.x);
  return m.fighters.some((o) => o !== f && o.side === f.side && takesSpace(o) && o.x > lo && o.x < hi);
}
