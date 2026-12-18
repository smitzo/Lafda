/**
 * Registers the service worker (production builds only) and handles updates without ever
 * interrupting a fight: a new version waits until `betweenMatches()` is true, then offers a reload.
 */
export function registerServiceWorker(betweenMatches: () => boolean): void {
  if (!('serviceWorker' in navigator)) return;
  const toast = document.querySelector<HTMLElement>('#update-toast');
  const button = toast?.querySelector<HTMLButtonElement>('button');
  let waiting: ServiceWorker | null = null;

  const offer = (sw: ServiceWorker): void => {
    waiting = sw;
    const show = (): void => {
      if (!toast || waiting !== sw) return;
      if (betweenMatches()) toast.hidden = false;
      else setTimeout(show, 2000);
    };
    show();
  };

  button?.addEventListener('click', () => {
    waiting?.postMessage({ type: 'SKIP_WAITING' });
  });

  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Only reload for an update the player accepted, not for the very first install.
    if (reloading || !waiting) return;
    reloading = true;
    location.reload();
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const sw = reg.installing;
          sw?.addEventListener('statechange', () => {
            if (sw.state === 'installed' && navigator.serviceWorker.controller) offer(sw);
          });
        });
      })
      .catch(() => {
        /* no offline support (e.g. private mode); the game still runs */
      });
  });
}
