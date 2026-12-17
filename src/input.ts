import type { PlayerInput } from './game/types';

/** Logical buttons shared by keyboard and touch. Hold buttons are read each step; tap buttons fire once. */
export type HoldKey = 'left' | 'right' | 'punch' | 'throw';
export type TapKey = 'skip' | 'rematch' | 'start' | 'cycle' | 'bhai';

const KEY_MAP: Record<string, HoldKey | TapKey> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  KeyJ: 'punch',
  Space: 'punch',
  KeyK: 'throw',
  KeyL: 'cycle',
  KeyQ: 'cycle',
  KeyB: 'bhai',
  Enter: 'skip',
  Escape: 'skip',
  KeyR: 'rematch',
};

const HOLD_KEYS = new Set<string>(['left', 'right', 'punch', 'throw']);

export class Input {
  private held = new Set<HoldKey>();
  private taps = new Set<TapKey>();

  constructor(target: Window, touchRoot: HTMLElement | null) {
    target.addEventListener('keydown', (e) => {
      const key = KEY_MAP[e.code];
      if (!key) return;
      // Space also skips the intro, so the same key starts the fight and punches.
      if (e.code === 'Space') this.tap('skip');
      if (HOLD_KEYS.has(key)) this.held.add(key as HoldKey);
      else if (!e.repeat) this.tap(key as TapKey);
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
        if (HOLD_KEYS.has(key)) this.held.add(key as HoldKey);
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

  read(): PlayerInput {
    const move = (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0);
    return {
      move: move as -1 | 0 | 1,
      punch: this.held.has('punch'),
      throw: this.held.has('throw'),
      cycle: this.consume('cycle'),
      bhai: this.consume('bhai'),
      skip: this.consume('skip'),
    };
  }
}
