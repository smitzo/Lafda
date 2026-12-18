import { addAnger, ANGER } from './anger';
import { FIGHTER, GROUND_Y, PALETTE } from './constants';
import { spawnDust, spawnHitWord, spawnStars, spawnText } from './effects';
import { characterOf, enemySide, isActive } from './fighters';
import { armedWith, MELEE, STYLES } from './moves';
import type { Fighter, Match, MeleeId, SideId } from './types';

export interface HitOptions {
  knockback?: number;
  /** Bigger hits shake the screen more. */
  shake?: number;
  /** false hides the impact word; a string replaces the random one. */
  word?: boolean | string;
}

/** True during the invulnerable start of a dodge. */
export function isDodging(f: Fighter): boolean {
  return f.state === 'dodge' && f.stateT < FIGHTER.dodgeInvuln;
}

/** Applies damage to one fighter. Returns true if the hit knocked them out. */
export function applyHit(m: Match, target: Fighter, amount: number, dir: 1 | -1, opts: HitOptions = {}): boolean {
  if (!isActive(target) || isDodging(target)) return false;
  // Getting hit spoils a throw being charged.
  target.charge = null;
  target.hp -= amount;
  const knock = opts.knockback ?? FIGHTER.knockback;
  target.vx += dir * knock;
  m.shake = Math.max(m.shake, opts.shake ?? 4);
  addAnger(m, target.side, amount * ANGER.perDamageTaken);
  addAnger(m, enemySide(target.side), amount * ANGER.perDamageDealt);
  const headY = GROUND_Y + target.depth - FIGHTER.bodyH * target.look.scale;
  if (typeof opts.word === 'string') spawnText(m, target.x, headY - 10, opts.word);
  else if (opts.word !== false) spawnHitWord(m, target.x, headY - 10);
  spawnStars(m, target.x, headY + 20, 4);
  if (target.hp <= 0) {
    knockOut(m, target, dir, knock / FIGHTER.knockback);
    return true;
  }
  target.state = 'hurt';
  target.stateT = 0;
  target.punchPending = false;
  return false;
}

/** Sends a fighter flying. `power` scales the launch, so nukes throw people across the street. */
export function knockOut(m: Match, f: Fighter, dir: 1 | -1, power = 1): void {
  const p = Math.max(1, Math.min(power, 3));
  f.hp = 0;
  f.state = 'ko';
  f.stateT = 0;
  f.koVy = -560 * Math.sqrt(p);
  f.koY = -1;
  f.vx = dir * 320 * p;
  f.throwPending = null;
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

/** Resolves a close-combat hit. Returns true if it connected. */
export function resolveMelee(m: Match, f: Fighter, id: MeleeId): boolean {
  const move = MELEE[id];
  let target: Fighter | null = null;
  let best = Infinity;
  for (const o of m.fighters) {
    if (o.side === f.side || !isActive(o) || isDodging(o)) continue;
    const ahead = (o.x - f.x) * f.facing;
    if (ahead >= -6 && ahead <= move.range + FIGHTER.bodyW / 2 && ahead < best) {
      best = ahead;
      target = o;
    }
  }
  if (!target) return false;
  const armed = armedWith(m, f);
  const base = id === 'punch' ? move.damage * STYLES[f.style].punchScale : move.damage;
  applyHit(m, target, (base + (armed?.bonus ?? 0)) * characterOf(f).stats.powerScale, f.facing, {
    knockback: move.knockback,
    shake: move.shake,
    word: armed?.word ?? move.word ?? true,
  });
  return true;
}

export interface Blast {
  x: number;
  y: number;
  radius: number;
  damage: number;
  knockback: number;
  shake: number;
  word: string;
  /** Side that set it off; only the other side takes damage. */
  side: SideId;
}

/** Damages every enemy in range, with damage falling off to half at the edge. Returns how many were hit. */
export function explode(m: Match, b: Blast): number {
  let hits = 0;
  m.shake = Math.max(m.shake, b.shake);
  m.effects.push({ kind: 'boom', x: b.x, y: b.y, vx: 0, vy: 0, t: 0, ttl: 0.55, size: b.radius, color: PALETTE.orange });
  spawnText(m, b.x, b.y - Math.min(b.radius, 140) - 20, b.word, PALETTE.yellow, b.radius > 200 ? 54 : 38);
  for (const f of m.fighters) {
    if (f.side === b.side || !isActive(f)) continue;
    const d = Math.abs(f.x - b.x);
    if (d > b.radius) continue;
    const falloff = 1 - 0.5 * (d / b.radius);
    applyHit(m, f, b.damage * falloff, f.x >= b.x ? 1 : -1, { knockback: b.knockback * falloff, shake: b.shake, word: false });
    hits++;
  }
  return hits;
}
