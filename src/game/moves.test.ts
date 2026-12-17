import { describe, expect, it } from 'vitest';
import { aimLanding, chargeDamage, idealPower, MIN_THROW, OVERSHOOT } from './aim';
import { BHAI } from './bhai';
import { FIGHTER, GROUND_Y } from './constants';
import { sideFighters } from './fighters';
import { createMatch, skipIntro, startIntro } from './match';
import { launch } from './projectiles';
import { IDLE, press, run, runUntil } from './testing';
import type { Match } from './types';

function quietMatch(): Match {
  const m = createMatch(1);
  startIntro(m);
  skipIntro(m);
  for (const f of m.fighters) {
    f.ai.thinkT = 1e9;
    f.ai.move = 0;
    f.ai.punch = false;
    f.ai.throw = null;
  }
  m.sides.B.bhaisCalled = BHAI.max;
  return m;
}

describe('dodge', () => {
  it('dashes away and has a cooldown', () => {
    const m = quietMatch();
    const me = m.fighters.find((f) => f.id === m.controlledId)!;
    me.x = 400;
    run(m, 1 / 60, press({ dodge: true, move: -1 }));
    expect(me.state).toBe('dodge');
    run(m, FIGHTER.dodgeTime, IDLE);
    expect(400 - me.x).toBeGreaterThan(80);
    expect(me.dodgeCd).toBeGreaterThan(0);
    run(m, 1 / 60, press({ dodge: true, move: -1 }));
    expect(me.state).not.toBe('dodge');
  });

  it('throws pass through a dodging fighter', () => {
    const m = quietMatch();
    const [me] = sideFighters(m, 'A');
    const [enemy] = sideFighters(m, 'B');
    me.x = 300;
    enemy.x = 460;
    launch(m, me, 'stone', enemy.x);
    enemy.state = 'dodge';
    enemy.stateT = -10; // stays inside the invulnerable window for the whole flight
    enemy.dodgeDir = 1;
    runUntil(m, (x) => x.projectiles.length === 0, 3);
    expect(enemy.hp).toBe(enemy.maxHp);
  });
});

describe('charged throws', () => {
  it('lands from a short lob up to a little past the target', () => {
    expect(aimLanding(100, 1, 600, 0)).toBe(100 + MIN_THROW);
    expect(aimLanding(100, 1, 600, 1)).toBeCloseTo(100 + 500 * OVERSHOOT);
    expect(aimLanding(600, -1, 100, 1)).toBeCloseTo(600 - 500 * OVERSHOOT);
    const ideal = idealPower(100, 600);
    expect(ideal).toBeGreaterThan(0.7);
    expect(ideal).toBeLessThan(0.9);
    expect(aimLanding(100, 1, 600, ideal)).toBeCloseTo(600);
  });

  it('hits harder with more charge', () => {
    expect(chargeDamage(0)).toBeCloseTo(0.85);
    expect(chargeDamage(1)).toBeCloseTo(1.25);
  });

  it('a held throw charges up and fires on release, slowing you while charging', () => {
    const m = quietMatch();
    const me = m.fighters.find((f) => f.id === m.controlledId)!;
    me.x = 300;
    run(m, 0.22, press({ throw: true, move: 1 }));
    expect(me.charge).toBeGreaterThan(0.4);
    expect(me.charge).toBeLessThan(0.6);
    expect(me.x - 300).toBeLessThan(FIGHTER.speed * 0.22 * 0.6);
    expect(m.projectiles).toHaveLength(0);
    run(m, 0.05, IDLE);
    runUntil(m, (x) => x.projectiles.length > 0, 1);
    expect(m.projectiles[0].damageScale).toBeGreaterThan(1);
  });

  it('getting hit cancels a charge', () => {
    const m = quietMatch();
    const me = m.fighters.find((f) => f.id === m.controlledId)!;
    run(m, 0.3, press({ throw: true }));
    expect(me.charge).not.toBeNull();
    const [enemy] = sideFighters(m, 'B');
    launch(m, enemy, 'chappal', me.x);
    m.projectiles[0].x = me.x;
    m.projectiles[0].y = GROUND_Y - 40;
    run(m, 1 / 60, press({ throw: true }));
    expect(me.charge).toBeNull();
  });
});
