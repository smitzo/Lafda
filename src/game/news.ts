import { createRng } from './rng';
import type { Match } from './types';
import { WEAPONS } from './weapons';

export interface NewsStory {
  kicker: string;
  headline: string;
  sub: string;
  facts: string[];
  city: string;
  /** Weapon to feature in the card art; null when nothing was thrown. */
  weaponId: (typeof WEAPONS)[number]['id'] | null;
}

const CITIES = ['Pune', 'Mumbai', 'Indore', 'Lucknow', 'Delhi', 'Jaipur', 'Nagpur', 'Patna', 'Surat', 'Bhopal'] as const;

/** How the fight escalated, indexed by the biggest weapon thrown (+1, so "nothing thrown" is 0). */
const ESCALATION = ['a full-on fist fight', 'a chappal war', 'stone pelting', 'a brick attack', 'sutli bomb blasts', 'NUCLEAR WAR'] as const;

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Builds the fake headline for the end screen from what actually happened in the match. */
export function buildNews(m: Match): NewsStory {
  const rng = createRng(m.seed ^ 0x5eed);
  const city = rng.pick(CITIES);
  const item = m.intro.variation.item;
  const escalation = ESCALATION[Math.min(ESCALATION.length - 1, m.stats.topWeapon + 1)];
  const injured = m.fighters.filter((f) => f.state === 'ko').length;
  const bhais = m.fighters.filter((f) => f.isBhai).length;
  const r = m.result;

  let sub: string;
  if (!r || r.type === 'ko') {
    sub =
      r?.winner === 'B'
        ? `Teri gang retreats and vows to "call the bhais earlier next time". ${plural(injured, 'person', 'people')} injured.`
        : `Teri gang declared winners. Unki gang insists they were "leaving anyway". ${plural(injured, 'person', 'people')} injured.`;
  } else if (r.type === 'mummy') {
    sub = `Then Mummy arrived with a belan and the lafda ended instantly. ${plural(injured, 'person', 'people')} injured, everyone grounded.`;
  } else if (r.type === 'papa') {
    sub = `Then Papa arrived and took off his belt. Both gangs suddenly remembered pending homework. ${plural(injured, 'person', 'people')} injured.`;
  } else {
    sub = `A police siren ended it; both gangs vanished in 4 seconds. ${plural(rng.int(3, 12), 'chappal', 'chappals')} recovered from the scene.`;
  }

  return {
    kicker: 'BREAKING NEWS',
    headline: `Shoulder bump over ${item} in ${city} gully escalates to ${escalation}`,
    sub,
    facts: [`${Math.max(1, Math.round(m.fightT))}s of lafda`, plural(bhais, 'bhai called', 'bhais called'), plural(m.stats.nukes, 'nuke', 'nukes')],
    city,
    weaponId: m.stats.topWeapon >= 0 ? WEAPONS[m.stats.topWeapon].id : null,
  };
}
