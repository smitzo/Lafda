import { FIGHTER, GROUND_Y } from './constants';
import { spawnDust, spawnHitWord, spawnStars } from './effects';
import { isAlive } from './fighters';
import type { Fighter, Match } from './types';

export interface HitOptions {
  knockback?: number;
  /** Bigger hits shake the screen more. */
  shake?: number;
  word?: boolean;
}

/** Applies damage to one fighter. Returns true if the hit knocked them out. */
export function applyHit(m: Match, target: Fighter, amount: number, dir: 1 | -1, opts: HitOptions = {}): boolean {
  if (!isAlive(target)) return false;
  target.hp -= amount;
  target.vx += dir * (opts.knockback ?? FIGHTER.knockback);
  m.shake = Math.max(m.shake, opts.shake ?? 4);
  const headY = GROUND_Y + target.depth - FIGHTER.bodyH * target.look.scale;
  if (opts.word !== false) spawnHitWord(m, target.x, headY - 10);
  spawnStars(m, target.x, headY + 20, 4);
  if (target.hp <= 0) {
    knockOut(m, target, dir);
    return true;
  }
  target.state = 'hurt';
  target.stateT = 0;
  target.punchPending = false;
  return false;
}

export function knockOut(m: Match, f: Fighter, dir: 1 | -1): void {
  f.hp = 0;
  f.state = 'ko';
  f.stateT = 0;
  f.koVy = -560;
  f.koY = -1;
  f.vx = dir * 320;
  f.punchPending = false;
  m.shake = Math.max(m.shake, 9);
  spawnStars(m, f.x, GROUND_Y + f.depth - 80, 8);
}

/** Advances a knocked-out fighter's flight and landing. */
export function updateKo(m: Match, f: Fighter, dt: number): void {
  const dir = f.vx >= 0 ? 1 : -1;
  if (f.koY < 0 || f.koVy < 0) {
    f.koY += f.koVy * dt;
    f.koVy += 1600 * dt;
    f.koAngle += dir * 9 * dt;
    if (f.koY >= 0) {
      f.koY = 0;
      f.koVy = 0;
      f.koAngle = (dir * Math.PI) / 2;
      f.vx *= 0.35;
      spawnDust(m, f.x, GROUND_Y + f.depth, 6);
    }
  }
}

/** Resolves a punch at the moment its fist lands. */
export function resolvePunch(m: Match, f: Fighter): void {
  let target: Fighter | null = null;
  let best = Infinity;
  for (const o of m.fighters) {
    if (o.side === f.side || !isAlive(o)) continue;
    const ahead = (o.x - f.x) * f.facing;
    if (ahead >= -6 && ahead <= FIGHTER.punchRange + FIGHTER.bodyW / 2 && ahead < best) {
      best = ahead;
      target = o;
    }
  }
  if (target) applyHit(m, target, FIGHTER.punchDamage, f.facing);
}
