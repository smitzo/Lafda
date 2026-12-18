import { WORLD_H, WORLD_W } from '../../game/constants';
import { Registry } from '../../game/registry';

type Ctx = CanvasRenderingContext2D;

/**
 * Draws one stage's backdrop. Subclasses only implement `paint`; the base class caches the result per
 * render scale, because a backdrop never changes during a fight.
 */
export abstract class StageRenderer {
  abstract readonly id: string;
  /** Colours used to extend the scene into letterbox bars: above and below the horizon. */
  abstract readonly sky: string;
  abstract readonly floor: string;
  /** World y where the floor colour starts. */
  abstract readonly horizonY: number;

  private cache: { canvas: HTMLCanvasElement; scale: number } | null = null;

  protected abstract paint(ctx: Ctx): void;

  draw(ctx: Ctx, scale: number): void {
    if (!this.cache || this.cache.scale !== scale) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(WORLD_W * scale);
      canvas.height = Math.ceil(WORLD_H * scale);
      const c = canvas.getContext('2d');
      if (c) {
        c.scale(scale, scale);
        this.paint(c);
      }
      this.cache = { canvas, scale };
    }
    ctx.drawImage(this.cache.canvas, 0, 0, WORLD_W, WORLD_H);
  }
}

export const STAGE_RENDERERS = new Registry<StageRenderer>('stage renderer');
