import { callBhai, canCallBhai } from './bhai';
import { FIGHTER } from './constants';
import { enemySide, nearestEnemy, sideFighters } from './fighters';
import { blockedByAlly } from './spacing';
import type { Fighter, FighterInput, Match, SideId, WeaponId } from './types';
import { unlockedWeapons } from './weapons';
import { idealPower } from './aim';

export interface BotTuning {
  punchChance: number;
  throwChance: number;
  /** May spend anger on bombs and nukes. Player allies may not, so the player decides when to nuke. */
  heavy: boolean;
  /** Chance per think tick to dodge an incoming throw. */
  dodgeChance: number;
  thinkMin: number;
  thinkMax: number;
}

export const BOT_TUNING: BotTuning = { punchChance: 0.4, throwChance: 0.35, heavy: true, dodgeChance: 0.3, thinkMin: 0.18, thinkMax: 0.4 };
export const ALLY_TUNING: BotTuning = { punchChance: 0.38, throwChance: 0.3, heavy: false, dodgeChance: 0.25, thinkMin: 0.2, thinkMax: 0.42 };

/** Picks what to throw: heavy weapons when allowed and available, otherwise one of the free ones, favouring the biggest. */
/** How often brawler bots kick and do flying kicks, and how much room throwers want. */
export const KICKS = { kickChance: 0.32, flykickChance: 0.24, throwerKeepAway: 150 } as const;

export function chooseWeapon(m: Match, f: Fighter, tuning: BotTuning): WeaponId {
  const list = unlockedWeapons(m.sides[f.side].anger);
  const has = (id: WeaponId): boolean => list.some((w) => w.id === id);
  if (tuning.heavy && has('nuke') && m.rng.chance(0.7)) return 'nuke';
  if (tuning.heavy && has('bomb') && m.rng.chance(0.5)) return 'bomb';
  const free = list.filter((w) => w.angerCost === 0);
  return m.rng.chance(0.6) ? free[free.length - 1].id : m.rng.pick(free).id;
}

/** Decides what an AI fighter does. Decisions are held between short "think" ticks so bots feel human. */
export function botInput(m: Match, f: Fighter, dt: number, tuning: BotTuning = BOT_TUNING): FighterInput {
  f.ai.thinkT -= dt;
  if (f.ai.thinkT <= 0) {
    f.ai.thinkT = m.rng.range(tuning.thinkMin, tuning.thinkMax);
    f.ai.throw = null;
    f.ai.dodge = false;
    f.ai.melee = null;
    const brawler = f.style === 'brawler';
    const throwChance = tuning.throwChance * (brawler ? 0.55 : 1.5);
    const target = nearestEnemy(m, f);
    const threat = incoming(m, f);
    if (threat !== 0 && f.dodgeCd <= 0 && m.rng.chance(tuning.dodgeChance)) {
      // Step out of the way of something flying in.
      f.ai.dodge = true;
      f.ai.move = threat === 1 ? -1 : 1;
      f.ai.punch = false;
    } else if (!target) {
      f.ai.move = 0;
      f.ai.punch = false;
    } else {
      const dx = target.x - f.x;
      const dist = Math.abs(dx);
      const dir = dx >= 0 ? 1 : -1;
      const backRow = blockedByAlly(m, f, target);
      if (backRow) {
        // A teammate is already up front: hold back and throw instead of piling in.
        f.ai.move = 0;
        f.ai.punch = false;
        if (f.throwCd <= 0 && m.rng.chance(Math.min(0.9, tuning.throwChance * 1.5))) f.ai.throw = chooseWeapon(m, f, tuning);
      } else if (dist > 110 && f.throwCd <= 0 && m.rng.chance(throwChance)) {
        f.ai.move = 0;
        f.ai.punch = false;
        f.ai.throw = chooseWeapon(m, f, tuning);
      } else if (brawler && dist > 95 && dist < 175 && f.kickCd <= 0 && m.rng.chance(KICKS.flykickChance)) {
        // Stunt: leap in with a flying kick.
        f.ai.move = dir;
        f.ai.punch = false;
        f.ai.melee = 'flykick';
      } else if (!brawler && dist < KICKS.throwerKeepAway && m.rng.chance(0.55)) {
        // Throwers back off to get room for the next throw.
        f.ai.move = dir === 1 ? -1 : 1;
        f.ai.punch = dist < FIGHTER.punchRange && m.rng.chance(tuning.punchChance);
      } else if (dist > f.ai.gap + 8) {
        f.ai.move = dir;
        f.ai.punch = dist < FIGHTER.punchRange + 10 && m.rng.chance(tuning.punchChance);
      } else if (dist < f.ai.gap - 22 && m.rng.chance(0.3)) {
        f.ai.move = dir === 1 ? -1 : 1;
        f.ai.punch = false;
      } else {
        f.ai.move = 0;
        const kick = brawler && f.kickCd <= 0 && m.rng.chance(KICKS.kickChance);
        f.ai.melee = kick ? 'kick' : null;
        f.ai.punch = !kick && m.rng.chance(tuning.punchChance);
      }
    }
  }
  const target = nearestEnemy(m, f);
  const power = f.ai.throw && target ? Math.max(0, Math.min(1, idealPower(f.x, target.x) + m.rng.range(-0.12, 0.12))) : 1;
  const out = { move: f.ai.move, punch: f.ai.punch, throw: f.ai.throw, throwPower: power, dodge: f.ai.dodge, melee: f.ai.melee ?? undefined };
  f.ai.dodge = false;
  f.ai.melee = null;
  return out;
}

/** Direction (+1 from the right, -1 from the left) of an enemy throw about to arrive, or 0. */
export function incoming(m: Match, f: Fighter): -1 | 0 | 1 {
  for (const p of m.projectiles) {
    if (p.side === f.side || p.vx === 0) continue;
    const dx = f.x - p.x;
    const closing = (dx > 0 && p.vx > 0) || (dx < 0 && p.vx < 0);
    if (closing && Math.abs(dx) < 170) return p.vx > 0 ? -1 : 1;
  }
  return 0;
}

/** Side-level decisions: call a bhai when outnumbered or someone is hurt. */
export function sideAi(m: Match, side: SideId, dt: number): void {
  if (!canCallBhai(m, side)) return;
  const mine = sideFighters(m, side, true);
  const theirs = sideFighters(m, enemySide(side), true);
  const losing = mine.length < theirs.length || mine.some((f) => f.hp < 45);
  if (losing && m.rng.chance(0.7 * dt)) callBhai(m, side);
}
