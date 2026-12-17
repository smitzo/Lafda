import { describe, expect, it } from 'vitest';
import { createSide } from './anger';
import { bestWeapon, currentWeapon, cycleWeapon, unlockedWeapons, WEAPONS } from './weapons';

describe('weapon ladder', () => {
  it('is ordered chappal, stone, brick, bomb, nuke', () => {
    expect(WEAPONS.map((w) => w.id)).toEqual(['chappal', 'stone', 'brick', 'bomb', 'nuke']);
  });

  it('unlocks weapons strictly in order as anger rises', () => {
    let previous = 0;
    for (let anger = 0; anger <= 100; anger += 1) {
      const n = unlockedWeapons(anger).length;
      expect(n).toBeGreaterThanOrEqual(previous);
      expect(unlockedWeapons(anger).map((w) => w.id)).toEqual(WEAPONS.slice(0, n).map((w) => w.id));
      previous = n;
    }
    expect(unlockedWeapons(0).map((w) => w.id)).toEqual(['chappal']);
    expect(bestWeapon(99).id).toBe('bomb');
    expect(bestWeapon(100).id).toBe('nuke');
  });

  it('cycles down through unlocked weapons and wraps to the best', () => {
    const side = createSide();
    side.anger = 45;
    expect(currentWeapon(side).id).toBe('brick');
    cycleWeapon(side);
    expect(currentWeapon(side).id).toBe('stone');
    cycleWeapon(side);
    expect(currentWeapon(side).id).toBe('chappal');
    cycleWeapon(side);
    expect(currentWeapon(side).id).toBe('brick');
  });

  it('falls back to the best weapon when the pick gets locked again', () => {
    const side = createSide();
    side.anger = 70;
    cycleWeapon(side);
    expect(currentWeapon(side).id).toBe('brick');
    side.anger = 10;
    expect(currentWeapon(side).id).toBe('chappal');
  });
});
