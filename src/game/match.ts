import { createSide, tickAnger } from './anger';
import { callBhai, tickBhaiCooldowns } from './bhai';
import { sideAi } from './bot';
import { CHARACTERS, GULLY, MODES, STAGES } from './catalog';
import { STEP } from './constants';
import { updateEffects } from './effects';
import { ensureControl, inputFor, KO_END_DELAY, knockoutWinner, lastKoAge, updateFighter } from './fight';
import { createFighter } from './fighters';
import { rollEvent, startEvent, updateEvent } from './events';
import { callHelper, helperAi, updateHelpers } from './helpers';
import { applyIntro, INTRO, makeVariation } from './intro';
import { updateCutscene, updateProjectiles } from './projectiles';
import { separate } from './spacing';
import { createRng } from './rng';
import { applyStyle } from './moves';
import type { Match, MatchSetup, PlayerInput, Style, Phase } from './types';
import { cycleWeapon } from './weapons';

export interface MatchOptions {
  /** Let the AI control the player's side too (demo mode, tests, clip recording). */
  autoplay?: boolean;
  /** Player 2's input, when side B is played by a person (Dost mode). */
  input2?: PlayerInput;
}

/** The classic setup: 2 vs 2 gully fighters in the street. */
export const DEFAULT_SETUP: MatchSetup = { mode: 'gang', stage: 'gully', roster: { A: [], B: [] } };

export function createMatch(seed: number, setup: MatchSetup = DEFAULT_SETUP): Match {
  const rng = createRng(seed);
  const mode = MODES.get(setup.mode);
  STAGES.get(setup.stage);
  const m: Match = {
    seed,
    setup,
    rng,
    phase: 'title',
    time: 0,
    fightT: 0,
    fighters: [],
    projectiles: [],
    sides: { A: createSide(), B: createSide() },
    effects: [],
    flash: 0,
    intro: { t: 0, variation: makeVariation(rng) },
    controlledId: 0,
    rivalId: null,
    shake: 0,
    result: null,
    event: null,
    cutscene: null,
    helpers: [],
    askStyle: false,
    playerHelper: 'surprise',
    helperPool: [],
    stats: { topWeapon: -1, nukes: 0, helpers: [], playerThrows: 0, helpersA: 0 },
    nextId: 1,
  };
  for (const side of ['A', 'B'] as const) {
    const taken: string[] = [];
    for (let i = 0; i < mode.perSide; i++) {
      const character = CHARACTERS.find(setup.roster[side][i]) ?? GULLY;
      const name = character.fighterName(rng, side, taken);
      taken.push(name);
      m.fighters.push(createFighter(m.nextId++, side, name, rng, { character }));
    }
  }
  m.controlledId = m.fighters[0].id;
  if (mode.controllers.B === 'human') m.rivalId = m.fighters.find((f) => f.side === 'B')?.id ?? null;
  // Bots mostly brawl up close; some hang back and throw.
  for (const f of m.fighters) if (!isHumanFighter(m, f.id)) applyStyle(f, rng.chance(BOT_BRAWLER_SHARE) ? 'brawler' : 'thrower');
  applyIntro(m);
  return m;
}

/** True for a fighter a person at this device controls. */
export const isHumanFighter = (m: Match, id: number): boolean => id === m.controlledId || id === m.rivalId;

const NO_INPUT: PlayerInput = { move: 0, punch: false, throw: false, cycle: false, bhai: false, helper: false, dodge: false, skip: false };

/** Share of bot fighters that brawl rather than throw. */
const BOT_BRAWLER_SHARE = 0.65;

/** Applies the player's chosen fighting style to their fighter. */
export function setPlayerStyle(m: Match, style: Style): void {
  const me = m.fighters.find((f) => f.id === m.controlledId);
  if (me) applyStyle(me, style);
}

const afterIntro = (m: Match): Phase => (m.askStyle ? 'choose' : 'fight');

/** The player's answer to "hand to hand or throw?": applies it and starts the fight. */
export function chooseStyle(m: Match, style: Style): void {
  if (m.phase !== 'choose') return;
  setPlayerStyle(m, style);
  m.phase = 'fight';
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
  m.phase = afterIntro(m);
}

function stepIntro(m: Match, dt: number): void {
  m.intro.t += dt;
  // The "LAFDA!" slam shakes the screen once.
  if (m.intro.t >= INTRO.line2End && m.intro.t - dt < INTRO.line2End) m.shake = 12;
  applyIntro(m);
  if (m.intro.t >= INTRO.slamEnd) m.phase = afterIntro(m);
}

function stepFight(m: Match, dt: number, input: PlayerInput, opts: MatchOptions): void {
  const autoplay = opts.autoplay ?? false;
  // The nuke cutscene freezes the whole fight.
  if (updateCutscene(m, dt)) return;
  m.fightT += dt;
  tickAnger(m, dt);
  tickBhaiCooldowns(m, dt);
  if (!autoplay) {
    if (input.cycle) cycleWeapon(m.sides.A);
    if (input.bhai) callBhai(m, 'A');
    if (input.helper) callHelper(m, 'A', m.playerHelper);
  } else {
    sideAi(m, 'A', dt);
    helperAi(m, 'A', dt);
  }
  // A person plays side B: never let the AI act for them, even on a step without input.
  const p2 = m.rivalId !== null ? (opts.input2 ?? NO_INPUT) : undefined;
  if (p2) {
    if (p2.cycle) cycleWeapon(m.sides.B);
    if (p2.bhai) callBhai(m, 'B');
    if (p2.helper) callHelper(m, 'B', 'surprise');
  } else {
    sideAi(m, 'B', dt);
    helperAi(m, 'B', dt);
  }
  // Copy: bhais may join mid-loop.
  for (const f of [...m.fighters]) updateFighter(m, f, inputFor(m, f, dt, input, autoplay, p2), dt);
  separate(m);
  updateProjectiles(m, dt);
  updateHelpers(m, dt);
  ensureControl(m);
  const winner = knockoutWinner(m);
  if (winner) {
    if (lastKoAge(m) >= KO_END_DELAY) {
      m.result = { type: 'ko', winner };
      m.phase = 'over';
    }
    return;
  }
  const event = rollEvent(m, dt);
  if (event) {
    m.helpers = [];
    startEvent(m, event);
  }
}

function stepEvent(m: Match, dt: number): void {
  for (const f of m.fighters) if (f.state === 'ko') updateFighter(m, f, { move: 0, punch: false, throw: null }, dt);
  if (updateEvent(m, dt) && m.event) {
    m.result = { type: m.event.kind };
    m.phase = 'over';
  }
}

/** Advances the match by one fixed simulation step. */
export function stepMatch(m: Match, input: PlayerInput, opts: MatchOptions = {}, dt: number = STEP): void {
  m.time += dt;
  m.shake = Math.max(0, m.shake - 40 * dt);
  m.flash = Math.max(0, m.flash - 1.6 * dt);
  if (m.phase === 'intro') {
    if (input.skip) skipIntro(m);
    else stepIntro(m, dt);
  } else if (m.phase === 'fight') {
    stepFight(m, dt, input, opts);
  } else if (m.phase === 'event') {
    stepEvent(m, dt);
  } else if (m.phase === 'over' && !m.event) {
    for (const f of m.fighters) updateFighter(m, f, { move: 0, punch: false, throw: null }, dt);
    updateProjectiles(m, dt);
  }
  updateEffects(m, dt);
}
