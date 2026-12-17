import { GROUND_Y, PALETTE } from './constants';
import { spawnText } from './effects';
import { isAlive } from './fighters';
import type { EventKind, Match } from './types';

export const EVENTS = {
  /** No random ending before this many seconds of fighting. */
  minFightT: 25,
  /** Chance per second of an ending once the minimum has passed. */
  chancePerSecond: 0.025,
  /** The police always turn up eventually, so no fight runs forever. */
  policeAt: 150,
  duration: 3.6,
  fleeSpeed: 330,
} as const;

export const EVENT_LINES: Record<EventKind, { shout: string; line: string }> = {
  mummy: { shout: 'MUMMY AA GAYI!!', line: 'Belan dekha hai?! Ghar chalo!' },
  papa: { shout: 'PAPA AA GAYE!!', line: 'Belt nikalun kya?!' },
  police: { shout: 'POLICE!! BHAAGO!', line: 'Kya ho raha hai yahan?!' },
};

/** Relative odds of each random ending. */
export const EVENT_WEIGHTS: Record<EventKind, number> = { mummy: 45, papa: 30, police: 25 };

function pickEvent(m: Match): EventKind {
  const kinds = Object.keys(EVENT_WEIGHTS) as EventKind[];
  let roll = m.rng.range(0, kinds.reduce((sum, k) => sum + EVENT_WEIGHTS[k], 0));
  for (const k of kinds) {
    roll -= EVENT_WEIGHTS[k];
    if (roll < 0) return k;
  }
  return 'mummy';
}

/** Decides whether a random ending starts this step. Returns the kind, or null. */
export function rollEvent(m: Match, dt: number): EventKind | null {
  if (m.fightT >= EVENTS.policeAt) return 'police';
  if (m.fightT < EVENTS.minFightT) return null;
  if (!m.rng.chance(EVENTS.chancePerSecond * dt)) return null;
  return pickEvent(m);
}

export function startEvent(m: Match, kind: EventKind): void {
  const dir = m.rng.chance(0.5) ? 1 : -1;
  m.event = { kind, t: 0, x: dir === 1 ? -60 : 1020, dir };
  m.phase = 'event';
  m.projectiles = [];
  m.shake = Math.max(m.shake, 10);
  spawnText(m, 480, 170, EVENT_LINES[kind].shout, PALETTE.yellow, 58);
  for (const f of m.fighters) {
    if (!isAlive(f)) continue;
    f.arrival = null;
    f.state = 'flee';
    f.stateT = 0;
    // Parents: each gang runs home to its own side. Police: everyone scatters any way they can.
    if (kind !== 'police') f.facing = f.side === 'A' ? -1 : 1;
    else f.facing = m.rng.chance(0.5) ? 1 : -1;
  }
}

/** Runs the ending: NPC walks in, fighters flee off-screen. Returns true when it is over. */
export function updateEvent(m: Match, dt: number): boolean {
  const e = m.event;
  if (!e) return true;
  e.t += dt;
  const target = e.dir === 1 ? 300 : 660;
  e.x += (target - e.x) * Math.min(1, dt * 2.2);
  for (const f of m.fighters) {
    if (f.state !== 'flee') continue;
    f.stateT += dt;
    // A short startled pause, then sprint.
    if (f.stateT > 0.35) {
      f.x += f.facing * EVENTS.fleeSpeed * dt;
      f.walkPhase += dt * 20;
    }
  }
  if (e.t > 0.8 && e.t - dt <= 0.8) spawnText(m, e.x, GROUND_Y - 170, EVENT_LINES[e.kind].line, PALETTE.paper, 30);
  // Papa only snaps the belt; nobody is actually hit.
  if (e.kind === 'papa') {
    for (const at of [1.5, 2.4]) if (e.t > at && e.t - dt <= at) spawnText(m, e.x + e.dir * 50, GROUND_Y - 140, 'SNAP!', PALETTE.yellow, 40);
  }
  return e.t >= EVENTS.duration;
}
