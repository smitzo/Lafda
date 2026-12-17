import { describe, expect, it } from 'vitest';
import { ANGER } from './anger';
import { BHAI, bhaisLeft, callBhai } from './bhai';
import { explode } from './combat';
import { FIGHTER } from './constants';
import { sideFighters } from './fighters';
import { createMatch, skipIntro, startIntro } from './match';
import { launch, NUKE_CUTSCENE } from './projectiles';
import { IDLE, press, run, runUntil } from './testing';
import type { Match } from './types';

function fightingMatch(seed = 1): Match {
  const m = createMatch(seed);
  startIntro(m);
  skipIntro(m);
  return m;
}

/** Stops every bot so a test controls exactly what happens. */
function freezeBots(m: Match): void {
  for (const f of m.fighters) {
    f.ai.thinkT = 1e9;
    f.ai.move = 0;
    f.ai.punch = false;
    f.ai.throw = null;
  }
  m.sides.B.bhaisCalled = BHAI.max;
}

describe('anger', () => {
  it('builds passively and from taking damage', () => {
    const m = fightingMatch();
    freezeBots(m);
    run(m, 2);
    expect(m.sides.A.anger).toBeCloseTo(2 * ANGER.perSecond, 1);
    const before = m.sides.B.anger;
    explode(m, { x: sideFighters(m, 'B')[0].x, y: 400, radius: 10, damage: 20, knockback: 0, shake: 0, word: 'X', side: 'A' });
    expect(m.sides.B.anger).toBeCloseTo(before + 20 * ANGER.perDamageTaken, 5);
  });
});

describe('throwing', () => {
  it('a thrown chappal flies to the enemy and hurts them', () => {
    const m = fightingMatch();
    freezeBots(m);
    const [me, mate] = sideFighters(m, 'A');
    const [enemy, other] = sideFighters(m, 'B');
    mate.x = 60;
    other.x = 920;
    me.x = 300;
    enemy.x = 600;
    // Hold to charge, release to throw.
    run(m, 0.6, press({ throw: true }));
    run(m, 0.05, IDLE);
    runUntil(m, (x) => x.projectiles.length > 0, 1);
    expect(m.projectiles).toHaveLength(1);
    runUntil(m, (x) => x.projectiles.length === 0, 3);
    expect(enemy.hp).toBeLessThan(FIGHTER.maxHp);
  });

  it('cannot throw a weapon that is still locked', () => {
    const m = fightingMatch();
    freezeBots(m);
    const [me] = sideFighters(m, 'A');
    m.sides.A.selected = 'nuke';
    run(m, 0.5, press({ throw: true }));
    run(m, 0.5, IDLE);
    expect(m.stats.topWeapon).toBe(0);
    expect(me.state).not.toBe('ko');
  });

  it('a nuke costs anger, flashes the screen and only hurts the enemy side', () => {
    const m = fightingMatch();
    freezeBots(m);
    m.sides.A.anger = 100;
    const [me] = sideFighters(m, 'A');
    launch(m, me, 'nuke', 640);
    expect(m.sides.A.anger).toBe(40);
    expect(m.cutscene).not.toBeNull();
    runUntil(m, (x) => x.cutscene === null, 4);
    runUntil(m, (x) => x.projectiles.length === 0, 4);
    expect(m.flash).toBeGreaterThan(0.5);
    expect(sideFighters(m, 'A').every((f) => f.hp === FIGHTER.maxHp)).toBe(true);
    expect(sideFighters(m, 'B').every((f) => f.hp < FIGHTER.maxHp)).toBe(true);
    expect(m.stats.nukes).toBe(1);
  });

  it('the nuke cutscene freezes the fight, then the bomb falls from the sky at the target', () => {
    const m = fightingMatch();
    for (const f of m.fighters) f.ai.thinkT = 0;
    m.sides.A.anger = 100;
    const [me] = sideFighters(m, 'A');
    launch(m, me, 'nuke', 640);
    const frozen = m.fighters.map((f) => [f.x, f.hp]);
    const clock = m.fightT;
    run(m, NUKE_CUTSCENE - 0.1, IDLE, true);
    expect(m.fighters.map((f) => [f.x, f.hp])).toEqual(frozen);
    expect(m.fightT).toBe(clock);
    expect(m.projectiles).toHaveLength(0);
    run(m, 0.2, IDLE, true);
    expect(m.cutscene).toBeNull();
    const bomb = m.projectiles.find((p) => p.weapon === 'nuke');
    expect(bomb?.x).toBe(640);
    expect(bomb?.y).toBeLessThan(0);
    expect(bomb?.vx).toBe(0);
  });

  it('explosion damage falls off with distance', () => {
    const m = fightingMatch();
    freezeBots(m);
    const [near, far] = sideFighters(m, 'B');
    near.x = 500;
    far.x = 580;
    explode(m, { x: 500, y: 420, radius: 100, damage: 20, knockback: 0, shake: 0, word: 'X', side: 'A' });
    expect(FIGHTER.maxHp - near.hp).toBeGreaterThan(FIGHTER.maxHp - far.hp);
    expect(far.hp).toBeLessThan(FIGHTER.maxHp);
  });
});

describe('call bhai', () => {
  it('allows at most 3 bhais per side', () => {
    const m = fightingMatch();
    freezeBots(m);
    for (let i = 0; i < 5; i++) {
      run(m, 0.02, press({ bhai: true }));
      run(m, BHAI.cooldown + 0.1, IDLE);
    }
    expect(sideFighters(m, 'A').filter((f) => f.isBhai)).toHaveLength(3);
    expect(bhaisLeft(m, 'A')).toBe(0);
    expect(callBhai(m, 'A')).toBeNull();
  });

  it('bhais look different from the starting fighters but keep the team', () => {
    const m = fightingMatch();
    freezeBots(m);
    const bhai = callBhai(m, 'A');
    expect(bhai?.look.build).toBe('bhai');
    expect(bhai?.side).toBe('A');
    for (const f of m.fighters.filter((x) => !x.isBhai)) expect(f.look.build).toBe('hero');
    expect(bhai?.look.scale).toBeGreaterThan(Math.max(...m.fighters.filter((x) => !x.isBhai).map((x) => x.look.scale)));
  });

  it('respects the cooldown between calls', () => {
    const m = fightingMatch();
    freezeBots(m);
    expect(callBhai(m, 'A')).not.toBeNull();
    expect(callBhai(m, 'A')).toBeNull();
    run(m, BHAI.cooldown + 0.1);
    expect(callBhai(m, 'A')).not.toBeNull();
  });

  it('an arriving bhai cannot be hit until he lands', () => {
    const m = fightingMatch();
    freezeBots(m);
    const bhai = callBhai(m, 'A');
    expect(bhai?.arrival).not.toBeNull();
    explode(m, { x: bhai?.x ?? 0, y: 420, radius: 2000, damage: 30, knockback: 0, shake: 0, word: 'X', side: 'B' });
    expect(bhai?.hp).toBe(BHAI.hp);
    run(m, BHAI.arriveTime + 0.1);
    expect(bhai?.arrival).toBeNull();
  });
});

describe('bots escalate', () => {
  it('bot vs bot fights use heavy weapons and call bhais across seeds', () => {
    let nukes = 0;
    let bhais = 0;
    for (let seed = 0; seed < 12; seed++) {
      const m = fightingMatch(seed);
      runUntil(m, (x) => x.phase === 'over', 300, IDLE, true);
      expect(m.phase).toBe('over');
      nukes += m.stats.nukes;
      bhais += m.fighters.filter((f) => f.isBhai).length;
    }
    expect(nukes).toBeGreaterThan(0);
    expect(bhais).toBeGreaterThan(0);
  });
});
