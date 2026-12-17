import { describe, expect, it } from 'vitest';
import { applyHit } from './combat';
import { FIGHTER } from './constants';
import { KO_END_DELAY } from './fight';
import { sideFighters } from './fighters';
import { createMatch, skipIntro, startIntro } from './match';
import { run, runUntil } from './testing';
import type { Match } from './types';

function fightingMatch(seed = 1): Match {
  const m = createMatch(seed);
  startIntro(m);
  skipIntro(m);
  return m;
}

describe('fight', () => {
  it('a punch in range damages the nearest enemy', () => {
    const m = fightingMatch();
    const [me] = sideFighters(m, 'A');
    const [enemy, other] = sideFighters(m, 'B');
    other.x = 900;
    me.x = 400;
    enemy.x = 440;
    // Freeze everyone except the player by moving allies far away.
    sideFighters(m, 'A')[1].x = 60;
    enemy.ai.thinkT = 99;
    enemy.ai.move = 0;
    enemy.ai.punch = false;
    run(m, FIGHTER.punchHitAt + 0.05, { move: 0, punch: true, skip: false });
    expect(enemy.hp).toBeLessThan(FIGHTER.maxHp);
  });

  it('a punch out of range does nothing', () => {
    const m = fightingMatch();
    const [me] = sideFighters(m, 'A');
    for (const f of sideFighters(m, 'B')) {
      f.x = 900;
      f.ai.thinkT = 99;
      f.ai.move = 0;
    }
    me.x = 200;
    run(m, 0.3, { move: 0, punch: true, skip: false });
    expect(sideFighters(m, 'B').every((f) => f.hp === FIGHTER.maxHp)).toBe(true);
  });

  it('hands control to a teammate when the player is knocked out', () => {
    const m = fightingMatch();
    const [me, mate] = sideFighters(m, 'A');
    applyHit(m, me, 999, 1);
    run(m, 0.05);
    expect(m.controlledId).toBe(mate.id);
  });

  it('ends with a knockout once a whole side is down', () => {
    const m = fightingMatch();
    for (const f of sideFighters(m, 'B')) applyHit(m, f, 999, 1);
    run(m, KO_END_DELAY + 0.1);
    expect(m.phase).toBe('over');
    expect(m.result).toEqual({ type: 'ko', winner: 'A' });
  });

  it('bot versus bot always reaches an ending', () => {
    for (let seed = 0; seed < 10; seed++) {
      const m = fightingMatch(seed);
      const t = runUntil(m, (x) => x.phase === 'over', 240, undefined, true);
      expect(m.phase, `seed ${seed} took ${t.toFixed(1)}s`).toBe('over');
    }
  });

  it('keeps fighters inside the arena', () => {
    const m = fightingMatch(4);
    run(m, 5, { move: -1, punch: false, skip: false });
    for (const f of m.fighters) expect(f.x).toBeGreaterThanOrEqual(40);
  });
});
