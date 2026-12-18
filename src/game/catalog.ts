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

MODES.register(
  new GameMode({ id: 'gang', label: 'Gang', blurb: '2 vs 2, bot dost tere saath', perSide: 2, controllers: { A: 'human', B: 'bot' }, extras: true, pvp: false }),
);

STAGES.register(new Stage({ id: 'gully', name: 'Gully', edition: 'street' }));

EDITIONS.register(
  new Edition({ id: 'street', title: 'Street Lafda', tagline: 'Kandha takraya. Ab toh lafda hoga.', route: '/street', stages: ['gully'], characters: ['gully'] }),
);
