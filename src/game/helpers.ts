import { addAnger } from './anger';
import { applyHit } from './combat';
import { ARENA_MAX, ARENA_MIN, FIGHTER, GROUND_Y, PALETTE, WORLD_W } from './constants';
import { spawnText } from './effects';
import { enemySide, isActive, nearestEnemy, sideFighters } from './fighters';
import type { Fighter, Helper, HelperId, Match, SideId } from './types';

/** How a helper acts. A handful of reusable behaviours, so adding characters is mostly data and a drawing. */
export type HelperBehaviour =
  /** Runs straight across the street, hitting every enemy it passes once. */
  | { kind: 'runThrough'; speed: number; damage: number; knockback: number; word: string }
  /** Runs to the enemies and swings once, hitting everyone nearby. */
  | { kind: 'swing'; speed: number; radius: number; damage: number; knockback: number; word: string }
  /** Walks in next to the caller and cracks a long attack forward that stuns. */
  | { kind: 'crack'; speed: number; reach: number; damage: number; stun: number; word: string }
  /** Is thrown onto the nearest enemy and keeps biting for a while. */
  | { kind: 'latch'; flight: number; bites: number; every: number; damage: number; word: string }
  /** Never walks on: runs the bunker cutscene and drops the nuke on the enemy gang. */
  | { kind: 'nuke' };

export interface HelperDef {
  id: HelperId;
  name: string;
  /** Shout when it arrives. */
  line: string;
  /** Relative chance in a surprise roll. */
  weight: number;
  rare?: boolean;
  behaviour: HelperBehaviour;
  /** Other helpers that come along (e.g. Mummy and Papa together). */
  with?: HelperId[];
  /** Anger it costs; defaults to SURPRISE.cost. */
  cost?: number;
  /** Player level that adds it to the surprise pool and reveals its cheat code. */
  unlockLevel: number;
  /** Short description for unlock screens. */
  blurb: string;
}

/**
 * The surprise roster. Add a character by adding an entry here and a drawing in render/helpers.ts.
 * `with` lets a combo arrive together without a new behaviour.
 */
export const HELPERS: Record<HelperId, HelperDef> = {
  dogesh: {
    id: 'dogesh',
    unlockLevel: 1,
    blurb: 'Swag wala kutta: daudte hue sab ko kaatega',
    name: 'Dogesh Bhai',
    line: 'DOGESH BHAI AA GAYA!',
    weight: 30,
    behaviour: { kind: 'runThrough', speed: 470, damage: 10, knockback: 300, word: 'BHOW!' },
  },
  saanp: {
    id: 'saanp',
    unlockLevel: 2,
    blurb: 'Dushman pe gira do, teen baar dasega',
    name: 'Saanp',
    line: 'SAANP CHHOD DIYA!',
    weight: 25,
    behaviour: { kind: 'latch', flight: 0.6, bites: 3, every: 0.5, damage: 6, word: 'SSSS!' },
  },
  mummy: {
    id: 'mummy',
    unlockLevel: 1,
    blurb: 'Belan se aas-paas sab ki dhulai',
    name: 'Mummy',
    line: 'MUMMY KO BULAYA!',
    weight: 20,
    behaviour: { kind: 'swing', speed: 380, radius: 95, damage: 18, knockback: 380, word: 'BELAN!' },
  },
  papa: {
    id: 'papa',
    unlockLevel: 3,
    blurb: 'Belt ki ek SNAP, line mein sab stun',
    name: 'Papa',
    line: 'PAPA KO BULAYA!',
    weight: 15,
    behaviour: { kind: 'crack', speed: 300, reach: 300, damage: 12, stun: 0.9, word: 'SNAP!' },
  },
  parents: {
    id: 'parents',
    unlockLevel: 4,
    blurb: 'Mummy aur Papa ek saath (rare)',
    name: 'Mummy aur Papa',
    line: 'MUMMY-PAPA DONO AA GAYE!',
    weight: 10,
    rare: true,
    behaviour: { kind: 'swing', speed: 380, radius: 95, damage: 18, knockback: 380, word: 'BELAN!' },
    with: ['papa'],
  },
  tanashah: {
    id: 'tanashah',
    unlockLevel: 5,
    blurb: 'Bunker se ek button: seedha NUKE',
    name: 'Tanashah Uncle',
    line: 'TANASHAH UNCLE KO PHONE LAGAYA!',
    weight: 4,
    rare: true,
    cost: 80,
    behaviour: { kind: 'nuke' },
  },
};

/** Anger a helper costs. */
export const helperCost = (id: HelperId): number => HELPERS[id].cost ?? SURPRISE.cost;

export const SURPRISE = {
  /** Anger needed and spent per call. */
  cost: 35,
  /** Seconds before the same side can call again. */
  cooldown: 16,
  /** Bot side: chance per second to call once it can. */
  botChancePerSecond: 0.08,
} as const;

/** What a side brings: a fixed helper, or a random surprise each time. */
export type HelperPick = HelperId | 'surprise';

/** Can `side` call a helper now (a specific one, or any surprise)? */
export function canCallHelper(m: Match, side: SideId, id?: HelperId): boolean {
  const s = m.sides[side];
  const cost = id ? helperCost(id) : SURPRISE.cost;
  return m.phase === 'fight' && !m.cutscene && s.helperCd <= 0 && s.anger >= cost;
}

/** Weighted random roll over the roster. */
export function rollHelper(m: Match, side: SideId = 'A'): HelperId {
  // The player rolls from what they have unlocked; the other gang from the whole roster, which teases locked helpers.
  const pool = side === 'A' && m.helperPool.length > 0 ? m.helperPool : (Object.keys(HELPERS) as HelperId[]);
  const affordable = pool.filter((id) => helperCost(id) <= m.sides[side].anger);
  const defs = (affordable.length > 0 ? affordable : pool.filter((id) => helperCost(id) === SURPRISE.cost)).map((id) => HELPERS[id]);
  if (defs.length === 0) return 'dogesh';
  let r = m.rng.next() * defs.reduce((sum, d) => sum + d.weight, 0);
  for (const d of defs) {
    r -= d.weight;
    if (r <= 0) return d.id;
  }
  return defs[0].id;
}

function spawn(m: Match, id: HelperId, side: SideId, offset: number): void {
  const dir: 1 | -1 = side === 'A' ? 1 : -1;
  const caller = m.fighters.find((f) => (f.id === m.controlledId || f.id === m.rivalId) && f.side === side) ?? sideFighters(m, side).find(isActive);
  const b = HELPERS[id].behaviour;
  const edge = dir === 1 ? -70 - offset : WORLD_W + 70 + offset;
  const h: Helper = { id, side, dir, x: edge, depth: 12 + offset / 4, t: 0, phase: 'enter', hit: [], targetId: null, timer: 0 };
  if (b.kind === 'latch') {
    const target = caller ? nearestEnemy(m, caller) : null;
    if (!target) return;
    h.x = caller ? caller.x : edge;
    h.targetId = target.id;
    h.fromX = h.x;
  }
  m.helpers.push(h);
}

/** Calls a helper for `side`: pays the anger, shouts its line, and sends it (and any companions) in. */
export function callHelper(m: Match, side: SideId, pick: HelperPick = 'surprise'): HelperId | null {
  if (!canCallHelper(m, side, pick === 'surprise' ? undefined : pick)) return null;
  const id = pick === 'surprise' ? rollHelper(m, side) : pick;
  const def = HELPERS[id];
  const s = m.sides[side];
  addAnger(m, side, -helperCost(id));
  s.helperCd = SURPRISE.cooldown;
  m.stats.helpers.push(id);
  if (side === 'A') m.stats.helpersA++;
  if (def.behaviour.kind === 'nuke') startNuke(m, side);
  else {
    spawn(m, id === 'parents' ? 'mummy' : id, side, 0);
    for (const extra of def.with ?? []) spawn(m, extra, side, 70);
  }
  // Our side shouts in teal, theirs in red, so you know whose helper it is.
  spawnText(m, WORLD_W / 2, 200, def.line, def.rare ? PALETTE.yellow : side === 'A' ? PALETTE.teal : PALETTE.red, def.rare ? 40 : 34);
  if (def.rare) spawnText(m, WORLD_W / 2, 245, 'RARE!', PALETTE.red, 28);
  return id;
}

/** Tanashah Uncle: the bunker cutscene, then the bomb lands in the middle of the enemy gang. */
function startNuke(m: Match, side: SideId): void {
  const foes = enemiesOf(m, side);
  const x = foes.length ? foes.reduce((sum, f) => sum + f.x, 0) / foes.length : WORLD_W / 2;
  m.cutscene = { kind: 'nuke', t: 0, side, targetX: Math.min(900, Math.max(60, x)) };
  m.stats.nukes++;
}

function enemiesOf(m: Match, side: SideId): Fighter[] {
  return sideFighters(m, enemySide(side)).filter(isActive);
}

/** Where a swinging helper heads: the enemy closest to its own side's edge. */
function swingSpot(m: Match, h: Helper): number {
  const foes = enemiesOf(m, h.side);
  if (foes.length === 0) return WORLD_W / 2;
  const front = foes.reduce((a, b) => (b.x * h.dir < a.x * h.dir ? b : a));
  return front.x - h.dir * 40;
}

function leave(h: Helper, speed: number, dt: number): boolean {
  h.x -= h.dir * speed * dt;
  return h.x < -120 || h.x > WORLD_W + 120;
}

/** Advances every helper. Returns nothing; finished helpers are removed. */
export function updateHelpers(m: Match, dt: number): void {
  for (const s of ['A', 'B'] as const) m.sides[s].helperCd = Math.max(0, m.sides[s].helperCd - dt);
  m.helpers = m.helpers.filter((h) => !stepHelper(m, h, dt));
}

/** Returns true when the helper is done and should be removed. */
function stepHelper(m: Match, h: Helper, dt: number): boolean {
  h.t += dt;
  const b = HELPERS[h.id].behaviour;
  switch (b.kind) {
    case 'runThrough': {
      h.x += h.dir * b.speed * dt;
      for (const f of enemiesOf(m, h.side)) {
        if (!h.hit.includes(f.id) && Math.abs(f.x - h.x) < 30) {
          h.hit.push(f.id);
          applyHit(m, f, b.damage, h.dir, { knockback: b.knockback, word: b.word, shake: 6 });
        }
      }
      return h.x < -140 || h.x > WORLD_W + 140;
    }
    case 'swing': {
      if (h.phase === 'enter') {
        const spot = Math.min(ARENA_MAX, Math.max(ARENA_MIN, swingSpot(m, h)));
        const step = b.speed * dt;
        if (Math.abs(spot - h.x) <= step) {
          h.x = spot;
          h.phase = 'act';
          h.timer = 0;
        } else h.x += Math.sign(spot - h.x) * step;
        if (h.t > 4) h.phase = 'leave';
      } else if (h.phase === 'act') {
        h.timer += dt;
        if (h.timer >= 0.3 && h.hit.length === 0) {
          h.hit.push(-1);
          for (const f of enemiesOf(m, h.side)) {
            if (Math.abs(f.x - h.x) <= b.radius) applyHit(m, f, b.damage, f.x >= h.x ? 1 : -1, { knockback: b.knockback, word: b.word, shake: 8 });
          }
        }
        if (h.timer >= 0.75) h.phase = 'leave';
      } else return leave(h, b.speed, dt);
      return false;
    }
    case 'crack': {
      if (h.phase === 'enter') {
        const ally = sideFighters(m, h.side).filter(isActive).sort((p, q) => (p.x - q.x) * h.dir)[0];
        const spot = ally ? ally.x - h.dir * 30 : h.dir === 1 ? 150 : WORLD_W - 150;
        const target = Math.min(ARENA_MAX, Math.max(ARENA_MIN, spot));
        const step = b.speed * dt;
        if (Math.abs(target - h.x) <= step || h.t > 3) {
          h.phase = 'act';
          h.timer = 0;
        } else h.x += Math.sign(target - h.x) * step;
      } else if (h.phase === 'act') {
        h.timer += dt;
        if (h.timer >= 0.45 && h.hit.length === 0) {
          h.hit.push(-1);
          spawnText(m, h.x + h.dir * 60, GROUND_Y - 150, b.word, PALETTE.paper, 30);
          for (const f of enemiesOf(m, h.side)) {
            const ahead = (f.x - h.x) * h.dir;
            if (ahead > 0 && ahead <= b.reach) {
              applyHit(m, f, b.damage, h.dir, { knockback: 160, word: false, shake: 6 });
              if (f.state === 'hurt') f.stateT = FIGHTER.hurtTime - b.stun;
            }
          }
        }
        if (h.timer >= 1.0) h.phase = 'leave';
      } else return leave(h, b.speed, dt);
      return false;
    }
    case 'nuke':
      return true;
    case 'latch': {
      const target = m.fighters.find((f) => f.id === h.targetId);
      if (h.phase === 'enter') {
        const k = Math.min(1, h.t / b.flight);
        const to = target ? target.x : h.x;
        h.x = (h.fromX ?? h.x) + (to - (h.fromX ?? h.x)) * k;
        h.lift = Math.sin(Math.PI * k) * 120 + k * 70;
        if (k >= 1) {
          h.phase = 'act';
          h.timer = 0;
        }
      } else if (h.phase === 'act') {
        h.timer += dt;
        if (target) h.x = target.x;
        const due = Math.min(b.bites, Math.floor(h.timer / b.every) + 1);
        while (h.hit.length < due) {
          h.hit.push(h.hit.length);
          if (target && isActive(target)) applyHit(m, target, b.damage, h.dir, { knockback: 60, word: h.hit.length === 1 ? b.word : false, shake: 3 });
        }
        if (h.timer >= b.bites * b.every || !target || !isActive(target)) h.phase = 'leave';
        h.lift = 70;
      } else {
        h.lift = Math.max(0, (h.lift ?? 0) - 300 * dt);
        return leave(h, 260, dt);
      }
      return false;
    }
  }
}

/** Bot side calls a random surprise now and then once it can. */
export function helperAi(m: Match, side: SideId, dt: number): void {
  if (canCallHelper(m, side) && m.rng.chance(SURPRISE.botChancePerSecond * dt)) callHelper(m, side, 'surprise');
}

/**
 * Cheat codes typed into the cheat box. Each name summons that exact helper, at the same anger cost
 * and cooldown as E, so typing fast is a skill rather than a free win. Add aliases freely.
 */
export const CHEATS: Record<string, HelperId> = {
  dogesh: 'dogesh',
  dogeshbhai: 'dogesh',
  dog: 'dogesh',
  kutta: 'dogesh',
  saanp: 'saanp',
  snake: 'saanp',
  naag: 'saanp',
  mummy: 'mummy',
  mom: 'mummy',
  maa: 'mummy',
  mumma: 'mummy',
  papa: 'papa',
  dad: 'papa',
  pappa: 'papa',
  tanashah: 'tanashah',
  tanashahuncle: 'tanashah',
  uncle: 'tanashah',
  nuke: 'tanashah',
  kimjong: 'tanashah',
  momdad: 'parents',
  mompapa: 'parents',
  mummypapa: 'parents',
  parents: 'parents',
};

/** Normalises what was typed: lower case, letters only, so "Mom Dad!" works. */
export function cheatHelper(typed: string): HelperId | null {
  return CHEATS[typed.toLowerCase().replace(/[^a-z]/g, '')] ?? null;
}

/** Tries a typed cheat for the player's side and shows the result on screen. Returns the helper called, if any. */
export function tryCheat(m: Match, typed: string): HelperId | null {
  const id = cheatHelper(typed);
  const s = m.sides.A;
  let reason: string | null = null;
  if (!id) reason = 'GALAT CODE!';
  else if (m.phase !== 'fight') reason = null;
  else if (s.helperCd > 0) reason = `RUKO ${Math.ceil(s.helperCd)}s!`;
  else if (s.anger < helperCost(id)) reason = `GUSSA KAM HAI! (${helperCost(id)} chahiye)`;
  if (reason) {
    spawnText(m, WORLD_W / 2, 200, reason, PALETTE.paper, 30);
    return null;
  }
  return id ? callHelper(m, 'A', id) : null;
}
