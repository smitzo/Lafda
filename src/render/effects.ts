import { PALETTE } from '../game/constants';
import type { Effect } from '../game/types';
import { comicText, star } from './draw';

type Ctx = CanvasRenderingContext2D;

export function drawEffects(ctx: Ctx, effects: readonly Effect[]): void {
  for (const e of effects) {
    const life = 1 - e.t / e.ttl;
    ctx.save();
    ctx.globalAlpha = Math.min(1, life * 2);
    if (e.kind === 'text') {
      const pop = e.t < 0.08 ? 0.6 + (e.t / 0.08) * 0.6 : 1.2 - Math.min(0.2, (e.t - 0.08) * 0.6);
      comicText(ctx, e.text ?? '', e.x, e.y, (e.size ?? 30) * pop, e.color ?? PALETTE.yellow, PALETTE.red);
    } else if (e.kind === 'star') {
      star(ctx, e.x, e.y, e.size ?? 8);
      ctx.fillStyle = e.color ?? PALETTE.yellow;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = PALETTE.ink;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(e.x, e.y, (e.size ?? 8) * (0.6 + (1 - life)), 0, Math.PI * 2);
      ctx.fillStyle = e.color ?? PALETTE.paper;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = PALETTE.ink;
      ctx.stroke();
    }
    ctx.restore();
  }
}
