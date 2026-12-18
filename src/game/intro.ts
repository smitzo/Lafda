import { CHALLENGE_LINES, ITEMS, REPLY_LINES } from './constants';
import type { Rng } from './rng';
import type { Fighter, IntroVariation, Match, SideId } from './types';

/** Intro timeline in seconds. The sequence is the game's signature, so it never changes shape. */
export const INTRO = {
  walkEnd: 2.0,
  bumpEnd: 2.8,
  line1End: 4.1,
  line2End: 5.4,
  slamEnd: 6.4,
} as const;

/** Fight start positions per side, front fighter first. */
export const START_X: Record<SideId, readonly number[]> = { A: [330, 252], B: [630, 708] };
export const FIGHT_DEPTH: Record<SideId, readonly number[]> = { A: [10, -14], B: [14, -10] };

const WALK = {
  A: { front: [-70, 466], back: [-160, 392] },
  B: { front: [1030, 494], back: [1120, 568] },
} as const;
const INTRO_DEPTH: Record<SideId, number> = { A: 10, B: -8 };

export function makeVariation(rng: Rng): IntroVariation {
  const item = rng.pick(ITEMS);
  return {
    bumperA: rng.int(0, 1),
    bumperB: rng.int(0, 1),
    victim: rng.chance(0.5) ? 'A' : 'B',
    item,
    line1: rng.pick(CHALLENGE_LINES).replace('{item}', item),
    line2: rng.pick(REPLY_LINES).replace('{item}', item),
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

export function indexInSide(m: Match, f: Fighter): number {
  return m.fighters.filter((o) => o.side === f.side).indexOf(f);
}

export function isBumper(m: Match, f: Fighter): boolean {
  const v = m.intro.variation;
  // A 1 vs 1 gang has only one fighter, who is always the one who bumps.
  const count = m.fighters.filter((o) => o.side === f.side && !o.isBhai).length;
  return indexInSide(m, f) === Math.min(f.side === 'A' ? v.bumperA : v.bumperB, count - 1);
}

/** Positions every fighter for the current intro time. Pure function of time and variation. */
export function applyIntro(m: Match): void {
  const t = m.intro.t;
  const sideCounts: Record<SideId, number> = { A: 0, B: 0 };
  for (const f of m.fighters) {
    const idx = sideCounts[f.side]++;
    const front = isBumper(m, f);
    const path = front ? WALK[f.side].front : WALK[f.side].back;
    const dirToCenter = f.side === 'A' ? 1 : -1;
    const startX = START_X[f.side][idx] ?? START_X[f.side][0];
    const fightDepth = FIGHT_DEPTH[f.side][idx] ?? 0;

    if (t < INTRO.walkEnd) {
      const p = t / INTRO.walkEnd;
      f.x = lerp(path[0], path[1], p);
      f.depth = INTRO_DEPTH[f.side];
      f.facing = dirToCenter;
      f.state = 'walk';
      f.walkPhase = t * 11;
    } else if (t < INTRO.line2End) {
      // Bump recoil: front pair springs apart a little, then everyone stares.
      const since = t - INTRO.walkEnd;
      const recoil = front ? Math.min(since / 0.18, 1) * 12 * Math.exp(-since * 2) : 0;
      f.x = path[1] - dirToCenter * recoil;
      f.depth = INTRO_DEPTH[f.side];
      f.facing = dirToCenter;
      f.state = 'idle';
    } else {
      const p = easeOut(Math.min((t - INTRO.line2End) / ((INTRO.slamEnd - INTRO.line2End) * 0.7), 1));
      f.x = lerp(path[1], startX, p);
      f.depth = lerp(INTRO_DEPTH[f.side], fightDepth, p);
      f.facing = dirToCenter;
      f.state = p < 1 ? 'walk' : 'idle';
      f.walkPhase = t * 9;
    }
  }
}
