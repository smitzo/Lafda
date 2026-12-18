import { describe, expect, it } from 'vitest';
import { INTRO, isBumper } from './intro';
import { createMatch, skipIntro, startIntro, stepMatch } from './match';
import { IDLE, press, run } from './testing';

const setup = (mode: string) => ({ mode, stage: 'gully', roster: { A: [], B: [] } });

describe('modes', () => {
  it('Akela is one against one, and each lone fighter does the bump', () => {
    const m = createMatch(2, setup('akela'));
    expect(m.fighters.map((f) => f.side)).toEqual(['A', 'B']);
    expect(m.rivalId).toBeNull();
    expect(m.fighters.every((f) => isBumper(m, f))).toBe(true);
  });

  it('Dost gives side B to player 2, whose input drives that fighter', () => {
    const m = createMatch(3, setup('dost'));
    const rival = m.fighters.find((f) => f.side === 'B')!;
    expect(m.rivalId).toBe(rival.id);
    startIntro(m);
    m.intro.t = INTRO.slamEnd;
    skipIntro(m);
    expect(m.phase).toBe('fight');
    const x0 = rival.x;
    for (let i = 0; i < 30; i++) stepMatch(m, IDLE, { input2: press({ move: 1 }) });
    expect(rival.x).toBeGreaterThan(x0 + 20);
  });

  it('a Dost match with nobody pressing anything never calls in the other side for them', () => {
    const m = createMatch(5, setup('dost'));
    startIntro(m);
    skipIntro(m);
    run(m, 20);
    expect(m.sides.B.bhaisCalled).toBe(0);
    expect(m.stats.helpers).toEqual([]);
  });
});
