import type { PlayerInput } from './game/types';

/** Logical buttons shared by keyboard and touch. Hold buttons are read each step; tap buttons fire once. */
export type HoldKey = 'left' | 'right' | 'punch' | 'throw';
export type TapKey = 'skip' | 'rematch' | 'start' | 'cycle' | 'bhai' | 'dodge' | 'pause' | 'cameo' | 'cheat';

const KEY_MAP: Record<string, HoldKey | TapKey> = {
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
  Slash: 'cheat',
  KeyT: 'cheat',
  ShiftLeft: 'dodge',
  ShiftRight: 'dodge',
  Enter: 'skip',
  Escape: 'pause',
  KeyP: 'pause',
  KeyR: 'rematch',
};

const HOLD_KEYS = new Set<string>(['left', 'right', 'punch', 'throw']);

/** Two presses of the same direction within this window dodge that way. */
const DOUBLE_TAP_MS = 260;

export class Input {
  private held = new Set<HoldKey>();
  /** Hold keys pressed since the last read, so a tap shorter than a frame still counts. */
  private pressedOnce = new Set<HoldKey>();
  private taps = new Set<TapKey>();
  private lastDirPress: { key: HoldKey; at: number } | null = null;

  constructor(target: Window, touchRoot: HTMLElement | null) {
    target.addEventListener('keydown', (e) => {
      // Typing in the cheat box must not move or punch.
      if (e.target instanceof HTMLInputElement) return;
      const key = KEY_MAP[e.code];
      if (!key) return;
      // Space also skips the intro, so the same key starts the fight and punches.
      if (e.code === 'Space') this.tap('skip');
      if (HOLD_KEYS.has(key)) {
        if (!e.repeat) this.pressHold(key as HoldKey);
      } else if (!e.repeat) this.tap(key as TapKey);
      if (e.target === document.body) e.preventDefault();
    });
    target.addEventListener('keyup', (e) => {
      const key = KEY_MAP[e.code];
      if (key && HOLD_KEYS.has(key)) this.held.delete(key as HoldKey);
    });
    target.addEventListener('blur', () => this.held.clear());
    if (touchRoot) this.bindTouch(touchRoot);
  }

  private bindTouch(root: HTMLElement): void {
    for (const btn of root.querySelectorAll<HTMLElement>('[data-key]')) {
      const key = btn.dataset.key as HoldKey | TapKey;
      const press = (e: PointerEvent): void => {
        e.preventDefault();
        btn.setPointerCapture?.(e.pointerId);
        btn.classList.add('pressed');
        if (HOLD_KEYS.has(key)) this.pressHold(key as HoldKey);
        else this.tap(key as TapKey);
      };
      const release = (): void => {
        btn.classList.remove('pressed');
        if (HOLD_KEYS.has(key)) this.held.delete(key as HoldKey);
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', release);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }

  private pressHold(key: HoldKey): void {
    this.held.add(key);
    this.pressedOnce.add(key);
    if (key === 'left' || key === 'right') {
      const now = performance.now();
      if (this.lastDirPress?.key === key && now - this.lastDirPress.at < DOUBLE_TAP_MS) {
        this.tap('dodge');
        this.lastDirPress = null;
      } else {
        this.lastDirPress = { key, at: now };
      }
    }
  }

  tap(key: TapKey): void {
    this.taps.add(key);
  }

  /** Consumes one tap if it was pressed since the last call. */
  consume(key: TapKey): boolean {
    const had = this.taps.has(key);
    this.taps.delete(key);
    return had;
  }

  clearTaps(): void {
    this.taps.clear();
  }

  /** Forget everything held, e.g. when pausing so no key stays stuck down. */
  releaseAll(): void {
    this.held.clear();
    this.pressedOnce.clear();
    this.taps.clear();
  }

  read(): PlayerInput {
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
      skip: this.consume('skip'),
    };
    this.pressedOnce.clear();
    return input;
  }
}
