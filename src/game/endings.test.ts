import { describe, expect, it } from 'vitest';
import { BHAI, callBhai } from './bhai';
import { STEP } from './constants';
import { EVENTS, rollEvent, startEvent } from './events';
import { isActive, sideFighters } from './fighters';
import { createMatch, skipIntro, startIntro } from './match';
import { buildNews } from './news';
import { separate, SPACING } from './spacing';
import { IDLE, run, runUntil } from './testing';
import type { Match } from './types';

function fightingMatch(seed = 1): Match {
  const m = createMatch(seed);
  startIntro(m);
  skipIntro(m);
  return m;
}

describe('random-event endings', () => {
  it('never trigger before the minimum fight duration', () => {
    for (let seed = 0; seed < 50; seed++) {
      const m = fightingMatch(seed);
      for (let t = 0; t < EVENTS.minFightT - STEP; t += STEP) {
        m.fightT = t;
        expect(rollEvent(m, STEP)).toBeNull();
      }
    }
  });

  it('can trigger after the minimum and the police always come eventually', () => {
    const m = fightingMatch(2);
    m.fightT = EVENTS.policeAt;
    expect(rollEvent(m, STEP)).toBe('police');
    const kinds = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const x = fightingMatch(seed);
      x.fightT = EVENTS.minFightT + 1;
      const k = rollEvent(x, 60);
      if (k) kinds.add(k);
    }
    expect(kinds).toEqual(new Set(['mummy', 'papa', 'police']));
  });

  it('Mummy sends each gang running home and ends the match', () => {
    const m = fightingMatch(3);
    startEvent(m, 'mummy');
    expect(m.phase).toBe('event');
    for (const f of m.fighters) expect(f.facing).toBe(f.side === 'A' ? -1 : 1);
    run(m, EVENTS.duration + 0.1);
    expect(m.phase).toBe('over');
    expect(m.result).toEqual({ type: 'mummy' });
  });

  it('bot fights end by knockout or by an event, never hang', () => {
    const endings = new Set<string>();
    for (let seed = 0; seed < 30; seed++) {
      const m = fightingMatch(seed);
      runUntil(m, (x) => x.phase === 'over', 200, IDLE, true);
      expect(m.phase).toBe('over');
      endings.add(m.result?.type ?? 'none');
    }
    expect(endings.has('ko')).toBe(true);
    expect([...endings].some((e) => e === 'mummy' || e === 'police')).toBe(true);
  });
});

describe('Papa ending', () => {
  it('Papa sends both gangs home and ends the match without hitting anyone', () => {
    const m = fightingMatch(9);
    const hpBefore = m.fighters.map((f) => f.hp);
    startEvent(m, 'papa');
    for (const f of m.fighters) expect(f.facing).toBe(f.side === 'A' ? -1 : 1);
    run(m, EVENTS.duration + 0.1);
    expect(m.result).toEqual({ type: 'papa' });
    expect(m.fighters.map((f) => f.hp)).toEqual(hpBefore);
    expect(buildNews(m).sub).toMatch(/Papa/);
  });

  it('Mummy now comes with a belan', () => {
    const m = fightingMatch(10);
    startEvent(m, 'mummy');
    run(m, EVENTS.duration + 0.1);
    expect(buildNews(m).sub).toMatch(/belan/);
  });
});

describe('news headline', () => {
  it('mentions the nuke and Mummy when both happened', () => {
    const m = fightingMatch(4);
    m.stats.topWeapon = 4;
    m.stats.nukes = 1;
    startEvent(m, 'mummy');
    run(m, EVENTS.duration + 0.1);
    const story = buildNews(m);
    const text = `${story.headline} ${story.sub} ${story.facts.join(' ')}`;
    expect(text).toMatch(/nuclear/i);
    expect(text).toMatch(/Mummy/);
    expect(story.weaponId).toBe('nuke');
  });

  it('mentions the trigger item and the ending', () => {
    const m = fightingMatch(5);
    for (const f of sideFighters(m, 'B')) f.hp = 0;
    m.result = { type: 'ko', winner: 'A' };
    const story = buildNews(m);
    expect(story.headline).toContain(m.intro.variation.item);
    expect(story.sub).toMatch(/winners/);
    expect(story.weaponId).toBeNull();
  });

  it('is stable for the same match', () => {
    const m = fightingMatch(6);
    m.result = { type: 'police' };
    expect(buildNews(m)).toEqual(buildNews(m));
  });
});

describe('crowd spacing', () => {
  it('pushes stacked fighters apart', () => {
    const m = fightingMatch(7);
    for (const f of m.fighters) f.x = 480;
    for (let i = 0; i < 120; i++) separate(m);
    const xs = m.fighters.filter(isActive).map((f) => f.x).sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThan(SPACING.enemy - 2);
  });

  it('keeps fighters from stacking during a crowded bot fight', () => {
    const m = fightingMatch(8);
    m.sides.A.bhaiCd = 0;
    callBhai(m, 'A');
    run(m, BHAI.arriveTime + 0.1, IDLE, true);
    let worst = Infinity;
    for (let i = 0; i < 600 && m.phase === 'fight'; i++) {
      run(m, STEP, IDLE, true);
      const standing = m.fighters.filter((f) => isActive(f) && f.state !== 'flee').sort((a, b) => a.x - b.x);
      for (let k = 1; k < standing.length; k++) {
        if (standing[k].side === standing[k - 1].side) worst = Math.min(worst, standing[k].x - standing[k - 1].x);
      }
    }
    expect(worst).toBeGreaterThan(SPACING.ally * 0.6);
  });
});
