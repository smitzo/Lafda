/**
 * One lazy loader per edition. Vite turns each import() into its own chunk, so an edition's art and
 * characters download only when that edition is played; the core bundle stays small however many
 * editions exist. Add an edition: a folder under src/editions, metadata in game/catalog.ts, a line here.
 */
export const EDITION_LOADERS: Record<string, () => Promise<unknown>> = {
  // Street is the default and ships in the core bundle (main.ts imports it).
  street: () => Promise.resolve(),
  space: () => import('./space'),
};

const loaded = new Map<string, Promise<unknown>>();

/** Loads an edition's bundle once; later calls reuse the same promise. */
export function loadEdition(id: string): Promise<unknown> {
  const loader = EDITION_LOADERS[id];
  if (!loader) return Promise.reject(new Error(`No loader for edition "${id}"`));
  let p = loaded.get(id);
  if (!p) {
    p = loader();
    loaded.set(id, p);
  }
  return p;
}
