import { EDITIONS } from '../game/catalog';
import { store } from './store';

const LAST_EDITION_KEY = 'lafda.edition';

export interface Route {
  /** Edition to play. */
  edition: string;
  /** The path as it should appear in the address bar. */
  path: string;
}

/**
 * Client-side routes: "/" is home (your last edition), "/street", "/space"... come from each
 * edition's `route`. The host must serve index.html for unknown paths (SPA fallback).
 */
export class Router {
  private listeners: ((r: Route) => void)[] = [];

  constructor() {
    window.addEventListener('popstate', () => this.emit());
  }

  current(): Route {
    const path = location.pathname.replace(/\/+$/, '') || '/';
    const byRoute = EDITIONS.all().find((e) => e.route === path && !e.comingSoon);
    if (byRoute) return { edition: byRoute.id, path };
    const last = EDITIONS.find(store.get(LAST_EDITION_KEY));
    return { edition: last && !last.comingSoon ? last.id : 'street', path: '/' };
  }

  /** Navigates without a reload (keeps ?query options such as ?seed for testing). */
  go(path: string): void {
    if (path === location.pathname) return;
    history.pushState(null, '', path + location.search);
    this.emit();
  }

  onChange(fn: (r: Route) => void): void {
    this.listeners.push(fn);
  }

  /** Remembers the edition last played, so "/" opens it next time. */
  remember(edition: string): void {
    store.set(LAST_EDITION_KEY, edition);
  }

  private emit(): void {
    const r = this.current();
    for (const fn of this.listeners) fn(r);
  }
}
