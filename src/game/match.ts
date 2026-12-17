import { NAMES_A, NAMES_B, STEP } from './constants';
import { updateEffects } from './effects';
import { ensureControl, inputFor, KO_END_DELAY, knockoutWinner, lastKoAge, updateFighter } from './fight';
import { createFighter } from './fighters';
import { applyIntro, INTRO, makeVariation } from './intro';
import { createRng } from './rng';
import type { Match, PlayerInput, SideId } from './types';

export interface MatchOptions {
  /** Let the AI control the player's side too (demo mode, tests, clip recording). */
  autoplay?: boolean;
}

export function createMatch(seed: number): Match {
  const rng = createRng(seed);
  const m: Match = {
    seed,
    rng,
    phase: 'title',
    time: 0,
    fightT: 0,
    fighters: [],
    effects: [],
    intro: { t: 0, variation: makeVariation(rng) },
    controlledId: 0,
    shake: 0,
    result: null,
    nextId: 1,
  };
  const names: Record<SideId, readonly string[]> = { A: NAMES_A, B: NAMES_B };
  for (const side of ['A', 'B'] as const) {
    const pool = [...names[side]];
    for (let i = 0; i < 2; i++) {
      const name = pool.splice(rng.int(0, pool.length - 1), 1)[0];
      m.fighters.push(createFighter(m.nextId++, side, name, rng));
    }
  }
  m.controlledId = m.fighters[0].id;
  applyIntro(m);
  return m;
}

export function startIntro(m: Match): void {
  m.phase = 'intro';
  m.intro.t = 0;
  applyIntro(m);
}

export function skipIntro(m: Match): void {
  if (m.phase !== 'intro') return;
  m.intro.t = INTRO.slamEnd;
  applyIntro(m);
  m.phase = 'fight';
}

function stepIntro(m: Match, dt: number): void {
  m.intro.t += dt;
  // The "LAFDA!" slam shakes the screen once.
  if (m.intro.t >= INTRO.line2End && m.intro.t - dt < INTRO.line2End) m.shake = 12;
  applyIntro(m);
  if (m.intro.t >= INTRO.slamEnd) m.phase = 'fight';
}

function stepFight(m: Match, dt: number, input: PlayerInput, opts: MatchOptions): void {
  m.fightT += dt;
  for (const f of m.fighters) updateFighter(m, f, inputFor(m, f, dt, input, opts.autoplay ?? false), dt);
  ensureControl(m);
  const winner = knockoutWinner(m);
  if (winner && lastKoAge(m) >= KO_END_DELAY) {
    m.result = { type: 'ko', winner };
    m.phase = 'over';
  }
}

/** Advances the match by one fixed simulation step. */
export function stepMatch(m: Match, input: PlayerInput, opts: MatchOptions = {}, dt: number = STEP): void {
  m.time += dt;
  m.shake = Math.max(0, m.shake - 40 * dt);
  if (m.phase === 'intro') {
    if (input.skip) skipIntro(m);
    else stepIntro(m, dt);
  } else if (m.phase === 'fight') {
    stepFight(m, dt, input, opts);
  } else if (m.phase === 'over') {
    for (const f of m.fighters) updateFighter(m, f, { move: 0, punch: false }, dt);
  }
  updateEffects(m, dt);
}
