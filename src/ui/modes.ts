import { MODES } from '../game/catalog';

/** Mode chips on the home screen: one tap picks the mode, KHELO then starts it. */
export class ModeChips {
  private readonly buttons: HTMLButtonElement[];

  constructor(root: HTMLElement, onPick: (id: string) => void) {
    root.replaceChildren(
      ...MODES.all().map((mode) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip';
        b.dataset.mode = mode.id;
        b.title = mode.blurb;
        b.setAttribute('aria-pressed', 'false');
        const name = document.createElement('b');
        name.textContent = mode.label.toUpperCase();
        const blurb = document.createElement('small');
        blurb.textContent = mode.blurb;
        b.append(name, blurb);
        b.addEventListener('click', () => onPick(mode.id));
        return b;
      }),
    );
    this.buttons = [...root.querySelectorAll<HTMLButtonElement>('button')];
  }

  show(active: string): void {
    for (const b of this.buttons) b.setAttribute('aria-pressed', String(b.dataset.mode === active));
  }
}
