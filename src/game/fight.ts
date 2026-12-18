import { updateArrival } from './bhai';
import { ALLY_TUNING, BOT_TUNING, botInput } from './bot';
import { resolveMelee, updateKo } from './combat';
import { ARENA_MAX, ARENA_MIN, FIGHTER } from './constants';
import { characterOf, enemySide, isActive, isAlive, nearestEnemy, sideFighters } from './fighters';
import { aimLanding, chargeDamage, idealPower } from './aim';
import { launch } from './projectiles';
import { SPACING } from './spacing';
import { COMBO_WINDOW, MELEE, STYLES } from './moves';
import type { Fighter, FighterInput, Match, MeleeId, PlayerInput, SideId } from './types';
import { currentWeapon, isUnlocked, weapon } from './weapons';

/** How long after the last knockout the match waits before showing results. */
export const KO_END_DELAY = 1.3;

/** Picks an input source for every fighter: the player's controlled fighter, otherwise AI. */
export function inputFor(m: Match, f: Fighter, dt: number, player: PlayerInput, autoplay: boolean, player2?: PlayerInput): FighterInput {
  if (f.id === m.controlledId) {
    if (autoplay) return botInput(m, f, dt, BOT_TUNING);
    return playerInput(m, f, player);
  }
  if (player2 && f.id === m.rivalId) return playerInput(m, f, player2);
  return botInput(m, f, dt, f.side === 'A' ? ALLY_TUNING : BOT_TUNING);
}

/** Hold throw to charge, release to throw with that charge. */
function playerInput(m: Match, f: Fighter, player: PlayerInput): FighterInput {
  const base = { move: player.move, punch: player.punch, throw: null, dodge: player.dodge };
  if (player.throw) {
    if (f.charge === null && f.throwCd <= 0 && canAct(f)) f.charge = 0;
    return { ...base, punch: false, charging: f.charge !== null };
  }
  if (f.charge !== null) {
    // A quick tap auto-aims; holding sets the range by hand.
    const tapped = f.charge * FIGHTER.chargeTime * STYLES[f.style].chargeTimeScale < FIGHTER.tapThrow;
    const target = nearestEnemy(m, f);
    const power = tapped && target ? idealPower(f.x, target.x) : f.charge;
    f.charge = null;
    return { ...base, throw: currentWeapon(m.sides[f.side]).id, throwPower: power };
  }
  return base;
}

const canAct = (f: Fighter): boolean => f.state === 'idle' || f.state === 'walk';

function startMove(f: Fighter, id: MeleeId): void {
  f.state = id;
  f.stateT = 0;
  f.punchPending = true;
  if (id === 'punch') f.punchCd = MELEE.punch.cooldown;
  else {
    f.kickCd = MELEE[id].cooldown;
    f.punchCd = Math.max(f.punchCd, 0.3);
    f.combo = 0;
  }
}

function startAction(m: Match, f: Fighter, input: FighterInput): boolean {
  const style = STYLES[f.style];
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
    f.throwCd = weapon(input.throw).cooldown * style.throwCdScale;
    if (f.id === m.controlledId) m.stats.playerThrows++;
    return true;
  }
  if (input.melee && f.kickCd <= 0) {
    startMove(f, input.melee);
    return true;
  }
  if (input.punch && f.punchCd <= 0) {
    // Chained punches build a combo; a brawler's third is a kick.
    const chained = f.comboT < COMBO_WINDOW;
    if (style.kicks && chained && f.combo >= 2 && f.kickCd <= 0) {
      startMove(f, 'kick');
      return true;
    }
    f.combo = chained ? f.combo + 1 : 1;
    f.comboT = 0;
    startMove(f, 'punch');
    return true;
  }
  return false;
}

/** Plays a punch, kick or flying kick: lunge, then at most one hit inside its window. */
function playMelee(m: Match, f: Fighter, id: MeleeId, target: Fighter | null, dt: number): void {
  const move = MELEE[id];
  if (move.lunge > 0 && f.stateT < move.hitTo) {
    const blocked = target && (target.x - f.x) * f.facing < SPACING.enemy;
    if (!blocked) f.x += f.facing * move.lunge * dt;
  }
  if (f.punchPending && f.stateT >= move.hitFrom) {
    if (resolveMelee(m, f, id) || f.stateT >= move.hitTo) f.punchPending = false;
  }
  if (f.stateT >= move.duration) f.state = 'idle';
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
  f.kickCd = Math.max(0, f.kickCd - dt);
  f.comboT += dt;
  const style = STYLES[f.style];
  if (f.charge !== null && input.charging) f.charge = Math.min(1, f.charge + dt / (FIGHTER.chargeTime * style.chargeTimeScale));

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
  } else if (f.state === 'punch' || f.state === 'kick' || f.state === 'flykick') {
    playMelee(m, f, f.state, target, dt);
  } else if (f.state === 'dodge') {
    f.x += f.dodgeDir * FIGHTER.dodgeSpeed * dt;
    // A brawler punching mid-dodge turns it into a flying kick at the enemy.
    if (input.punch && style.kicks && f.kickCd <= 0 && f.stateT > 0.06) startMove(f, 'flykick');
    else if (f.stateT >= FIGHTER.dodgeTime) f.state = 'idle';
  } else if (f.state === 'throw') {
    if (f.throwPending && f.stateT >= FIGHTER.throwReleaseAt) {
      const landX = aimLanding(f.x, f.facing, target ? target.x : null, f.throwPower);
      launch(m, f, f.throwPending, landX, chargeDamage(f.throwPower) * characterOf(f).stats.powerScale);
      f.throwPending = null;
    }
    if (f.stateT >= FIGHTER.throwDuration) f.state = 'idle';
  } else if (!startAction(m, f, input)) {
    // Charging a throw slows you down.
    move = input.move;
    // Do not walk through the nearest enemy.
    if (target && move === f.facing && Math.abs(target.x - f.x) < SPACING.enemy) move = 0;
    f.state = move !== 0 ? 'walk' : 'idle';
  }

  if (move !== 0) f.walkPhase += dt * (f.charge !== null ? 7 : 12);
  f.x += (move * FIGHTER.speed * style.speedScale * characterOf(f).stats.speedScale * (f.charge !== null ? 0.45 : 1) + f.vx) * dt;
  f.vx *= Math.exp(-9 * dt);
  f.x = Math.min(ARENA_MAX, Math.max(ARENA_MIN, f.x));
}

/** Hands control to the next standing teammate when a person's fighter goes down (both players in Dost). */
export function ensureControl(m: Match): void {
  m.controlledId = nextControlled(m, m.controlledId, 'A');
  if (m.rivalId !== null) m.rivalId = nextControlled(m, m.rivalId, 'B');
}

function nextControlled(m: Match, id: number, side: SideId): number {
  const current = m.fighters.find((f) => f.id === id);
  if (current && isAlive(current) && !current.arrival) return id;
  return sideFighters(m, side).find(isActive)?.id ?? id;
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
