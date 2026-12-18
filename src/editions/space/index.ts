import { registerStage } from '../../game/catalog';
import { Stage } from '../../game/content/stage';
import { STAGE_RENDERERS } from '../../render/stages/stage-renderer';
import { OrbitRenderer } from './orbit-renderer';

/** Space Lafda: same rules, an orbital deck. Loaded only when /space is played. */
registerStage(new Stage({ id: 'orbit', name: 'Orbit Deck', edition: 'space' }));
if (!STAGE_RENDERERS.has('orbit')) STAGE_RENDERERS.register(new OrbitRenderer());
