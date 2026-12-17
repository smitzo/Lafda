import type { Item } from './constants';
import type { Rng } from './rng';

export type SideId = 'A' | 'B';
export type Phase = 'title' | 'intro' | 'fight' | 'over';
export type FighterState = 'idle' | 'walk' | 'punch' | 'hurt' | 'ko';

export interface Look {
  skin: string;
  shirt: string;
  pants: string;
  hair: number;
  mustache: boolean;
  glasses: boolean;
  scale: number;
}

export interface Fighter {
  id: number;
  side: SideId;
  name: string;
  look: Look;
  x: number;
  /** Drawing lane offset in px; purely visual, hits ignore it. */
  depth: number;
  vx: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  state: FighterState;
  stateT: number;
  punchCd: number;
  punchPending: boolean;
  walkPhase: number;
  /** KO flight: height above ground (negative = up), vertical speed, spin angle. */
  koY: number;
  koVy: number;
  koAngle: number;
  ai: { thinkT: number; move: -1 | 0 | 1; punch: boolean; gap: number };
}

export interface FighterInput {
  move: -1 | 0 | 1;
  punch: boolean;
}

export interface PlayerInput extends FighterInput {
  skip: boolean;
}

export type EffectKind = 'text' | 'star' | 'dust';

export interface Effect {
  kind: EffectKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  ttl: number;
  text?: string;
  color?: string;
  size?: number;
}

export interface IntroVariation {
  /** Which A / B fighter (index within side) does the bump. */
  bumperA: number;
  bumperB: number;
  /** Side whose fighter got bumped and speaks first. */
  victim: SideId;
  item: Item;
  line1: string;
  line2: string;
}

export interface IntroState {
  t: number;
  variation: IntroVariation;
}

export interface MatchResult {
  type: 'ko';
  winner: SideId;
}

export interface Match {
  seed: number;
  rng: Rng;
  phase: Phase;
  time: number;
  fightT: number;
  fighters: Fighter[];
  effects: Effect[];
  intro: IntroState;
  controlledId: number;
  shake: number;
  result: MatchResult | null;
  nextId: number;
}
