import { ARENA_MAX, ARENA_MIN } from '../constants';

export interface StageSpec {
  id: string;
  name: string;
  /** Edition this stage belongs to. */
  edition: string;
  arenaMin?: number;
  arenaMax?: number;
}

/** Where a fight happens. Rules only; each stage's look is a StageRenderer in render/stages. */
export class Stage {
  readonly id: string;
  readonly name: string;
  readonly edition: string;
  readonly arenaMin: number;
  readonly arenaMax: number;

  constructor(spec: StageSpec) {
    this.id = spec.id;
    this.name = spec.name;
    this.edition = spec.edition;
    this.arenaMin = spec.arenaMin ?? ARENA_MIN;
    this.arenaMax = spec.arenaMax ?? ARENA_MAX;
  }
}
