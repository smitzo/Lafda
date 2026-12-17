import { describe, expect, it } from 'vitest';
import { damageMarks, damageStage } from './damage';

describe('damage stages', () => {
  it('follows health with stages at 80, 60, 40 and 20 percent', () => {
    const stage = (pct: number): number => damageStage({ hp: pct, maxHp: 100 });
    expect(stage(100)).toBe(0);
    expect(stage(80)).toBe(0);
    expect(stage(79)).toBe(1);
    expect(stage(59)).toBe(2);
    expect(stage(39)).toBeGreaterThanOrEqual(3);
    expect(stage(19)).toBe(4);
    expect(stage(-5)).toBe(4);
  });

  it('never goes back down as health falls', () => {
    let last = 0;
    for (let hp = 150; hp >= 0; hp--) {
      const s = damageStage({ hp, maxHp: 150 });
      expect(s).toBeGreaterThanOrEqual(last);
      last = s;
    }
  });

  it('gives each fighter stable marks', () => {
    expect(damageMarks(7)).toEqual(damageMarks(7));
    expect(damageMarks(7)).not.toEqual(damageMarks(8));
  });
});
