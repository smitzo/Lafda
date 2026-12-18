import { makeLook } from '../look';
import type { Rng } from '../rng';
import type { Look, SideId } from '../types';

/** How a character differs from an ordinary gully fighter. 1 = normal. */
export interface CharacterStats {
  hpScale: number;
  speedScale: number;
  /** Multiplies every hit this character lands. */
  powerScale: number;
}

export interface CharacterSpec {
  id: string;
  name: string;
  blurb: string;
  /** 'regular' fighters are free and random-looking; heroes are unlockable and have a fixed look. */
  tier: 'regular' | 'hero';
  /** Lafda Coins to unlock (0 = free). */
  price?: number;
  stats?: Partial<CharacterStats>;
  /** Fixed parts of the look (heroes); anything left out is rolled. */
  look?: Partial<Look>;
  /** Random names for regular fighters, per side. */
  names?: Record<SideId, readonly string[]>;
}

const NORMAL: CharacterStats = { hpScale: 1, speedScale: 1, powerScale: 1 };

/** A playable character. Subclass it to give a character its own behaviour (specials, supers) later. */
export class Character {
  readonly id: string;
  readonly name: string;
  readonly blurb: string;
  readonly tier: 'regular' | 'hero';
  readonly price: number;
  readonly stats: CharacterStats;

  constructor(protected readonly spec: CharacterSpec) {
    this.id = spec.id;
    this.name = spec.name;
    this.blurb = spec.blurb;
    this.tier = spec.tier;
    this.price = spec.price ?? 0;
    this.stats = { ...NORMAL, ...spec.stats };
  }

  /** The fighter's name in a match: heroes keep theirs, regulars get a random street name. */
  fighterName(rng: Rng, side: SideId, taken: readonly string[]): string {
    const pool = this.spec.names?.[side].filter((n) => !taken.includes(n));
    return pool && pool.length > 0 ? rng.pick(pool) : this.name;
  }

  look(rng: Rng, side: SideId): Look {
    return { ...makeLook(rng, side), ...this.spec.look };
  }
}
