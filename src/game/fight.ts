import { updateArrival } from './bhai';
import { ALLY_TUNING, BOT_TUNING, botInput } from './bot';
import { resolvePunch, updateKo } from './combat';
import { ARENA_MAX, ARENA_MIN, FIGHTER } from './constants';
import { enemySide, isActive, isAlive, nearestEnemy, sideFighters } from './fighters';
import { aimLanding, chargeDamage } from './aim';
import { launch } from './projectiles';
import { SPACING } from './spacing';
import type { Fighter, FighterInput, Match, PlayerInput, SideId } from './types';
import { currentWeapon, isUnlocked, weapon } from './weapons';

/** How long after the last knockout the match waits before showing results. */
export const KO_END_DELAY = 1.3;

/** Picks an input source for every fighter: the player's controlled fighter, otherwise AI. */
export function inputFor(m: Match, f: Fighter, dt: number, player: PlayerInput, autoplay: boolean): FighterInput {
  if (f.id === m.controlledId) {
    if (autoplay) return botInput(m, f, dt, BOT_TUNING);
    return playerInput(m, f, player);
  }
  return botInput(m, f, dt, f.side === 'A' ? ALLY_TUNING : BOT_TUNING);
}

/** Hold throw to charge, release to throw with that charge. */
function playerInput(m: Match, f: Fighter, player: PlayerInput): FighterInput {
  const base = { move: player.move, lane: player.lane, punch: player.punch, throw: null, dodge: player.dodge };
  if (player.throw) {
    if (f.charge === null && f.throwCd <= 0 && canAct(f)) f.charge = 0;
    return { ...base, punch: false, charging: f.charge !== null };
  }
  if (f.charge !== null) {
    const power = f.charge;
    f.charge = null;
    return { ...base, throw: currentWeapon(m.sides.A).id, throwPower: power };
  }
  return base;
}

const canAct = (f: Fighter): boolean => f.state === 'idle' || f.state === 'walk';

function startAction(m: Match, f: Fighter, input: FighterInput): boolean {
  if (input.dodge && f.dodgeCd <= 0) {
    f.state = 'dodge';
    f.stateT = 0;
    f.dodgeCd = FIGHTER.dodgeCooldown;
    f.dodgeDir = input.move !== 0 ? input.move : f.facing === 1 ? -1 : 1;
    f.charge = null;
    return true;
  }
  if (input.throw && f.throwCd <= 0 && isUnlocked(input.throw, m.sides[f.side].anger)) {
    f.state = 'throw';
    f.stateT = 0;
    f.throwPending = input.throw;
    f.throwPower = input.throwPower ?? 1;
    f.throwCd = weapon(input.throw).cooldown;
    return true;
  }
  if (input.punch && f.punchCd <= 0) {
    f.state = 'punch';
    f.stateT = 0;
    f.punchCd = FIGHTER.punchCooldown;
    f.punchPending = true;
    return true;
  }
  return false;
}

export function updateFighter(m: Match, f: Fighter, input: FighterInput, dt: number): void {
  if (f.arrival) {
    updateArrival(m, f, dt);
    return;
  }
  f.stateT += dt;
  f.punchCd = Math.max(0, f.punchCd - dt);
  f.throwCd = Math.max(0, f.throwCd - dt);
  f.dodgeCd = Math.max(0, f.dodgeCd - dt);
  if (f.charge !== null && input.charging) f.charge = Math.min(1, f.charge + dt / FIGHTER.chargeTime);

  if (f.state === 'ko') {
    updateKo(m, f, dt);
    f.x += f.vx * dt;
    f.vx *= Math.exp(-(f.koY < 0 ? 0.5 : 6) * dt);
    f.x = Math.min(ARENA_MAX + 50, Math.max(ARENA_MIN - 50, f.x));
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
  } else if (f.state === 'dodge') {
    f.x += f.dodgeDir * FIGHTER.dodgeSpeed * dt;
    if (f.stateT >= FIGHTER.dodgeTime) f.state = 'idle';
  } else if (f.state === 'throw') {
    if (f.throwPending && f.stateT >= FIGHTER.throwReleaseAt) {
      const landX = aimLanding(f.x, f.facing, target ? target.x : null, f.throwPower);
      launch(m, f, f.throwPending, landX, chargeDamage(f.throwPower));
      f.throwPending = null;
    }
    if (f.stateT >= FIGHTER.throwDuration) f.state = 'idle';
  } else if (!startAction(m, f, input)) {
    // Charging a throw slows you down.
    move = input.move;
    // Do not walk through the nearest enemy.
    if (target && move === f.facing && Math.abs(target.x - f.x) < SPACING.enemy) move = 0;
    f.state = move !== 0 || input.lane ? 'walk' : 'idle';
  }

  if (input.lane && (f.state === 'idle' || f.state === 'walk')) {
    f.depth = Math.min(FIGHTER.maxDepth, Math.max(FIGHTER.minDepth, f.depth + input.lane * FIGHTER.laneSpeed * dt));
    if (move === 0) f.walkPhase += dt * 10;
  }
  if (move !== 0) f.walkPhase += dt * (f.charge !== null ? 7 : 12);
  f.x += (move * FIGHTER.speed * (f.charge !== null ? 0.45 : 1) + f.vx) * dt;
  f.vx *= Math.exp(-9 * dt);
  f.x = Math.min(ARENA_MAX, Math.max(ARENA_MIN, f.x));
}

/** Hands player control to the next standing teammate when the controlled fighter goes down. */
export function ensureControl(m: Match): void {
  const current = m.fighters.find((f) => f.id === m.controlledId);
  if (current && isAlive(current) && !current.arrival) return;
  const next = sideFighters(m, 'A').find(isActive);
  if (next) m.controlledId = next.id;
}

/** Returns the winning side once one side has no standing fighters (arriving bhais still count). */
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
