import { NAMES_A, NAMES_B } from './constants';
import { Character } from './content/character';
import { Edition } from './content/edition';
import { GameMode } from './content/mode';
import { Stage } from './content/stage';
import { Registry } from './registry';

/** Every registry of game content. Editions and new content add to these at load time. */
export const CHARACTERS = new Registry<Character>('character');
export const STAGES = new Registry<Stage>('stage');
export const MODES = new Registry<GameMode>('mode');
export const EDITIONS = new Registry<Edition>('edition');

/** The ordinary gully fighter: free, random look and name. Fills every slot nobody picked. */
export const GULLY = CHARACTERS.register(
  new Character({ id: 'gully', name: 'Gully Boy', blurb: 'Mohalle ka aam ladka', tier: 'regular', names: { A: NAMES_A, B: NAMES_B } }),
);

/** Modes, in the order the home screen shows them. Akela is the default. */
MODES.register(new GameMode({ id: 'akela', label: 'Akela', blurb: '1 vs 1 against a bot', perSide: 1, controllers: { A: 'human', B: 'bot' }, extras: true, pvp: false }));
MODES.register(new GameMode({ id: 'gang', label: 'Gang', blurb: '2 vs 2, a bot on your side', perSide: 2, controllers: { A: 'human', B: 'bot' }, extras: true, pvp: false }));
MODES.register(new GameMode({ id: 'dost', label: 'Dost', blurb: '1 vs 1 with a friend, same device', perSide: 1, controllers: { A: 'human', B: 'human' }, extras: true, pvp: true }));

/**
 * Edition metadata is tiny and always known (for routes and the home screen). Each edition's stages,
 * art and characters live in src/editions/<id> and load lazily, except Street, the default.
 */
EDITIONS.register(
  new Edition({ id: 'street', title: 'Street Lafda', tagline: 'Kandha takraya. Ab toh lafda hoga.', route: '/street', stages: ['gully'], characters: ['gully'] }),
);
EDITIONS.register(
  new Edition({ id: 'space', title: 'Space Lafda', tagline: 'Zero gravity, full gussa.', route: '/space', stages: ['orbit'], characters: ['gully'] }),
);

/** Registers a stage once, so an edition bundle can be loaded more than once safely. */
export function registerStage(stage: Stage): void {
  if (!STAGES.has(stage.id)) STAGES.register(stage);
}

// Street is the default edition: its rules ship in the core bundle.
registerStage(new Stage({ id: 'gully', name: 'Gully', edition: 'street' }));
