import { HIT_WORDS, PALETTE } from './constants';
import type { Match } from './types';

export function spawnText(m: Match, x: number, y: number, text: string, color: string = PALETTE.yellow, size = 30): void {
  m.effects.push({ kind: 'text', x, y, vx: 0, vy: -60, t: 0, ttl: 0.7, text, color, size });
}

export function spawnHitWord(m: Match, x: number, y: number): void {
  spawnText(m, x + m.rng.range(-12, 12), y, m.rng.pick(HIT_WORDS), m.rng.pick([PALETTE.yellow, PALETTE.teal, PALETTE.paper]));
}

export function spawnStars(m: Match, x: number, y: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const a = m.rng.range(0, Math.PI * 2);
    const s = m.rng.range(90, 220);
    m.effects.push({ kind: 'star', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, t: 0, ttl: m.rng.range(0.35, 0.6), color: PALETTE.yellow, size: m.rng.range(6, 11) });
  }
}

export function spawnDust(m: Match, x: number, y: number, count: number): void {
  for (let i = 0; i < count; i++) {
    m.effects.push({ kind: 'dust', x: x + m.rng.range(-20, 20), y, vx: m.rng.range(-80, 80), vy: m.rng.range(-70, -20), t: 0, ttl: m.rng.range(0.3, 0.6), color: PALETTE.paper, size: m.rng.range(6, 12) });
  }
}

export function updateEffects(m: Match, dt: number): void {
  for (const e of m.effects) {
    e.t += dt;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.kind === 'star') e.vy += 500 * dt;
    if (e.kind === 'text') e.vy *= Math.exp(-4 * dt);
  }
  m.effects = m.effects.filter((e) => e.t < e.ttl);
}
