import { bhaisLeft } from '../game/bhai';
import { canCallHelper } from '../game/helpers';
import { buildNews } from '../game/news';
import { renderNewsCard } from '../render/newsCard';
import type { Match, Style } from '../game/types';
import { currentWeapon } from '../game/weapons';

export interface ScreenHandlers {
  onStart: () => void;
  onRematch: () => void;
  onSkip: () => void;
  onPause: () => void;
  /** The player answered "hand to hand or throw?". */
  onStyle: (style: Style) => void;
  /** A cheat code was typed and submitted. */
  onCheat: (typed: string) => void;
  onRestart: () => void;
}

const STYLE_KEY = 'lafda.style';

/** The fighting style picked last time, offered first next time. */
export function lastStyle(): Style {
  try {
    return localStorage.getItem(STYLE_KEY) === 'thrower' ? 'thrower' : 'brawler';
  } catch {
    return 'brawler';
  }
}

export function rememberStyle(style: Style): void {
  try {
    localStorage.setItem(STYLE_KEY, style);
  } catch {
    /* storage unavailable */
  }
}

export interface Screens {
  start: () => void;
  rematch: () => void;
  sync: (m: Match, canSkip: boolean, paused: boolean) => void;
  /** Opens the cheat box and focuses it (brings up the phone keyboard on touch). */
  openCheat: () => void;
}

const RESULT_TEXT = {
  win: { heading: 'TERI GANG JEETI!', sub: 'Unki gang ghar bhaag gayi.' },
  loss: { heading: 'PIT GAYE!', sub: 'Agli baar bhaiyon ko jaldi bulana.' },
  mummy: { heading: 'MUMMY AA GAYI!', sub: 'Belan dekh ke lafda khatam.' },
  papa: { heading: 'PAPA AA GAYE!', sub: 'Belt dekh ke sab seedhe ghar.' },
  police: { heading: 'POLICE AA GAYI!', sub: 'Sab bhaag gaye. Kal phir milte hain.' },
} as const;

export function resultText(m: Match): { heading: string; sub: string } {
  const r = m.result;
  if (!r) return { heading: '', sub: '' };
  if (r.type === 'ko' && m.rivalId !== null) return { heading: r.winner === 'A' ? 'P1 JEETA!' : 'P2 JEETA!', sub: r.winner === 'A' ? 'P2, rematch maang le.' : 'P1, rematch maang le.' };
  if (r.type === 'ko') return r.winner === 'A' ? RESULT_TEXT.win : RESULT_TEXT.loss;
  return RESULT_TEXT[r.type];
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
  const pauseBtn = el<HTMLButtonElement>('#pause-btn');
  const pauseScreen = el<HTMLElement>('#pause-screen');
  const resumeBtn = el<HTMLButtonElement>('#resume-btn');
  const restartBtn = el<HTMLButtonElement>('#restart-btn');
  let shownPaused = false;
  const styleScreen = el<HTMLElement>('#style-screen');
  const styleCards = [...styleScreen.querySelectorAll<HTMLButtonElement>('[data-style]')];
  for (const card of styleCards) card.addEventListener('click', () => handlers.onStyle(card.dataset.style as Style));
  const cheatBox = el<HTMLFormElement>('#cheat-box');
  const cheatInput = el<HTMLInputElement>('#cheat-input');
  const closeCheat = (): void => {
    cheatBox.hidden = true;
    cheatInput.value = '';
    cheatInput.blur();
  };
  cheatBox.addEventListener('submit', (e) => {
    e.preventDefault();
    const typed = cheatInput.value;
    closeCheat();
    if (typed.trim()) handlers.onCheat(typed);
  });
  function openCheat(): void {
    cheatBox.hidden = false;
    cheatInput.value = '';
    cheatInput.focus();
  }
  // Phones only raise the keyboard when focus comes straight from a tap.
  el<HTMLButtonElement>('#cheat-btn').addEventListener('click', openCheat);
  cheatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeCheat();
  });
  cheatInput.addEventListener('blur', () => {
    if (!cheatInput.value) cheatBox.hidden = true;
  });
  const startBtn = el<HTMLButtonElement>('#start-btn');
  const rematchBtn = el<HTMLButtonElement>('#rematch-btn');
  const heading = el<HTMLElement>('#result-heading');
  const sub = el<HTMLElement>('#result-sub');
  const touch = el<HTMLElement>('#touch-controls');
  const touchDuo = el<HTMLElement>('#touch-duo');
  const weaponBtn = el<HTMLButtonElement>('#weapon-btn');
  const bhaiBtn = el<HTMLButtonElement>('#bhai-btn');
  const helperBtn = el<HTMLButtonElement>('#helper-btn');
  const bhaiCount = bhaiBtn.querySelector<HTMLElement>('.count');
  const newsImg = el<HTMLImageElement>('#news-img');
  const downloadBtn = el<HTMLAnchorElement>('#download-btn');
  const shareBtn = el<HTMLButtonElement>('#share-btn');
  let cardUrl: string | null = null;
  let cardFile: File | null = null;

  function clearCard(): void {
    if (cardUrl) URL.revokeObjectURL(cardUrl);
    cardUrl = null;
    cardFile = null;
    newsImg.hidden = true;
    downloadBtn.hidden = true;
    shareBtn.hidden = true;
  }

  /** Renders the news card for a finished match and wires download/share. */
  async function showCard(m: Match): Promise<void> {
    clearCard();
    const story = buildNews(m);
    const blob = await renderNewsCard(story);
    if (!blob || m.phase !== 'over') return;
    cardUrl = URL.createObjectURL(blob);
    cardFile = new File([blob], 'lafda-news.png', { type: 'image/png' });
    newsImg.src = cardUrl;
    newsImg.alt = `${story.kicker}: ${story.headline}. ${story.sub}`;
    newsImg.hidden = false;
    downloadBtn.href = cardUrl;
    downloadBtn.hidden = false;
    shareBtn.hidden = !(navigator.canShare && navigator.canShare({ files: [cardFile] }));
  }

  shareBtn.addEventListener('click', () => {
    if (!cardFile) return;
    navigator.share({ files: [cardFile], title: 'Lafda!', text: newsImg.alt }).catch(() => {
      /* user cancelled the share sheet */
    });
  });

  let shownPhase = '';

  startBtn.addEventListener('click', () => handlers.onStart());
  rematchBtn.addEventListener('click', () => handlers.onRematch());
  skip.addEventListener('click', () => handlers.onSkip());
  pauseBtn.addEventListener('click', () => handlers.onPause());
  resumeBtn.addEventListener('click', () => handlers.onPause());
  restartBtn.addEventListener('click', () => handlers.onRestart());
  startBtn.focus();

  return {
    start: handlers.onStart,
    rematch: handlers.onRematch,
    openCheat,
    sync(m, canSkip, paused) {
      if (!cheatBox.hidden && (paused || m.phase !== 'fight')) closeCheat();
      const live = m.phase === 'intro' || m.phase === 'fight' || m.phase === 'event';
      skip.hidden = paused || !(m.phase === 'intro' && canSkip);
      pauseBtn.hidden = paused || !live;
      if (paused !== shownPaused) {
        shownPaused = paused;
        pauseScreen.hidden = !paused;
        if (paused) resumeBtn.focus();
      }
      const fighting = m.phase === 'fight' && !paused;
      touch.classList.toggle('active', fighting && m.rivalId === null);
      touchDuo.classList.toggle('active', fighting && m.rivalId !== null);
      if (m.phase === 'fight') {
        const label = currentWeapon(m.sides.A).label;
        if (weaponBtn.textContent !== label) weaponBtn.textContent = label;
        const left = bhaisLeft(m, 'A');
        if (bhaiCount) bhaiCount.textContent = `×${left}`;
        bhaiBtn.classList.toggle('used-up', left === 0);
        bhaiBtn.classList.toggle('cooling', left > 0 && m.sides.A.bhaiCd > 0);
        helperBtn.classList.toggle('cooling', !canCallHelper(m, 'A'));
      }
      if (m.phase === 'title') title.dataset.mode = m.setup.mode;
      if (m.phase === shownPhase) return;
      shownPhase = m.phase;
      if (m.phase !== 'over') clearCard();
      title.hidden = m.phase !== 'title';
      styleScreen.hidden = m.phase !== 'choose';
      if (m.phase === 'choose') {
        const last = lastStyle();
        for (const card of styleCards) card.classList.toggle('last', card.dataset.style === last);
        styleCards.find((c) => c.dataset.style === last)?.focus();
      }
      over.hidden = m.phase !== 'over';
      if (m.phase === 'over' && m.result) {
        const text = resultText(m);
        heading.textContent = text.heading;
        sub.textContent = text.sub;
        void showCard(m);
        rematchBtn.focus();
      }
    },
  };
}
