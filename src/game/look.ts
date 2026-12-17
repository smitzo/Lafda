import { createRng, type Rng } from './rng';
import type { Build, Look, SideId } from './types';

const SKINS = ['#F1C27D', '#E0AC69', '#C68642', '#8D5524', '#FFDBAC'];
const SHIRTS: Record<Build, Record<SideId, string[]>> = {
  hero: {
    A: ['#3BCEAC', '#2BB596', '#5FE0C2', '#3A86FF'],
    B: ['#EE4266', '#D62F55', '#FF6B8B', '#FF8C42'],
  },
  // Bhais wear a darker shade of the team colour so the team still reads at a glance.
  bhai: {
    A: ['#1F8A73', '#176B5A', '#2563C9'],
    B: ['#A61E3D', '#8C1C38', '#C2571F'],
  },
};
const PANTS = ['#2E3A59', '#3D3D3D', '#5B4636', '#22313F'];
const CHAPPALS = ['#3A3A3A', '#6B4F3A', '#1F6FB2', '#B23A48'];
const ACCENTS = ['#FFD23F', '#FFF8E7', '#540D6E', '#1A1A1A', '#FF8C42'];

export function makeLook(rng: Rng, side: SideId, build: Build = 'hero'): Look {
  const bhai = build === 'bhai';
  const base = {
    build,
    skin: rng.pick(SKINS),
    shirt: rng.pick(SHIRTS[build][side]),
    pants: rng.pick(PANTS),
    hair: rng.int(0, 2),
    mustache: bhai || rng.chance(0.45),
    glasses: !bhai && rng.chance(0.15),
    scale: bhai ? rng.range(1.1, 1.18) : rng.range(0.94, 1.06),
  };
  // Seeded from the scale already drawn, so details never consume the match RNG or reshuffle a seeded match.
  return { ...base, ...details(createRng(Math.floor(base.scale * 1e9) % 2 ** 30), bhai) };
}

/** Small details that make each fighter look like a different person. Uses its own RNG so adding details never reshuffles a match. */
function details(rng: Rng, bhai: boolean): Pick<Look, 'pattern' | 'beard' | 'headwear' | 'extra' | 'chappal' | 'accent'> {
  return {
    pattern: bhai ? 'plain' : rng.pick(['plain', 'stripes', 'checks', 'print'] as const),
    beard: rng.pick(bhai ? (['stubble', 'full', 'none'] as const) : (['none', 'none', 'stubble', 'full'] as const)),
    headwear: bhai ? 'none' : rng.pick(['none', 'none', 'cap', 'topi'] as const),
    extra: rng.pick(bhai ? (['kada', 'watch', 'none'] as const) : (['none', 'watch', 'kada', 'gamchha'] as const)),
    chappal: rng.pick(CHAPPALS),
    accent: rng.pick(ACCENTS),
  };
}
