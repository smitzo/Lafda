import { EDITIONS } from '../game/catalog';
import { loadEdition } from '../editions/loaders';
import type { Router } from '../app/router';

/**
 * Edition links on the home screen. They are real links (they work without JS and can be shared), but
 * clicks navigate in place, and hovering or focusing one starts downloading that edition early.
 */
export class EditionNav {
  private readonly links: HTMLAnchorElement[];

  constructor(
    private readonly root: HTMLElement,
    router: Router,
  ) {
    root.replaceChildren(
      ...EDITIONS.all().map((e) => {
        const a = document.createElement('a');
        a.href = e.route;
        a.className = 'chip';
        a.dataset.edition = e.id;
        a.textContent = e.title.toUpperCase();
        return a;
      }),
    );
    this.links = [...root.querySelectorAll<HTMLAnchorElement>('a')];
    for (const a of this.links) {
      const id = a.dataset.edition as string;
      const prefetch = (): void => void loadEdition(id).catch(() => undefined);
      a.addEventListener('pointerenter', prefetch);
      a.addEventListener('focus', prefetch);
      a.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        router.go(EDITIONS.get(id).route);
      });
    }
  }

  show(active: string): void {
    for (const a of this.links) {
      const on = a.dataset.edition === active;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    this.root.dataset.edition = active;
  }
}
