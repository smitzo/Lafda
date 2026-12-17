import { bhaisLeft } from '../game/bhai';
import type { Match } from '../game/types';
import { currentWeapon } from '../game/weapons';

export interface ScreenHandlers {
  onStart: () => void;
  onRematch: () => void;
  onSkip: () => void;
}

export interface Screens {
  start: () => void;
  rematch: () => void;
  sync: (m: Match, canSkip: boolean) => void;
}

function el<T extends HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`Missing element ${selector}`);
  return node;
}

/** Wires the DOM overlays (title, skip, results) to the match. Canvas draws the scene; the DOM owns buttons and focus. */
export function bindScreens(handlers: ScreenHandlers): Screens {
  const title = el<HTMLElement>('#title-screen');
  const over = el<HTMLElement>('#over-screen');
  const skip = el<HTMLButtonElement>('#skip-btn');
  const startBtn = el<HTMLButtonElement>('#start-btn');
  const rematchBtn = el<HTMLButtonElement>('#rematch-btn');
  const heading = el<HTMLElement>('#result-heading');
  const sub = el<HTMLElement>('#result-sub');
  const touch = el<HTMLElement>('#touch-controls');
  const weaponBtn = el<HTMLButtonElement>('#weapon-btn');
  const bhaiBtn = el<HTMLButtonElement>('#bhai-btn');
  const bhaiCount = bhaiBtn.querySelector<HTMLElement>('.count');

  let shownPhase = '';

  startBtn.addEventListener('click', () => handlers.onStart());
  rematchBtn.addEventListener('click', () => handlers.onRematch());
  skip.addEventListener('click', () => handlers.onSkip());
  startBtn.focus();

  return {
    start: handlers.onStart,
    rematch: handlers.onRematch,
    sync(m, canSkip) {
      skip.hidden = !(m.phase === 'intro' && canSkip);
      touch.classList.toggle('active', m.phase === 'fight');
      if (m.phase === 'fight') {
        const label = currentWeapon(m.sides.A).label;
        if (weaponBtn.textContent !== label) weaponBtn.textContent = label;
        const left = bhaisLeft(m, 'A');
        if (bhaiCount) bhaiCount.textContent = `×${left}`;
        bhaiBtn.classList.toggle('used-up', left === 0);
        bhaiBtn.classList.toggle('cooling', left > 0 && m.sides.A.bhaiCd > 0);
      }
      if (m.phase === shownPhase) return;
      shownPhase = m.phase;
      title.hidden = m.phase !== 'title';
      over.hidden = m.phase !== 'over';
      if (m.phase === 'over' && m.result) {
        const won = m.result.winner === 'A';
        heading.textContent = won ? 'TERI GANG JEETI!' : 'PIT GAYE!';
        sub.textContent = won ? 'Unki gang ghar bhaag gayi.' : 'Agli baar bhaiyon ko jaldi bulana.';
        rematchBtn.focus();
      }
    },
  };
}
