import { GROUND_Y, PALETTE } from '../game/constants';
import type { Helper, HelperId } from '../game/types';
import { drawMummy, drawPapa } from './npc';

type Ctx = CanvasRenderingContext2D;
const INK = PALETTE.ink;

function fillStroke(ctx: Ctx, fill: string, width = 3): void {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = width;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** Dogesh Bhai: a street dog with swag (shades, gold chain, wagging tail). Drawn facing right, feet at y = 0. */
function drawDog(ctx: Ctx, t: number): void {
  const gallop = Math.sin(t * 22);
  const fur = '#C8894B';
  // Tail.
  ctx.beginPath();
  ctx.moveTo(-30, -38);
  ctx.quadraticCurveTo(-48, -60 + gallop * 6, -40, -70 + gallop * 8);
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = fur;
  ctx.stroke();
  // Legs: front and back pairs swing opposite.
  for (const [x, phase] of [
    [-22, 0],
    [-14, Math.PI],
    [16, Math.PI],
    [24, 0],
  ] as const) {
    const swing = Math.sin(t * 22 + phase) * 9;
    ctx.beginPath();
    ctx.moveTo(x, -30);
    ctx.lineTo(x + swing, -2);
    ctx.lineWidth = 9;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.strokeStyle = fur;
    ctx.stroke();
  }
  // Body.
  ctx.beginPath();
  ctx.ellipse(0, -38 + gallop * 2, 34, 15, 0, 0, Math.PI * 2);
  fillStroke(ctx, fur);
  // Head.
  const hy = -56 + gallop * 2;
  ctx.beginPath();
  ctx.ellipse(36, hy, 15, 13, 0, 0, Math.PI * 2);
  fillStroke(ctx, fur);
  ctx.beginPath();
  ctx.ellipse(50, hy + 5, 9, 6, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#E0A96D');
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(57, hy + 3, 3, 0, Math.PI * 2);
  ctx.fill();
  // Ear.
  ctx.beginPath();
  ctx.moveTo(28, hy - 8);
  ctx.lineTo(24, hy - 24);
  ctx.lineTo(36, hy - 11);
  ctx.closePath();
  fillStroke(ctx, '#8B5A2B', 2.5);
  // Shades.
  ctx.fillStyle = INK;
  ctx.fillRect(32, hy - 6, 18, 7);
  ctx.fillRect(26, hy - 5, 8, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(35, hy - 5, 4, 2);
  // Gold chain.
  ctx.beginPath();
  ctx.arc(30, hy + 10, 11, 0.2, Math.PI - 0.4);
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.yellow;
  ctx.stroke();
}

/** Saanp: a wiggly green snake with a forked tongue. */
function drawSnake(ctx: Ctx, t: number): void {
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 12; i++) {
    const x = -36 + i * 6;
    const y = Math.sin(t * 14 + i * 0.9) * 6;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.lineWidth = 11;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#3FA34D';
  ctx.stroke();
  const hy = Math.sin(t * 14 + 12 * 0.9) * 6;
  ctx.beginPath();
  ctx.ellipse(40, hy, 9, 7, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#3FA34D', 2.5);
  ctx.fillStyle = PALETTE.yellow;
  ctx.beginPath();
  ctx.arc(43, hy - 3, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.red;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, hy + 1);
  ctx.lineTo(56, hy + 1);
  ctx.lineTo(59, hy - 2);
  ctx.moveTo(56, hy + 1);
  ctx.lineTo(59, hy + 4);
  ctx.stroke();
}

type Draw = (ctx: Ctx, h: Helper) => void;

/** One drawing per helper id. A new character needs an entry here and in game/helpers.ts. */
const DRAW: Record<HelperId, Draw> = {
  dogesh: (ctx, h) => drawDog(ctx, h.t),
  saanp: (ctx, h) => drawSnake(ctx, h.t),
  mummy: (ctx, h) => drawMummy(ctx, h.phase === 'act' ? 0 : h.t * 12, h.phase === 'act' ? h.timer * 3 : 0),
  papa: (ctx, h) => drawPapa(ctx, h.phase === 'act' ? 0 : h.t * 12, h.phase === 'act' ? 1.5 + h.timer * 2 : 0),
  parents: (ctx, h) => drawMummy(ctx, h.t * 12, 0),
  // Never walks on: he appears in the bunker cutscene instead.
  tanashah: () => undefined,
};

export function drawHelpers(ctx: Ctx, helpers: readonly Helper[]): void {
  for (const h of helpers) {
    const baseY = GROUND_Y + h.depth;
    ctx.save();
    ctx.fillStyle = 'rgba(26, 26, 26, 0.22)';
    ctx.beginPath();
    ctx.ellipse(h.x, baseY + 2, h.id === 'saanp' ? 20 : 32, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Facing: the way it is moving (leaving helpers turn round).
    const facing = h.phase === 'leave' ? -h.dir : h.dir;
    ctx.translate(h.x, baseY - (h.lift ?? 0));
    ctx.scale(facing * (h.id === 'saanp' ? 1 : 1.1), h.id === 'saanp' ? 1 : 1.1);
    DRAW[h.id](ctx, h);
    ctx.restore();
  }
}
