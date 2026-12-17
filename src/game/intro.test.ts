import { describe, expect, it } from 'vitest';
import { CHALLENGE_LINES, REPLY_LINES } from './constants';
import { INTRO, START_X } from './intro';
import { createMatch, skipIntro, startIntro } from './match';
import { IDLE, run, runUntil } from './testing';

describe('intro', () => {
  it('has a pool of at least 20 opening lines', () => {
    expect(CHALLENGE_LINES.length + REPLY_LINES.length).toBeGreaterThanOrEqual(20);
  });

  it('fills the dropped item into the lines', () => {
    for (let seed = 0; seed < 200; seed++) {
      const v = createMatch(seed).intro.variation;
      expect(v.line1).not.toContain('{item}');
      expect(v.line2).not.toContain('{item}');
    }
  });

  it('varies across seeds', () => {
    const lines = new Set(Array.from({ length: 30 }, (_, s) => createMatch(s).intro.variation.line1));
    expect(lines.size).toBeGreaterThan(5);
  });

  it('plays fully, then the fight starts at the start positions', () => {
    const m = createMatch(3);
    startIntro(m);
    run(m, INTRO.slamEnd - 0.1);
    expect(m.phase).toBe('intro');
    runUntil(m, (x) => x.phase === 'fight', 1);
    expect(m.phase).toBe('fight');
    const a = m.fighters.filter((f) => f.side === 'A').map((f) => Math.round(f.x));
    expect(a).toEqual([...START_X.A]);
  });

  it('bumpers are in shoulder contact when the bump happens', () => {
    const m = createMatch(9);
    startIntro(m);
    run(m, INTRO.walkEnd + 0.05);
    const front = m.fighters.filter((f) => f.state === 'idle').map((f) => f.x);
    expect(front.length).toBe(4);
    const xs = m.fighters.map((f) => f.x).sort((p, q) => p - q);
    // The two front fighters are within a body width of each other.
    expect(xs[2] - xs[1]).toBeLessThan(40);
  });

  it('skip jumps straight to the fight', () => {
    const m = createMatch(5);
    startIntro(m);
    run(m, 0.5);
    skipIntro(m);
    expect(m.phase).toBe('fight');
    run(m, 0.1, IDLE);
    expect(m.phase).toBe('fight');
  });
});
