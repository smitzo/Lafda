import { GROUND_Y, PALETTE } from '../game/constants';
import type { Match } from '../game/types';
import { drawBackground } from './background';
import { drawEffects } from './effects';
import { drawFighter } from './fighter';
import { drawHud } from './hud';
import { drawIntroOverlay, introZoom } from './intro';
import type { View } from './view';

const ROAD = '#9A8C98';

export interface RenderOptions {
  reducedMotion: boolean;
}

/** Renders one frame. Pure read of the match state. */
export function renderMatch(ctx: CanvasRenderingContext2D, m: Match, view: View, opts: RenderOptions): void {
  // Extend sky and road into the letterbox so odd aspect ratios still feel like the street.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const roadTop = view.offsetY + (GROUND_Y - 40) * view.scale;
  ctx.fillStyle = PALETTE.yellow;
  ctx.fillRect(0, 0, view.width, roadTop);
  ctx.fillStyle = ROAD;
  ctx.fillRect(0, roadTop, view.width, view.height - roadTop);

  const shake = opts.reducedMotion ? 0 : m.shake;
  const sx = shake ? (Math.sin(m.time * 91) * shake) / 2 : 0;
  const sy = shake ? (Math.cos(m.time * 77) * shake) / 2 : 0;
  ctx.setTransform(view.scale, 0, 0, view.scale, view.offsetX + sx * view.scale, view.offsetY + sy * view.scale);

  ctx.save();
  if (m.phase === 'intro') {
    const z = introZoom(m, opts.reducedMotion);
    ctx.translate(z.cx, z.cy);
    ctx.scale(z.zoom, z.zoom);
    ctx.translate(-z.cx, -z.cy);
  }
  drawBackground(ctx, view.scale);
  const ordered = [...m.fighters].sort((p, q) => p.depth - q.depth);
  for (const f of ordered) {
    drawFighter(ctx, f, { time: m.time, highlight: m.phase === 'fight' && f.id === m.controlledId });
  }
  drawEffects(ctx, m.effects);
  ctx.restore();

  if (m.phase === 'intro') drawIntroOverlay(ctx, m);
  if (m.phase === 'fight' || m.phase === 'over') drawHud(ctx, m);
}
