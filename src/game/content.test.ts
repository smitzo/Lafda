import { describe, expect, it } from 'vitest';
import { CHARACTERS, MODES } from './catalog';
import { FIGHTER } from './constants';
import { Character } from './content/character';
import { GameMode } from './content/mode';
import { createMatch } from './match';
import { Registry } from './registry';

describe('registry', () => {
  it('rejects duplicate ids and unknown lookups', () => {
    const r = new Registry<{ id: string }>('thing');
    r.register({ id: 'a' });
    expect(() => r.register({ id: 'a' })).toThrow(/already registered/);
    expect(() => r.get('b')).toThrow(/Unknown thing/);
    expect(r.find('b')).toBeUndefined();
    expect(r.ids()).toEqual(['a']);
  });
});

describe('match setup', () => {
  it('fills each gang from the mode and roster, with the character stats applied', () => {
    if (!MODES.has('test-duel')) MODES.register(new GameMode({ id: 'test-duel', label: 'Duel', blurb: '', perSide: 1, controllers: { A: 'human', B: 'bot' }, extras: false, pvp: false }));
    if (!CHARACTERS.has('test-tank')) CHARACTERS.register(new Character({ id: 'test-tank', name: 'Tank', blurb: '', tier: 'hero', stats: { hpScale: 1.5 }, look: { shirt: '#000000' } }));
    const m = createMatch(4, { mode: 'test-duel', stage: 'gully', roster: { A: ['test-tank'], B: [] } });
    expect(m.fighters).toHaveLength(2);
    const [me, them] = m.fighters;
    expect(me.name).toBe('Tank');
    expect(me.look.shirt).toBe('#000000');
    expect(me.maxHp).toBe(Math.round(FIGHTER.maxHp * 1.2 * 1.5));
    expect(them.characterId).toBe('gully');
  });

  it('keeps the classic 2 vs 2 setup by default', () => {
    expect(createMatch(1).fighters.map((f) => f.side)).toEqual(['A', 'A', 'B', 'B']);
  });
});
