/** Anything with a stable string id can live in a registry. */
export interface Identified {
  readonly id: string;
}

/**
 * Keeps one kind of content (characters, stages, modes, editions...) by id.
 * Content registers itself once; the rest of the game looks it up, so adding content never edits a switch.
 */
export class Registry<T extends Identified> {
  private readonly items = new Map<string, T>();

  constructor(readonly kind: string) {}

  register(item: T): T {
    if (this.items.has(item.id)) throw new Error(`${this.kind} "${item.id}" is already registered`);
    this.items.set(item.id, item);
    return item;
  }

  has(id: string): boolean {
    return this.items.has(id);
  }

  get(id: string): T {
    const item = this.items.get(id);
    if (!item) throw new Error(`Unknown ${this.kind} "${id}"`);
    return item;
  }

  /** Like get, but falls back instead of throwing (for ids read from storage or URLs). */
  find(id: string | null | undefined): T | undefined {
    return id ? this.items.get(id) : undefined;
  }

  all(): T[] {
    return [...this.items.values()];
  }

  ids(): string[] {
    return [...this.items.keys()];
  }
}
