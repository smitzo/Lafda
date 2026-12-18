import { CHARACTERS, GULLY } from './catalog';
import { FIGHTER } from './constants';
import type { Character } from './content/character';
import { makeLook } from './look';
import { STYLES } from './moves';
import type { Rng } from './rng';
import type { Build, Fighter, Match, SideId, Style } from './types';

export interface FighterOptions {
  x?: number;
  maxHp?: number;
  style?: Style;
  build?: Build;
  /** Who this fighter is; defaults to an ordinary gully fighter. */
  character?: Character;
}

export function createFighter(id: number, side: SideId, name: string, rng: Rng, opts: FighterOptions = {}): Fighter {
  const character = opts.character ?? GULLY;
  const maxHp = Math.round((opts.maxHp ?? FIGHTER.maxHp) * STYLES[opts.style ?? 'brawler'].hpScale * character.stats.hpScale);
  return {
    id,
    side,
    name,
    characterId: character.id,
    look: opts.character ? character.look(rng, side) : makeLook(rng, side, opts.build),
    x: opts.x ?? 0,
    depth: 0,
    vx: 0,
    facing: side === 'A' ? 1 : -1,
    hp: maxHp,
    maxHp,
    state: 'idle',
    stateT: 0,
    punchCd: 0,
    punchPending: false,
    throwCd: 0,
    throwPending: null,
    throwPower: 1,
    charge: null,
    dodgeCd: 0,
    dodgeDir: 1,
    style: opts.style ?? 'brawler',
    combo: 0,
    comboT: 0,
    kickCd: 0,
    isBhai: false,
    arrival: null,
    walkPhase: 0,
    koY: 0,
    koVy: 0,
    koAngle: 0,
    ai: { thinkT: 0, move: 0, punch: false, throw: null, dodge: false, melee: null, gap: rng.range(40, 54) },
  };
}

export const isAlive = (f: Fighter): boolean => f.state !== 'ko';
/** Standing and already in the fight (not still arriving). Only active fighters hit or get hit. */
export const isActive = (f: Fighter): boolean => isAlive(f) && f.arrival === null;
export const enemySide = (side: SideId): SideId => (side === 'A' ? 'B' : 'A');

export function sideFighters(m: Match, side: SideId, aliveOnly = false): Fighter[] {
  return m.fighters.filter((f) => f.side === side && (!aliveOnly || isAlive(f)));
}

export function nearestEnemy(m: Match, f: Fighter): Fighter | null {
  let best: Fighter | null = null;
  let bestDist = Infinity;
  for (const o of m.fighters) {
    if (o.side === f.side || !isActive(o)) continue;
    const d = Math.abs(o.x - f.x);
    if (d < bestDist) {
      bestDist = d;
      best = o;
    }
  }
  return best;
}

export function sideHealth(m: Match, side: SideId): { hp: number; max: number } {
  let hp = 0;
  let max = 0;
  for (const f of sideFighters(m, side)) {
    hp += Math.max(0, f.hp);
    max += f.maxHp;
  }
  return { hp, max };
}

/** The character a fighter plays (stats, name, later its moves). */
export const characterOf = (f: Fighter): Character => CHARACTERS.find(f.characterId) ?? GULLY;
