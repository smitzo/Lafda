import { STAGE_RENDERERS } from '../../render/stages/stage-renderer';
import { GullyRenderer } from './gully-renderer';

/** Street Lafda: the gully. Its stage rules are core (game/catalog.ts); this adds the art. */
if (!STAGE_RENDERERS.has('gully')) STAGE_RENDERERS.register(new GullyRenderer());
