import { EDITIONS, MODES } from '../game/catalog';
import { GAME_SPEED, STEP } from '../game/constants';
import { loadEdition } from '../editions/loaders';
import { tryCheat } from '../game/helpers';
import { chooseStyle, createMatch, DEFAULT_SETUP, setPlayerStyle, startIntro, stepMatch } from '../game/match';
import { armedWith } from '../game/moves';
import type { Match, MatchSetup, Style } from '../game/types';
import { Input } from '../input';
import { renderMatch } from '../render/scene';
import { fitCanvas } from '../render/view';
import { homeBadge, preparePool, recordMatch } from '../ui/profile';
import { EditionNav } from '../ui/editions';
import { ModeChips } from '../ui/modes';
import { bindScreens, lastStyle, rememberStyle, type Screens } from '../ui/screens';
import type { Router } from './router';
import { store } from './store';

const SEEN_INTRO_KEY = 'lafda.seenIntro';
const MODE_KEY = 'lafda.mode';
const DEFAULT_MODE = 'akela';

/** Options read from the URL (testing and clip recording). */
export interface AppOptions {
  /** The AI plays the player's side too. */
  autoplay: boolean;
  /** Every helper in the surprise pool. */
  unlockAll: boolean;
  /** Real-time multiplier on top of GAME_SPEED. */
  speed: number;
  seed: number | null;
}

export function optionsFromUrl(search: string): AppOptions {
  const params = new URLSearchParams(search);
  return {
    autoplay: params.has('autoplay'),
    unlockAll: params.has('unlockall'),
    speed: Math.min(16, Math.max(0.25, Number(params.get('speed')) || 1)),
    seed: params.has('seed') ? Number(params.get('seed')) : null,
  };
}

/**
 * The running game: owns the current match, the fixed-step loop, input, DOM screens and drawing.
 * The simulation itself stays in src/game; this class only wires it to the browser.
 */
export class LafdaApp {
  match: Match;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly input: Input;
  private readonly screens: Screens;
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly xpBox = document.querySelector<HTMLElement>('#xp-box') as HTMLElement;
  private readonly badge = document.querySelector<HTMLElement>('#home-badge') as HTMLElement;
  private readonly editionNav: EditionNav;
  private readonly modeChips: ModeChips;
  /** Mode KHELO starts: the one played last, Akela the first time. */
  private mode = MODES.find(store.get(MODE_KEY))?.id ?? DEFAULT_MODE;
  /** Edition being played; its bundle is loaded before a match uses its stage. */
  private edition = 'street';
  /** Resolves once the current edition's bundle has loaded. */
  private ready: Promise<unknown> = Promise.resolve();
  private paused = false;
  private lastPhase: Match['phase'];
  private acc = 0;
  private last = performance.now();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly opts: AppOptions,
    private readonly router: Router,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported');
    this.ctx = ctx;
    this.input = new Input(window, [document.querySelector('#touch-controls'), document.querySelector('#touch-duo')]);
    this.match = this.newMatch();
    this.lastPhase = this.match.phase;
    this.screens = bindScreens({
      onStart: () => void this.ready.then(() => this.begin(this.match)),
      onRematch: () => void this.ready.then(() => this.begin(this.newMatch())),
      onSkip: () => this.input.tap('skip'),
      onPause: () => this.togglePause(),
      onStyle: (style) => this.pickStyle(style),
      onCheat: (typed) => void tryCheat(this.match, typed),
      onRestart: () => {
        this.paused = false;
        this.screens.rematch();
      },
    });
    homeBadge(this.badge);
    this.editionNav = new EditionNav(document.querySelector('#edition-nav') as HTMLElement, router);
    this.modeChips = new ModeChips(document.querySelector('#mode-chips') as HTMLElement, (id) => this.useMode(id));
    this.modeChips.show(this.mode);
    router.onChange((r) => this.useEdition(r.edition));
    this.useEdition(router.current().edition);
  }

  /** Switches edition: loads its bundle, then (on the home screen) swaps in a match on its stage. */
  useEdition(id: string): void {
    const edition = EDITIONS.get(id);
    this.editionNav.show(id);
    document.title = id === 'street' ? 'Lafda' : `${edition.title} · Lafda`;
    this.ready = loadEdition(id).then(() => {
      if (this.edition === id) return;
      this.edition = id;
      if (this.match.phase === 'title') this.match = this.newMatch();
    });
  }

  /** Picks the mode KHELO will start; the home scene shows it right away. */
  useMode(id: string): void {
    this.mode = MODES.get(id).id;
    store.set(MODE_KEY, this.mode);
    this.modeChips.show(this.mode);
    if (this.match.phase === 'title') this.match = this.newMatch();
  }

  private setup(): MatchSetup {
    return { ...DEFAULT_SETUP, mode: this.mode, stage: EDITIONS.get(this.edition).defaultStage() };
  }

  run(): void {
    requestAnimationFrame(this.frame);
  }

  private newMatch(): Match {
    return createMatch(this.opts.seed ?? Math.floor(Math.random() * 2 ** 31), this.setup());
  }

  /** Bots pick their own style; a human is asked after the intro (autoplay keeps the last style). */
  private begin(m: Match): void {
    this.match = m;
    this.router.remember(this.edition);
    const duo = MODES.get(m.setup.mode).humans() === 2;
    this.input.twoPlayer = duo;
    // Two players skip the style question: both start hand to hand, straight into the fight.
    m.askStyle = !this.opts.autoplay && !duo;
    preparePool(m, this.opts.unlockAll);
    if (this.opts.autoplay) setPlayerStyle(m, lastStyle());
    startIntro(m);
    this.input.clearTaps();
  }

  private pickStyle(style: Style): void {
    rememberStyle(style);
    chooseStyle(this.match, style);
    // The key that answered must not also punch or start a throw.
    this.input.releaseAll();
  }

  /** True on the home and results screens, when an update may reload the page. */
  betweenMatches(): boolean {
    return this.match.phase === 'title' || this.match.phase === 'over';
  }

  private canPause(): boolean {
    const p = this.match.phase;
    return p === 'intro' || p === 'fight' || p === 'event';
  }

  /** Pausing freezes the simulation; the scene stays drawn under the controls card. */
  private togglePause(): void {
    if (!this.paused && !this.canPause()) return;
    this.paused = !this.paused;
    this.input.releaseAll();
  }

  private seenIntro(): boolean {
    return store.get(SEEN_INTRO_KEY) === '1';
  }

  private readonly frame = (now: number): void => {
    const { input, screens } = this;
    this.acc += Math.min(0.1, (now - this.last) / 1000) * this.opts.speed * GAME_SPEED;
    this.last = now;

    if (this.match.phase === 'title' && input.consume('skip')) screens.start();
    if (this.match.phase === 'over' && input.consume('rematch')) screens.rematch();
    if (input.consume('pause')) this.togglePause();
    if (input.consume('cheat') && this.match.phase === 'fight' && !this.paused) screens.openCheat();
    if (this.paused && !this.canPause()) this.paused = false;
    if (this.paused) this.acc = 0;

    let steps = 0;
    while (this.acc >= STEP && steps < 40) {
      const playerInput = input.read();
      if (this.match.phase === 'choose') {
        // J = hand to hand, K = throw, Enter = same as last time.
        if (playerInput.punch) this.pickStyle('brawler');
        else if (playerInput.throw) this.pickStyle('thrower');
        else if (playerInput.skip) this.pickStyle(lastStyle());
      }
      // Skipping is only offered after the intro has been seen once.
      if (!this.seenIntro()) playerInput.skip = false;
      const input2 = this.input.twoPlayer ? input.read(2) : undefined;
      stepMatch(this.match, playerInput, { autoplay: this.opts.autoplay, input2 });
      this.acc -= STEP;
      steps++;
    }

    this.onPhaseChange();
    screens.sync(this.match, this.seenIntro(), this.paused);
    renderMatch(this.ctx, this.match, fitCanvas(this.canvas), { reducedMotion: this.reducedMotion.matches });
    requestAnimationFrame(this.frame);
  };

  private onPhaseChange(): void {
    const phase = this.match.phase;
    if (phase === this.lastPhase) return;
    if (phase === 'over') recordMatch(this.match, this.xpBox);
    if (phase === 'title' || this.lastPhase === 'over') homeBadge(this.badge);
    if (this.lastPhase === 'intro') store.set(SEEN_INTRO_KEY, '1');
    this.lastPhase = phase;
  }

  /** Read-only snapshot for automated smoke tests (window.__lafda). */
  testHook(): object {
    const cur = (): Match => this.match;
    const hero = () => {
      const f = cur().fighters.find((x) => x.id === cur().controlledId);
      return { state: f?.state ?? 'none', charge: f?.charge ?? -1, dodgeCd: f?.dodgeCd ?? 0 };
    };
    return {
      get phase() {
        return cur().phase;
      },
      get result() {
        return cur().result;
      },
      get setup() {
        return cur().setup;
      },
      get stats() {
        const m = cur();
        return { ...m.stats, flash: m.flash, projectiles: m.projectiles.length, arriving: m.fighters.filter((f) => f.arrival).length, bhaisCalledA: m.sides.A.bhaisCalled, fighters: m.fighters.length, cutscene: m.cutscene ? m.cutscene.t : -1, hero: hero(), helpersOnScreen: m.helpers.map((h) => h.id) };
      },
      /** Fighter states plus 'armed' when any fist holds a stone or brick. */
      get states() {
        const list: string[] = cur().fighters.map((f) => f.state);
        if (cur().fighters.some((f) => f.state !== 'ko' && armedWith(cur(), f))) list.push('armed');
        return list;
      },
      get introLines() {
        return [cur().intro.variation.line1, cur().intro.variation.line2];
      },
    };
  }
}
