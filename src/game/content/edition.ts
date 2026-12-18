export interface EditionSpec {
  id: string;
  title: string;
  tagline: string;
  /** URL path, e.g. "/street". */
  route: string;
  stages: string[];
  /** Characters this edition adds to the roster. */
  characters: string[];
  /** Not playable yet: shown as "coming soon". */
  comingSoon?: boolean;
}

/**
 * A themed bundle (Street Lafda, Space Lafda, seasonal specials): its stages, characters and route.
 * Each edition lives in its own folder under src/editions and is loaded only when played.
 */
export class Edition {
  readonly id: string;
  readonly title: string;
  readonly tagline: string;
  readonly route: string;
  readonly stages: readonly string[];
  readonly characters: readonly string[];
  readonly comingSoon: boolean;

  constructor(spec: EditionSpec) {
    this.id = spec.id;
    this.title = spec.title;
    this.tagline = spec.tagline;
    this.route = spec.route;
    this.stages = spec.stages;
    this.characters = spec.characters;
    this.comingSoon = spec.comingSoon ?? false;
  }

  defaultStage(): string {
    return this.stages[0];
  }
}
