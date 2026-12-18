import type { Item } from './constants';
import type { Rng } from './rng';

export type SideId = 'A' | 'B';
/** 'choose': the intro is over and the player is picking a fighting style. */
export type Phase = 'title' | 'intro' | 'choose' | 'fight' | 'event' | 'over';
export type EventKind = 'mummy' | 'papa' | 'police';
export type Build = 'hero' | 'bhai';
export type FighterState = 'idle' | 'walk' | 'punch' | 'kick' | 'flykick' | 'throw' | 'dodge' | 'hurt' | 'flee' | 'ko';
export type MeleeId = 'punch' | 'kick' | 'flykick';
/** Brawler stays close and kicks; thrower keeps away and throws. */
export type Style = 'brawler' | 'thrower';
export type WeaponId = 'chappal' | 'stone' | 'brick' | 'bomb' | 'nuke';
export type ArrivalStyle = 'run' | 'bike' | 'auto';

export interface Look {
  /** Heroes start the fight; bhais are called in and look like local dadas. */
  build: Build;
  skin: string;
  shirt: string;
  pants: string;
  hair: number;
  mustache: boolean;
  glasses: boolean;
  scale: number;
  /** Shirt print for heroes (bhais wear a vest). */
  pattern: 'plain' | 'stripes' | 'checks' | 'print';
  beard: 'none' | 'stubble' | 'full';
  headwear: 'none' | 'cap' | 'topi';
  extra: 'none' | 'watch' | 'kada' | 'gamchha';
  chappal: string;
  /** Second colour for caps and prints. */
  accent: string;
}

export interface Fighter {
  id: number;
  side: SideId;
  name: string;
  /** Registry id of the character played (see game/catalog.ts). */
  characterId: string;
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
  throwCd: number;
  /** Weapon leaving the hand once the throw animation reaches release. */
  throwPending: WeaponId | null;
  /** Charge 0..1 of the pending throw: sets where it lands and how hard it hits. */
  throwPower: number;
  /** Throw charge while the button is held; null when not charging. */
  charge: number | null;
  dodgeCd: number;
  dodgeDir: 1 | -1;
  style: Style;
  /** Punches in the current chain, and time since the last one. */
  combo: number;
  comboT: number;
  kickCd: number;
  isBhai: boolean;
  /** Set while a called bhai is still arriving; arriving fighters cannot hit or be hit. */
  arrival: { style: ArrivalStyle; t: number; fromX: number; toX: number } | null;
  walkPhase: number;
  /** KO flight: height above ground (negative = up), vertical speed, spin angle. */
  koY: number;
  koVy: number;
  koAngle: number;
  ai: { thinkT: number; move: -1 | 0 | 1; punch: boolean; throw: WeaponId | null; dodge: boolean; melee: 'kick' | 'flykick' | null; gap: number };
}

export interface FighterInput {
  move: -1 | 0 | 1;
  punch: boolean;
  /** Throw this weapon now, with `throwPower` charge (bots pick it directly, players charge it). */
  throw: WeaponId | null;
  throwPower?: number;
  /** Player is holding throw: keep charging. */
  charging?: boolean;
  dodge?: boolean;
  /** Bots ask for kicks directly; the player reaches them through combos and dodges. */
  melee?: 'kick' | 'flykick';
}

export interface PlayerInput {
  move: -1 | 0 | 1;
  punch: boolean;
  throw: boolean;
  cycle: boolean;
  bhai: boolean;
  /** Call your helper (or a surprise). */
  helper: boolean;
  dodge: boolean;
  skip: boolean;
}

export type HelperId = 'dogesh' | 'saanp' | 'mummy' | 'papa' | 'parents' | 'tanashah';

/** A surprise helper on screen. Behaviour comes from its HELPERS entry. */
export interface Helper {
  id: HelperId;
  side: SideId;
  dir: 1 | -1;
  x: number;
  depth: number;
  t: number;
  phase: 'enter' | 'act' | 'leave';
  /** Fighter ids already hit (or markers for one-shot actions). */
  hit: number[];
  targetId: number | null;
  timer: number;
  fromX?: number;
  /** Height off the ground, for thrown helpers. */
  lift?: number;
}

export interface SideState {
  anger: number;
  bhaisCalled: number;
  bhaiCd: number;
  helperCd: number;
  /** Player-chosen weapon; null means "best unlocked". */
  selected: WeaponId | null;
}

export interface Projectile {
  id: number;
  weapon: WeaponId;
  side: SideId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  t: number;
  /** Damage multiplier from the throw's charge. */
  damageScale: number;
}

export type EffectKind = 'text' | 'star' | 'dust' | 'boom' | 'mushroom' | 'vehicle';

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
  style?: ArrivalStyle;
  facing?: 1 | -1;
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

export type MatchResult = { type: 'ko'; winner: SideId } | { type: EventKind };

/** A random ending in progress: an NPC walks in and everyone runs. */
export interface MatchEvent {
  kind: EventKind;
  t: number;
  /** NPC position and walking direction. */
  x: number;
  dir: 1 | -1;
}

/** Fight freezes while the nuke cutscene plays; the bomb then drops at `targetX`. */
export interface Cutscene {
  kind: 'nuke';
  t: number;
  side: SideId;
  targetX: number;
}

export interface MatchStats {
  /** Index into the weapon ladder of the biggest weapon thrown, -1 if none. */
  topWeapon: number;
  nukes: number;
  /** Helpers called this match, in order. */
  helpers: HelperId[];
  /** Throws by the player's fighter. */
  playerThrows: number;
  /** Helpers the player's side called. */
  helpersA: number;
}

/** What to play: mode, stage and who fills each gang's slots (character ids; missing slots are gully fighters). */
export interface MatchSetup {
  mode: string;
  stage: string;
  roster: Record<SideId, string[]>;
}

export interface Match {
  seed: number;
  setup: MatchSetup;
  rng: Rng;
  phase: Phase;
  time: number;
  fightT: number;
  fighters: Fighter[];
  projectiles: Projectile[];
  sides: Record<SideId, SideState>;
  effects: Effect[];
  /** White-out strength after a nuke, 0..1. */
  flash: number;
  intro: IntroState;
  /** Player 1's fighter (side A). */
  controlledId: number;
  /** Player 2's fighter (side B) when a second person plays on this device; null when B is the AI. */
  rivalId: number | null;
  shake: number;
  result: MatchResult | null;
  event: MatchEvent | null;
  cutscene: Cutscene | null;
  helpers: Helper[];
  /** Ask the player for a fighting style after the intro instead of going straight to the fight. */
  askStyle: boolean;
  /** What the player brings: a fixed helper or a surprise roll. */
  playerHelper: HelperId | 'surprise';
  /** Helpers the player's surprise can roll (unlocked plus today's guest). Empty means the whole roster. */
  helperPool: HelperId[];
  stats: MatchStats;
  nextId: number;
}
