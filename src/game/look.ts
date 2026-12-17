import type { Rng } from './rng';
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

export function makeLook(rng: Rng, side: SideId, build: Build = 'hero'): Look {
  const bhai = build === 'bhai';
  return {
    build,
    skin: rng.pick(SKINS),
    shirt: rng.pick(SHIRTS[build][side]),
    pants: rng.pick(PANTS),
    hair: rng.int(0, 2),
    mustache: bhai || rng.chance(0.45),
    glasses: !bhai && rng.chance(0.15),
    scale: bhai ? rng.range(1.1, 1.18) : rng.range(0.94, 1.06),
  };
}
