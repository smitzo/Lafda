import type { Rng } from './rng';
import type { Look, SideId } from './types';

const SKINS = ['#F1C27D', '#E0AC69', '#C68642', '#8D5524', '#FFDBAC'];
const SHIRTS: Record<SideId, string[]> = {
  A: ['#3BCEAC', '#2BB596', '#5FE0C2', '#3A86FF'],
  B: ['#EE4266', '#D62F55', '#FF6B8B', '#FF8C42'],
};
const PANTS = ['#2E3A59', '#3D3D3D', '#5B4636', '#22313F'];

export function makeLook(rng: Rng, side: SideId): Look {
  return {
    skin: rng.pick(SKINS),
    shirt: rng.pick(SHIRTS[side]),
    pants: rng.pick(PANTS),
    hair: rng.int(0, 2),
    mustache: rng.chance(0.45),
    glasses: rng.chance(0.15),
    scale: rng.range(0.94, 1.06),
  };
}
