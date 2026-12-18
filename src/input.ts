import type { PlayerInput } from './game/types';

/** Logical buttons shared by keyboard and touch. Hold buttons are read each step; tap buttons fire once. */
export type HoldKey = 'left' | 'right' | 'punch' | 'throw';
export type PlayerTap = 'cycle' | 'bhai' | 'dodge' | 'cameo';
/** Taps that belong to the whole game rather than one player. */
export type GlobalTap = 'skip' | 'rematch' | 'start' | 'pause' | 'cheat';
export type TapKey = PlayerTap | GlobalTap;
export type PlayerNo = 1 | 2;

type Binding = { player: PlayerNo; key: HoldKey | PlayerTap } | { player: 0; key: GlobalTap };

/** One player at the keyboard: the classic layout, arrows included. */
const SOLO_KEYS: Record<string, HoldKey | TapKey> = {
  KeyA: 'left',
  KeyD: 'right',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyJ: 'punch',
  Space: 'punch',
  KeyK: 'throw',
  KeyL: 'cycle',
  KeyQ: 'cycle',
  KeyB: 'bhai',
  KeyE: 'cameo',
  ShiftLeft: 'dodge',
  ShiftRight: 'dodge',
};

/** Two players at one keyboard: P1 keeps the left side, P2 gets the arrows and the keys around them. */
const DUO_KEYS: Record<string, { player: PlayerNo; key: HoldKey | PlayerTap }> = {
  KeyA: { player: 1, key: 'left' },
  KeyD: { player: 1, key: 'right' },
  KeyJ: { player: 1, key: 'punch' },
  Space: { player: 1, key: 'punch' },
  KeyK: { player: 1, key: 'throw' },
  KeyQ: { player: 1, key: 'cycle' },
  KeyB: { player: 1, key: 'bhai' },
  KeyE: { player: 1, key: 'cameo' },
  ShiftLeft: { player: 1, key: 'dodge' },
  ArrowLeft: { player: 2, key: 'left' },
  ArrowRight: { player: 2, key: 'right' },
  Period: { player: 2, key: 'punch' },
  Numpad1: { player: 2, key: 'punch' },
  Slash: { player: 2, key: 'throw' },
  Numpad2: { player: 2, key: 'throw' },
  ShiftRight: { player: 2, key: 'dodge' },
  ArrowDown: { player: 2, key: 'dodge' },
  BracketRight: { player: 2, key: 'cycle' },
  Quote: { player: 2, key: 'bhai' },
  Semicolon: { player: 2, key: 'cameo' },
};

const GLOBAL_KEYS: Record<string, GlobalTap> = {
  Enter: 'skip',
  Escape: 'pause',
  KeyP: 'pause',
  KeyR: 'rematch',
  KeyT: 'cheat',
};

const HOLD_KEYS = new Set<string>(['left', 'right', 'punch', 'throw']);
const isHold = (k: string): k is HoldKey => HOLD_KEYS.has(k);

/** Two presses of the same direction within this window dodge that way. */
const DOUBLE_TAP_MS = 260;

/** Buttons one player holds and taps. */
class PlayerPad {
  readonly held = new Set<HoldKey>();
  /** Hold keys pressed since the last read, so a tap shorter than a frame still counts. */
  readonly pressedOnce = new Set<HoldKey>();
  readonly taps = new Set<PlayerTap>();
  private lastDirPress: { key: HoldKey; at: number } | null = null;

  press(key: HoldKey): void {
    this.held.add(key);
    this.pressedOnce.add(key);
    if (key === 'left' || key === 'right') {
      const now = performance.now();
      if (this.lastDirPress?.key === key && now - this.lastDirPress.at < DOUBLE_TAP_MS) {
        this.taps.add('dodge');
        this.lastDirPress = null;
      } else {
        this.lastDirPress = { key, at: now };
      }
    }
  }

  consume(key: PlayerTap): boolean {
    const had = this.taps.has(key);
    this.taps.delete(key);
    return had;
  }

  clear(): void {
    this.held.clear();
    this.pressedOnce.clear();
    this.taps.clear();
  }

  read(): Omit<PlayerInput, 'skip'> {
    const down = (k: HoldKey): boolean => this.held.has(k) || this.pressedOnce.has(k);
    const move = (down('right') ? 1 : 0) - (down('left') ? 1 : 0);
    const input = {
      move: move as -1 | 0 | 1,
      punch: down('punch'),
      throw: down('throw'),
      cycle: this.consume('cycle'),
      bhai: this.consume('bhai'),
      helper: this.consume('cameo'),
      dodge: this.consume('dodge'),
    };
    this.pressedOnce.clear();
    return input;
  }
}

/** Keyboard and touch for one or two players on this device. */
export class Input {
  private readonly pads: Record<PlayerNo, PlayerPad> = { 1: new PlayerPad(), 2: new PlayerPad() };
  private readonly taps = new Set<GlobalTap>();
  /** Two players share the keyboard (Dost mode). */
  twoPlayer = false;

  constructor(target: Window, touchRoots: (HTMLElement | null)[]) {
    target.addEventListener('keydown', (e) => {
      // Typing in the cheat box must not move or punch.
      if (e.target instanceof HTMLInputElement) return;
      const bind = this.bindingFor(e.code);
      if (!bind) return;
      // Space also skips the intro, so the same key starts the fight and punches.
      if (e.code === 'Space') this.tap('skip');
      if (!e.repeat) this.press(bind);
      if (e.target === document.body) e.preventDefault();
    });
    target.addEventListener('keyup', (e) => {
      const bind = this.bindingFor(e.code);
      if (bind && bind.player !== 0 && isHold(bind.key)) this.pads[bind.player].held.delete(bind.key);
    });
    target.addEventListener('blur', () => this.releaseAll());
    for (const root of touchRoots) if (root) this.bindTouch(root);
  }

  private bindingFor(code: string): Binding | null {
    const global = GLOBAL_KEYS[code] ?? (code === 'Slash' && !this.twoPlayer ? 'cheat' : undefined);
    if (global) return { player: 0, key: global };
    if (this.twoPlayer) return DUO_KEYS[code] ?? null;
    const solo = SOLO_KEYS[code];
    return solo ? ({ player: 1, key: solo } as Binding) : null;
  }

  private press(bind: Binding): void {
    if (bind.player === 0) this.tap(bind.key);
    else if (isHold(bind.key)) this.pads[bind.player].press(bind.key);
    else this.pads[bind.player].taps.add(bind.key);
  }

  private bindTouch(root: HTMLElement): void {
    for (const btn of root.querySelectorAll<HTMLElement>('[data-key]')) {
      const key = btn.dataset.key as HoldKey | TapKey;
      const player = (btn.closest<HTMLElement>('[data-player]')?.dataset.player === '2' ? 2 : 1) as PlayerNo;
      const bind: Binding = (key === 'skip' || key === 'rematch' || key === 'start' || key === 'pause' || key === 'cheat' ? { player: 0, key } : { player, key }) as Binding;
      const press = (e: PointerEvent): void => {
        e.preventDefault();
        btn.setPointerCapture?.(e.pointerId);
        btn.classList.add('pressed');
        this.press(bind);
      };
      const release = (): void => {
        btn.classList.remove('pressed');
        if (bind.player !== 0 && isHold(bind.key)) this.pads[bind.player].held.delete(bind.key);
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', release);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }

  tap(key: TapKey): void {
    if (key === 'skip' || key === 'rematch' || key === 'start' || key === 'pause' || key === 'cheat') this.taps.add(key);
    else this.pads[1].taps.add(key);
  }

  /** Consumes one game-wide tap if it was pressed since the last call. */
  consume(key: GlobalTap): boolean {
    const had = this.taps.has(key);
    this.taps.delete(key);
    return had;
  }

  clearTaps(): void {
    this.taps.clear();
    this.pads[1].taps.clear();
    this.pads[2].taps.clear();
  }

  /** Forget everything held, e.g. when pausing so no key stays stuck down. */
  releaseAll(): void {
    this.taps.clear();
    this.pads[1].clear();
    this.pads[2].clear();
  }

  /** One step of input for a player. `skip` is shared and only reported to player 1. */
  read(player: PlayerNo = 1): PlayerInput {
    return { ...this.pads[player].read(), skip: player === 1 ? this.consume('skip') : false };
  }
}
