import { FIGHTER, GROUND_Y } from './constants';
import { GRAVITY } from './physics';
import type { Fighter, WeaponId } from './types';
import { weapon } from './weapons';

/** Shortest lob: an uncharged throw lands this far away (or at the target if it is closer). */
export const MIN_THROW = 120;
/** A full charge overshoots the target by this factor. */
export const OVERSHOOT = 1.15;
/** Height above the feet where a thrown weapon leaves the hand. */
const HAND_HEIGHT = 86;

/** Where a throw with `power` (0..1) lands. With no target it flies forward. */
export function aimLanding(fromX: number, facing: 1 | -1, targetX: number | null, power: number): number {
  const p = Math.max(0, Math.min(1, power));
  if (targetX === null) return fromX + facing * (MIN_THROW + 380 * p);
  const dist = Math.abs(targetX - fromX);
  const dir = targetX >= fromX ? 1 : -1;
  const min = Math.min(MIN_THROW, dist);
  return fromX + dir * (min + (dist * OVERSHOOT - min) * p);
}

/** The charge that lands exactly on the target. */
export function idealPower(fromX: number, targetX: number): number {
  const dist = Math.abs(targetX - fromX);
  const min = Math.min(MIN_THROW, dist);
  const span = dist * OVERSHOOT - min;
  return span <= 0 ? 0 : Math.max(0, Math.min(1, (dist - min) / span));
}

/** Charge also makes the hit harder: x0.85 for a tap up to x1.25 at full charge. */
export function chargeDamage(power: number): number {
  return 0.85 + 0.4 * Math.max(0, Math.min(1, power));
}

export interface Arc {
  x: number;
  y: number;
  vx: number;
  vy: number;
  flight: number;
}

/** Initial position and velocity of a thrown weapon that comes down at `landX`. Shared by physics and the aim preview. */
export function planArc(f: Pick<Fighter, 'x' | 'facing' | 'depth' | 'look'>, id: WeaponId, landX: number): Arc {
  const w = weapon(id);
  const x = f.x + f.facing * 20;
  const y = GROUND_Y + f.depth - HAND_HEIGHT * f.look.scale;
  const dx = landX - x;
  const flight = Math.max(0.45, Math.min(w.airtime * 1.6, (w.airtime * Math.abs(dx)) / 500 + 0.25));
  // Falls back to roughly body height at the landing spot.
  const endY = GROUND_Y - FIGHTER.bodyH * 0.45;
  const vy = (endY - y - 0.5 * GRAVITY * flight * flight) / flight;
  return { x, y, vx: dx / flight, vy, flight };
}
