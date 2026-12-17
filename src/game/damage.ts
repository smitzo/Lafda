import type { Fighter } from './types';

/** Health fractions where the next damage stage appears. */
export const DAMAGE_THRESHOLDS = [0.8, 0.6, 0.4, 0.2] as const;

/**
 * 0 = fresh, 1 = bruise, 2 = black eye + band-aid, 3 = torn trouser knee + ripped shirt,
 * 4 = messy hair + lost chappal. A pure function of health, so visuals never drift from it.
 */
export function damageStage(f: Pick<Fighter, 'hp' | 'maxHp'>): number {
  const frac = Math.max(0, f.hp) / f.maxHp;
  return DAMAGE_THRESHOLDS.filter((t) => frac < t).length;
}

/** Small per-fighter offsets so two beaten-up fighters do not look identical. Stable for an id. */
export function damageMarks(id: number): { bruiseX: number; bruiseY: number; tearY: number; tilt: number } {
  const h = (n: number): number => (((id * 2654435761 + n * 40503) >>> 0) % 1000) / 1000;
  return { bruiseX: -2 + h(1) * 6, bruiseY: 4 + h(2) * 4, tearY: 0.35 + h(3) * 0.3, tilt: -0.5 + h(4) };
}
