import './style.css';
import { GAME_SPEED, STEP } from './game/constants';
import { createMatch, setPlayerStyle, startIntro, stepMatch } from './game/match';
import { tryCheat, type HelperPick } from './game/helpers';
import { armedWith } from './game/moves';
import type { Match, Style } from './game/types';
import { Input } from './input';
import { renderMatch } from './render/scene';
import { fitCanvas } from './render/view';
import { bindScreens, readPick, restorePicks } from './ui/screens';

restorePicks();

const SEEN_INTRO_KEY = 'lafda.seenIntro';
const params = new URLSearchParams(location.search);
const autoplay = params.has('autoplay');
const speed = Math.min(16, Math.max(0.25, Number(params.get('speed')) || 1));
const fixedSeed = params.has('seed') ? Number(params.get('seed')) : null;

const canvas = document.querySelector<HTMLCanvasElement>('#stage');
const ctx = canvas?.getContext('2d');
if (!canvas || !ctx) throw new Error('Canvas not supported');

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const input = new Input(window, document.querySelector('#touch-controls'));
const newSeed = (): number => fixedSeed ?? Math.floor(Math.random() * 2 ** 31);

let match: Match = createMatch(newSeed());
const seenIntro = (): boolean => {
  try {
    return localStorage.getItem(SEEN_INTRO_KEY) === '1';
  } catch {
    return false;
  }
};

/** Title-screen choices: fighting style and who comes when you press E. */
function applyPicks(m: Match): void {
  setPlayerStyle(m, readPick<Style>('style', ['brawler', 'thrower'], 'brawler'));
  m.playerHelper = readPick<HelperPick>('helper', ['surprise', 'mummy', 'papa'], 'surprise');
}

const screens = bindScreens({
  onStart: () => {
    applyPicks(match);
    startIntro(match);
    input.clearTaps();
  },
  onRematch: () => {
    match = createMatch(newSeed());
    applyPicks(match);
    startIntro(match);
    input.clearTaps();
  },
  onSkip: () => input.tap('skip'),
  onPause: () => togglePause(),
  onCheat: (typed) => {
    tryCheat(match, typed);
  },
  onRestart: () => {
    paused = false;
    screens.rematch();
  },
});

/** Pausing freezes the simulation; the scene stays drawn under the controls card. */
let paused = false;
const canPause = (): boolean => match.phase === 'intro' || match.phase === 'fight' || match.phase === 'event';
function togglePause(): void {
  if (!paused && !canPause()) return;
  paused = !paused;
  input.releaseAll();
}

let lastPhase = match.phase;
let acc = 0;
let last = performance.now();

function frame(now: number): void {
  acc += Math.min(0.1, (now - last) / 1000) * speed * GAME_SPEED;
  last = now;

  if (match.phase === 'title' && input.consume('skip')) screens.start();
  if (match.phase === 'over' && input.consume('rematch')) screens.rematch();
  if (input.consume('pause')) togglePause();
  if (input.consume('cheat') && match.phase === 'fight' && !paused) screens.openCheat();
  if (paused && !canPause()) paused = false;
  if (paused) acc = 0;

  let steps = 0;
  while (acc >= STEP && steps < 40) {
    const playerInput = input.read();
    // Skipping is only offered after the intro has been seen once.
    if (!seenIntro()) playerInput.skip = false;
    stepMatch(match, playerInput, { autoplay });
    acc -= STEP;
    steps++;
  }

  if (match.phase !== lastPhase) {
    if (lastPhase === 'intro') {
      try {
        localStorage.setItem(SEEN_INTRO_KEY, '1');
      } catch {
        /* storage unavailable: intro just stays unskippable */
      }
    }
    lastPhase = match.phase;
  }
  screens.sync(match, seenIntro(), paused);

  const view = fitCanvas(canvas as HTMLCanvasElement);
  renderMatch(ctx as CanvasRenderingContext2D, match, view, { reducedMotion: reducedMotionQuery.matches });
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

/** Controlled fighter's move state for the test hook. */
function heroStats(): { state: string; charge: number; dodgeCd: number } {
  const f = match.fighters.find((x) => x.id === match.controlledId);
  return { state: f?.state ?? 'none', charge: f?.charge ?? -1, dodgeCd: f?.dodgeCd ?? 0 };
}

// Read-only hook for automated smoke tests.
Object.defineProperty(window, '__lafda', {
  value: {
    get phase() {
      return match.phase;
    },
    get result() {
      return match.result;
    },
    get stats() {
      return { ...match.stats, flash: match.flash, projectiles: match.projectiles.length, arriving: match.fighters.filter((f) => f.arrival).length, bhaisCalledA: match.sides.A.bhaisCalled, fighters: match.fighters.length, cutscene: match.cutscene ? match.cutscene.t : -1, hero: heroStats(), helpersOnScreen: match.helpers.map((h) => h.id) };
    },
    /** Fighter states plus 'armed' when any fist holds a stone or brick. */
    get states() {
      const list: string[] = match.fighters.map((f) => f.state);
      if (match.fighters.some((f) => f.state !== 'ko' && armedWith(match, f))) list.push('armed');
      return list;
    },
    get introLines() {
      return [match.intro.variation.line1, match.intro.variation.line2];
    },
  },
});
