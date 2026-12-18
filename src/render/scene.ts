import { GROUND_Y, PALETTE } from '../game/constants';
import type { Match } from '../game/types';
import { STAGE_RENDERERS } from './stages/stage-renderer';
import { armedWith } from '../game/moves';
import { drawAimPreview } from './aim';
import { drawIncoming, drawNukeCutscene } from './cutscene';
import { drawHelpers } from './helpers';
import { drawEffects } from './effects';
import { drawFighter } from './fighter';
import { drawHud } from './hud';
import { drawIntroOverlay, introZoom } from './intro';
import { drawEventNpc, drawSiren } from './npc';
import { drawVehicle, drawWeapon } from './props';
import type { View } from './view';

export interface RenderOptions {
  reducedMotion: boolean;
}

/** Renders one frame. Pure read of the match state. */
export function renderMatch(ctx: CanvasRenderingContext2D, m: Match, view: View, opts: RenderOptions): void {
  // Extend sky and road into the letterbox so odd aspect ratios still feel like the street.
  // An edition still downloading draws plain sky and road until its art arrives.
  const stage = STAGE_RENDERERS.find(m.setup.stage);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const roadTop = view.offsetY + (stage?.horizonY ?? GROUND_Y - 40) * view.scale;
  ctx.fillStyle = stage?.sky ?? PALETTE.yellow;
  ctx.fillRect(0, 0, view.width, roadTop);
  ctx.fillStyle = stage?.floor ?? PALETTE.ink;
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
  stage?.draw(ctx, view.scale);
  drawIncoming(ctx, m.projectiles, m.time);
  const ordered = [...m.fighters].sort((p, q) => p.depth - q.depth);
  for (const f of ordered) {
    drawFighter(ctx, f, { time: m.time, highlight: m.phase === 'fight' && (f.id === m.controlledId || f.id === m.rivalId), armed: armedWith(m, f)?.item ?? null });
    // Riders sit "inside" their bike or auto, so the ride is drawn over them.
    if (f.arrival) drawVehicle(ctx, f.arrival.style, f.x, GROUND_Y + f.depth, f.facing, f.arrival.t);
  }
  drawHelpers(ctx, m.helpers);
  if (m.event) drawEventNpc(ctx, m.event);
  const me = m.fighters.find((f) => f.id === m.controlledId);
  if (me && m.phase === 'fight') drawAimPreview(ctx, m, me);
  for (const p of m.projectiles) drawWeapon(ctx, p.weapon, p.x, p.y, p.weapon === 'nuke' ? Math.atan2(p.vy, p.vx) : p.spin);
  drawEffects(ctx, m.effects);
  ctx.restore();

  if (m.event) drawSiren(ctx, m.event, opts.reducedMotion);

  if (m.flash > 0) {
    // A single white-out; softer when the player prefers reduced motion.
    ctx.save();
    ctx.globalAlpha = Math.min(1, m.flash) * (opts.reducedMotion ? 0.35 : 0.9);
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(-200, -200, 1400, 1000);
    ctx.restore();
  }

  if (m.phase === 'intro') drawIntroOverlay(ctx, m, opts.reducedMotion);
  if (m.phase === 'fight' || m.phase === 'event' || m.phase === 'over') drawHud(ctx, m);
  // The cut-in panel covers the HUD too.
  if (m.cutscene) drawNukeCutscene(ctx, m.cutscene, opts.reducedMotion);
}
