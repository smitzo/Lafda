import { ALLY_TUNING, BOT_TUNING, botInput } from './bot';
import { resolvePunch, updateKo } from './combat';
import { ARENA_MAX, ARENA_MIN, FIGHTER } from './constants';
import { enemySide, isAlive, nearestEnemy, sideFighters } from './fighters';
import type { Fighter, FighterInput, Match, SideId } from './types';

/** How long after the last knockout the match waits before showing results. */
export const KO_END_DELAY = 1.3;

/** Picks an input source for every fighter: the player's controlled fighter, otherwise AI. */
export function inputFor(m: Match, f: Fighter, dt: number, player: FighterInput, autoplay: boolean): FighterInput {
  if (f.id === m.controlledId && !autoplay) return player;
  return botInput(m, f, dt, f.side === 'A' ? ALLY_TUNING : BOT_TUNING);
}

export function updateFighter(m: Match, f: Fighter, input: FighterInput, dt: number): void {
  f.stateT += dt;
  f.punchCd = Math.max(0, f.punchCd - dt);

  if (f.state === 'ko') {
    updateKo(m, f, dt);
    f.x += f.vx * dt;
    f.vx *= Math.exp(-(f.koY < 0 ? 0.5 : 6) * dt);
    return;
  }

  const target = nearestEnemy(m, f);
  if (target) f.facing = target.x >= f.x ? 1 : -1;

  let move = 0;
  if (f.state === 'hurt') {
    if (f.stateT >= FIGHTER.hurtTime) f.state = 'idle';
  } else if (f.state === 'punch') {
    if (f.punchPending && f.stateT >= FIGHTER.punchHitAt) {
      f.punchPending = false;
      resolvePunch(m, f);
    }
    if (f.stateT >= FIGHTER.punchDuration) f.state = 'idle';
  } else {
    move = input.move;
    // Do not walk through the nearest enemy.
    if (target && move === f.facing && Math.abs(target.x - f.x) < 30) move = 0;
    if (input.punch && f.punchCd <= 0) {
      f.state = 'punch';
      f.stateT = 0;
      f.punchCd = FIGHTER.punchCooldown;
      f.punchPending = true;
    } else {
      f.state = move !== 0 ? 'walk' : 'idle';
    }
  }

  if (move !== 0) f.walkPhase += dt * 12;
  f.x += (move * FIGHTER.speed + f.vx) * dt;
  f.vx *= Math.exp(-9 * dt);
  f.x = Math.min(ARENA_MAX, Math.max(ARENA_MIN, f.x));
}

/** Hands player control to the next standing teammate when the controlled fighter goes down. */
export function ensureControl(m: Match): void {
  const current = m.fighters.find((f) => f.id === m.controlledId);
  if (current && isAlive(current)) return;
  const next = sideFighters(m, 'A', true)[0];
  if (next) m.controlledId = next.id;
}

/** Returns the winning side once one side has no standing fighters. */
export function knockoutWinner(m: Match): SideId | null {
  for (const side of ['A', 'B'] as const) {
    if (sideFighters(m, side, true).length === 0) return enemySide(side);
  }
  return null;
}

export function lastKoAge(m: Match): number {
  let youngest = Infinity;
  for (const f of m.fighters) if (f.state === 'ko') youngest = Math.min(youngest, f.stateT);
  return youngest;
}
