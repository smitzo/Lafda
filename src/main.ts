import './style.css';
// Street is the default edition, so its art ships in the core bundle; other editions load lazily.
import './editions/street';
import { LafdaApp, optionsFromUrl } from './app/game';
import { Router } from './app/router';
import { registerServiceWorker } from './app/offline';

const canvas = document.querySelector<HTMLCanvasElement>('#stage');
if (!canvas) throw new Error('Missing #stage canvas');

const app = new LafdaApp(canvas, optionsFromUrl(location.search), new Router());
app.run();
Object.defineProperty(window, '__lafda', { value: app.testHook() });
if (import.meta.env.PROD) registerServiceWorker(() => app.betweenMatches());
