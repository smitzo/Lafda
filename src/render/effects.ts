import { PALETTE } from '../game/constants';
import type { Effect } from '../game/types';
import { burst, comicText, star } from './draw';
import { drawVehicle } from './props';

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
    } else if (e.kind === 'boom') {
      const r = (e.size ?? 60) * (0.35 + 0.65 * Math.min(1, e.t / 0.18));
      burst(ctx, e.x, e.y, r, PALETTE.orange, 14);
      burst(ctx, e.x, e.y, r * 0.6, PALETTE.yellow, 10);
    } else if (e.kind === 'mushroom') {
      drawMushroom(ctx, e, 1 - life);
    } else if (e.kind === 'vehicle') {
      ctx.globalAlpha = 1;
      drawVehicle(ctx, e.style ?? 'bike', e.x, e.y, e.facing ?? 1, e.t);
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

/** Cartoon mushroom cloud: a stem that rises and a lumpy cap that grows. */
function drawMushroom(ctx: Ctx, e: Effect, progress: number): void {
  const grow = Math.min(1, progress * 3);
  const h = 250 * grow;
  const capR = 70 + 50 * grow;
  const topY = e.y - h;
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.moveTo(e.x - 26, e.y);
  ctx.quadraticCurveTo(e.x - 14, topY + capR * 0.6, e.x - 20, topY + capR * 0.3);
  ctx.lineTo(e.x + 20, topY + capR * 0.3);
  ctx.quadraticCurveTo(e.x + 14, topY + capR * 0.6, e.x + 26, e.y);
  ctx.closePath();
  ctx.fillStyle = PALETTE.orange;
  ctx.fill();
  ctx.stroke();
  const puffs = [
    [-0.7, 0.1, 0.55],
    [0.7, 0.1, 0.55],
    [-0.35, -0.25, 0.6],
    [0.35, -0.25, 0.6],
    [0, -0.05, 0.7],
  ] as const;
  for (const [dx, dy, r] of puffs) {
    ctx.beginPath();
    ctx.arc(e.x + dx * capR, topY + dy * capR, r * capR, 0, Math.PI * 2);
    ctx.fillStyle = dy < 0 ? PALETTE.yellow : PALETTE.orange;
    ctx.fill();
    ctx.stroke();
  }
}
