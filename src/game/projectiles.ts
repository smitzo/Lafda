import { addAnger } from './anger';
import { applyHit, explode } from './combat';
import { FIGHTER, GROUND_Y, PALETTE } from './constants';
import { spawnDust } from './effects';
import { isActive } from './fighters';
import type { Fighter, Match, Projectile, WeaponId } from './types';
import { weapon, weaponIndex } from './weapons';

export const GRAVITY = 900;
/** Height above the feet where a thrown weapon leaves the hand. */
const HAND_HEIGHT = 86;

/** Spawns a projectile aimed at `targetX`, with an arc that lands there. */
export function launch(m: Match, f: Fighter, id: WeaponId, targetX: number): Projectile {
  const w = weapon(id);
  const startX = f.x + f.facing * 20;
  const startY = GROUND_Y + f.depth - HAND_HEIGHT * f.look.scale;
  const dx = targetX - startX;
  const flight = Math.max(0.45, Math.min(w.airtime * 1.6, (w.airtime * Math.abs(dx)) / 500 + 0.25));
  // Solve for the arc that falls back to roughly body height at the target.
  const landY = GROUND_Y - FIGHTER.bodyH * 0.45;
  const vy = (landY - startY - 0.5 * GRAVITY * flight * flight) / flight;
  const p: Projectile = { id: m.nextId++, weapon: id, side: f.side, x: startX, y: startY, vx: dx / flight, vy, spin: 0, t: 0 };
  m.projectiles.push(p);
  if (w.angerCost > 0) addAnger(m, f.side, -w.angerCost);
  if (id === 'nuke') m.stats.nukes++;
  m.stats.topWeapon = Math.max(m.stats.topWeapon, weaponIndex(id));
  return p;
}

function hitsFighter(p: Projectile, f: Fighter): boolean {
  if (f.side === p.side || !isActive(f)) return false;
  const top = GROUND_Y - FIGHTER.bodyH * f.look.scale - 14;
  return Math.abs(p.x - f.x) < FIGHTER.bodyW / 2 + 10 && p.y >= top && p.y <= GROUND_Y;
}

function detonate(m: Match, p: Projectile): void {
  const w = weapon(p.weapon);
  if (w.radius > 0) {
    explode(m, { x: p.x, y: Math.min(p.y, GROUND_Y - 20), radius: w.radius, damage: w.damage, knockback: w.knockback, shake: w.shake, word: w.word, side: p.side });
    if (p.weapon === 'nuke') {
      m.flash = 1;
      m.effects.push({ kind: 'mushroom', x: p.x, y: GROUND_Y, vx: 0, vy: 0, t: 0, ttl: 2.6, size: w.radius, color: PALETTE.orange });
    }
  }
}

/** Moves projectiles, resolves direct hits and ground impacts. */
export function updateProjectiles(m: Match, dt: number): void {
  const done = new Set<number>();
  for (const p of m.projectiles) {
    p.t += dt;
    p.vy += GRAVITY * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.spin += dt * (p.vx >= 0 ? 14 : -14);
    const w = weapon(p.weapon);

    const victim = m.fighters.find((f) => hitsFighter(p, f));
    if (victim) {
      if (w.radius > 0) detonate(m, p);
      else applyHit(m, victim, w.damage, p.vx >= 0 ? 1 : -1, { knockback: w.knockback, shake: w.shake, word: w.word });
      done.add(p.id);
    } else if (p.y >= GROUND_Y - 4) {
      if (w.radius > 0) detonate(m, p);
      else spawnDust(m, p.x, GROUND_Y, 3);
      done.add(p.id);
    } else if (p.x < -200 || p.x > 1160) {
      done.add(p.id);
    }
  }
  if (done.size) m.projectiles = m.projectiles.filter((p) => !done.has(p.id));
}
