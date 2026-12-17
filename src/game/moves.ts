import type { Fighter, Match, MeleeId, Style } from './types';

export interface MeleeMove {
  /** Reach in front of the body centre. */
  range: number;
  damage: number;
  /** Hit window, in seconds into the move. A move lands at most once. */
  hitFrom: number;
  hitTo: number;
  duration: number;
  cooldown: number;
  knockback: number;
  /** Forward speed while the move plays (flying kick). */
  lunge: number;
  /** Fixed impact word, or null for a random one. */
  word: string | null;
  shake: number;
}

/** Close-combat moves. Data only: fight.ts plays them, render/fighter.ts poses them. */
export const MELEE: Record<MeleeId, MeleeMove> = {
  punch: { range: 58, damage: 5, hitFrom: 0.11, hitTo: 0.11, duration: 0.24, cooldown: 0.5, knockback: 240, lunge: 0, word: null, shake: 4 },
  kick: { range: 76, damage: 8, hitFrom: 0.17, hitTo: 0.2, duration: 0.4, cooldown: 0.75, knockback: 420, lunge: 0, word: 'DHISHOOM!', shake: 7 },
  flykick: { range: 62, damage: 11, hitFrom: 0.1, hitTo: 0.42, duration: 0.55, cooldown: 1.3, knockback: 560, lunge: 360, word: 'HAIYAA!', shake: 9 },
};

/** Height of a flying kick at time t into it. */
export function flykickHeight(t: number): number {
  const d = MELEE.flykick.duration;
  return t >= d ? 0 : Math.sin((Math.PI * Math.min(t, d)) / d) * 58;
}

/** Punches chained within this window build a combo; the brawler's third is a kick. */
export const COMBO_WINDOW = 0.65;

export interface StyleDef {
  label: string;
  hpScale: number;
  punchScale: number;
  throwCdScale: number;
  chargeTimeScale: number;
  speedScale: number;
  /** Punch-punch-kick and dodge-into-flying-kick. */
  kicks: boolean;
  /** Rage puts a stone, then a brick, in the fist. */
  armed: boolean;
}

export const STYLES: Record<Style, StyleDef> = {
  brawler: { label: 'Haath se', hpScale: 1.2, punchScale: 1, throwCdScale: 1.4, chargeTimeScale: 1, speedScale: 1, kicks: true, armed: true },
  thrower: { label: 'Dimaag se', hpScale: 0.95, punchScale: 0.75, throwCdScale: 0.6, chargeTimeScale: 0.7, speedScale: 1.08, kicks: false, armed: false },
};

/** Rage-armed melee: what is in the fist and how much it adds. */
export const ARMED = [
  { anger: 40, item: 'brick', bonus: 4, word: 'EENT SE!' },
  { anger: 20, item: 'stone', bonus: 2, word: null },
] as const;

export type ArmedItem = (typeof ARMED)[number]['item'];

export function armedWith(m: Match, f: Fighter): (typeof ARMED)[number] | null {
  if (!STYLES[f.style].armed) return null;
  const anger = m.sides[f.side].anger;
  return ARMED.find((a) => anger >= a.anger) ?? null;
}

/** Applies a style to a fighter: scales health, keeps the health fraction. */
export function applyStyle(f: Fighter, style: Style): void {
  const frac = f.hp / f.maxHp;
  const base = f.maxHp / STYLES[f.style].hpScale;
  f.style = style;
  f.maxHp = Math.round(base * STYLES[style].hpScale);
  f.hp = f.maxHp * frac;
}
