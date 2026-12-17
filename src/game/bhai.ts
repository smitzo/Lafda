import { ARENA_MAX, ARENA_MIN, GROUND_Y, PALETTE } from './constants';
import { spawnDust, spawnText } from './effects';
import { createFighter, sideFighters } from './fighters';
import { SPACING } from './spacing';
import type { ArrivalStyle, Fighter, Match, SideId } from './types';

export const BHAI = {
  max: 3,
  cooldown: 7,
  hp: 145,
  arriveTime: 1.1,
} as const;

const BHAI_NAMES = ['Shera', 'Tiger', 'Chotu', 'Pehelwan', 'Bullet', 'Kaalia'] as const;
const ARRIVAL_LINES = ['BHAI AA GAYA!', 'KAUN HAI BE?!', 'KISKO MAARA?!', 'CHAL HAT!'] as const;
const STYLES: readonly ArrivalStyle[] = ['run', 'bike', 'auto'];

export function bhaisLeft(m: Match, side: SideId): number {
  return BHAI.max - m.sides[side].bhaisCalled;
}

export function canCallBhai(m: Match, side: SideId): boolean {
  const s = m.sides[side];
  return s.bhaisCalled < BHAI.max && s.bhaiCd <= 0 && sideFighters(m, side, true).length > 0;
}

/** Bhais stop just behind the rearmost standing teammate, so they never land on someone. */
export function landingSpot(m: Match, side: SideId): number {
  const mates = sideFighters(m, side).filter((f) => f.state !== 'ko');
  const gap = SPACING.ally + 4;
  if (side === 'A') {
    const rear = Math.min(...mates.map((f) => (f.arrival ? f.arrival.toX : f.x)), 400);
    return Math.max(ARENA_MIN + 10, rear - gap - m.rng.range(0, 12));
  }
  const rear = Math.max(...mates.map((f) => (f.arrival ? f.arrival.toX : f.x)), 560);
  return Math.min(ARENA_MAX - 10, rear + gap + m.rng.range(0, 12));
}

/** Calls a bhai in from that side's edge of the street. Returns the new fighter, or null if not allowed. */
export function callBhai(m: Match, side: SideId): Fighter | null {
  if (!canCallBhai(m, side)) return null;
  const s = m.sides[side];
  s.bhaisCalled++;
  s.bhaiCd = BHAI.cooldown;
  const style = m.rng.pick(STYLES);
  const fromX = side === 'A' ? -90 : 1050;
  const toX = landingSpot(m, side);
  const f = createFighter(m.nextId++, side, m.rng.pick(BHAI_NAMES), m.rng, { x: fromX, maxHp: BHAI.hp, build: 'bhai', style: 'brawler' });
  f.isBhai = true;
  // Spread bhais across depth lanes so a crowd still reads as separate people.
  f.depth = [-20, 22, 2][(s.bhaisCalled - 1) % 3];
  f.arrival = { style, t: 0, fromX, toX };
  f.state = 'walk';
  m.fighters.push(f);
  return f;
}

/** Moves arriving bhais in. When one lands, it joins the fight and its ride leaves as an effect. */
export function updateArrival(m: Match, f: Fighter, dt: number): void {
  const a = f.arrival;
  if (!a) return;
  a.t += dt;
  const p = Math.min(a.t / BHAI.arriveTime, 1);
  const eased = 1 - (1 - p) * (1 - p);
  f.x = a.fromX + (a.toX - a.fromX) * eased;
  f.facing = a.toX > a.fromX ? 1 : -1;
  f.walkPhase += dt * 16;
  if (p >= 1) {
    f.arrival = null;
    f.state = 'idle';
    spawnText(m, f.x, GROUND_Y - 150, m.rng.pick(ARRIVAL_LINES), PALETTE.paper, 34);
    spawnDust(m, f.x, GROUND_Y + f.depth, 6);
    if (a.style !== 'run') {
      // The ride turns around and leaves the way it came.
      const back = f.facing === 1 ? -1 : 1;
      m.effects.push({ kind: 'vehicle', x: f.x, y: GROUND_Y + f.depth, vx: back * 560, vy: 0, t: 0, ttl: 1.2, style: a.style, facing: back });
    }
  }
}

export function tickBhaiCooldowns(m: Match, dt: number): void {
  for (const side of ['A', 'B'] as const) m.sides[side].bhaiCd = Math.max(0, m.sides[side].bhaiCd - dt);
}

