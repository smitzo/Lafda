import type { SideId } from '../types';

/** Who controls a side: a person at this device, or the AI. */
export type Controller = 'human' | 'bot';

export interface GameModeSpec {
  id: string;
  label: string;
  blurb: string;
  /** Fighters each gang starts with. */
  perSide: number;
  controllers: Record<SideId, Controller>;
  /** Bhais and surprise helpers allowed. */
  extras: boolean;
  /** Player vs player: paid-for hero bonuses are capped so nobody pays to win. */
  pvp: boolean;
}

/** A way to play (Akela, Gang, Dost...). New modes register a GameMode; the match reads it, never a mode id. */
export class GameMode {
  readonly id: string;
  readonly label: string;
  readonly blurb: string;
  readonly perSide: number;
  readonly controllers: Record<SideId, Controller>;
  readonly extras: boolean;
  readonly pvp: boolean;

  constructor(spec: GameModeSpec) {
    this.id = spec.id;
    this.label = spec.label;
    this.blurb = spec.blurb;
    this.perSide = spec.perSide;
    this.controllers = spec.controllers;
    this.extras = spec.extras;
    this.pvp = spec.pvp;
  }

  humans(): number {
    return (['A', 'B'] as const).filter((s) => this.controllers[s] === 'human').length;
  }
}
