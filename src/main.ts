import './style.css';
import { LafdaApp, optionsFromUrl } from './app/game';
import { DEFAULT_SETUP } from './game/match';

const canvas = document.querySelector<HTMLCanvasElement>('#stage');
if (!canvas) throw new Error('Missing #stage canvas');

const app = new LafdaApp(canvas, optionsFromUrl(location.search), () => DEFAULT_SETUP);
app.run();
Object.defineProperty(window, '__lafda', { value: app.testHook() });
