import { GROUND_Y, PALETTE, WORLD_H, WORLD_W } from '../game/constants';
import type { MatchEvent } from '../game/types';
import { drawBelan, drawBelt } from './props';

type Ctx = CanvasRenderingContext2D;
const INK = PALETTE.ink;

function stroke(ctx: Ctx, fill: string, width = 3): void {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = width;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function limb(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, w: number): void {
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = w + 5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.stroke();
}

/** Mummy in a saree, chappal raised. Facing right is canonical. */
export function drawMummy(ctx: Ctx, walk: number, t: number): void {
  const skin = '#C68642';
  // Saree flares to the ground.
  ctx.beginPath();
  ctx.moveTo(-14, -82);
  ctx.lineTo(14, -82);
  ctx.lineTo(28 + Math.sin(walk) * 3, 0);
  ctx.lineTo(-28 - Math.sin(walk) * 3, 0);
  ctx.closePath();
  stroke(ctx, '#B5179E');
  // Pallu border.
  ctx.beginPath();
  ctx.moveTo(-14, -82);
  ctx.lineTo(10, -40);
  ctx.lineTo(18, -40);
  ctx.lineTo(-4, -82);
  ctx.closePath();
  stroke(ctx, PALETTE.yellow, 2);
  ctx.beginPath();
  ctx.rect(-28, -8, 56, 8);
  stroke(ctx, PALETTE.yellow, 2);
  // Raised arm swinging the chappal.
  const swing = Math.sin(t * 10) * 0.5;
  const hx = 18 + Math.cos(-1.9 + swing) * 34;
  const hy = -78 + Math.sin(-1.9 + swing) * 34;
  limb(ctx, 8, -76, hx, hy, skin, 8);
  drawBelan(ctx, hx + 2, hy - 6, -0.9 + swing, 1.1);
  // Head, bun, bindi, angry brows.
  ctx.beginPath();
  ctx.arc(0, -98, 15, 0, Math.PI * 2);
  stroke(ctx, skin);
  ctx.beginPath();
  ctx.arc(-14, -104, 8, 0, Math.PI * 2);
  stroke(ctx, INK);
  ctx.beginPath();
  ctx.arc(0, -104, 15, Math.PI, Math.PI * 2);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(7, -101, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.red;
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillRect(9, -96, 4, 4);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(4, -100);
  ctx.lineTo(14, -95);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(9, -88, 4, 3, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Papa: pot belly, glasses, moustache, belt in hand (snapped, never swung at anyone). */
export function drawPapa(ctx: Ctx, walk: number, t: number): void {
  const skin = '#C68642';
  const s = Math.sin(walk) * 0.5;
  limb(ctx, -4, -42, -4 + Math.sin(s) * 26, 0, '#6B4F3A', 10);
  limb(ctx, 6, -42, 6 - Math.sin(s) * 26, 0, '#6B4F3A', 10);
  // Shirt over a round belly.
  ctx.beginPath();
  ctx.moveTo(-16, -84);
  ctx.lineTo(16, -84);
  ctx.quadraticCurveTo(34, -60, 16, -40);
  ctx.lineTo(-16, -40);
  ctx.closePath();
  stroke(ctx, PALETTE.paper);
  ctx.beginPath();
  ctx.moveTo(4, -82);
  ctx.lineTo(8, -44);
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const by of [-74, -64, -54]) {
    ctx.beginPath();
    ctx.arc(7 + (by + 74) * 0.06, by, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
  }
  // Back arm on hip, front arm raised holding the belt.
  limb(ctx, -10, -78, -22, -58, skin, 8);
  limb(ctx, 8, -78, 26, -100, skin, 8);
  drawBelt(ctx, 26, -100, t);
  // Head: bald top, grey sides, glasses, big moustache.
  ctx.beginPath();
  ctx.arc(0, -100, 15, 0, Math.PI * 2);
  stroke(ctx, skin);
  ctx.fillStyle = '#9A9A9A';
  ctx.beginPath();
  ctx.ellipse(-12, -100, 5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(4, -105, 11, 8);
  ctx.fillStyle = INK;
  ctx.fillRect(8, -102, 3, 3);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(3, -109);
  ctx.lineTo(15, -106);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-1, -92);
  ctx.quadraticCurveTo(9, -85, 18, -93);
  ctx.quadraticCurveTo(9, -89, -1, -92);
  ctx.lineWidth = 5;
  ctx.stroke();
}

/** Police havaldar in khaki with a lathi. */
function drawPolice(ctx: Ctx, walk: number, t: number): void {
  const khaki = '#C3A25A';
  const skin = '#8D5524';
  const s = Math.sin(walk) * 0.5;
  limb(ctx, -4, -42, -4 + Math.sin(s) * 28, 0, khaki, 10);
  limb(ctx, 6, -42, 6 - Math.sin(s) * 28, 0, khaki, 10);
  ctx.beginPath();
  ctx.roundRect(-18, -84, 36, 46, 8);
  stroke(ctx, khaki);
  ctx.fillStyle = INK;
  ctx.fillRect(-18, -46, 36, 6);
  // Lathi raised overhead.
  const swing = Math.sin(t * 9) * 0.35;
  const hx = 22;
  const hy = -86;
  limb(ctx, 8, -78, hx, hy, skin, 8);
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-1.1 + swing);
  ctx.beginPath();
  ctx.roundRect(-4, -54, 8, 64, 4);
  stroke(ctx, '#8B5A2B');
  ctx.restore();
  // Head, cap, big mustache.
  ctx.beginPath();
  ctx.arc(0, -100, 15, 0, Math.PI * 2);
  stroke(ctx, skin);
  ctx.beginPath();
  ctx.moveTo(-17, -106);
  ctx.lineTo(-13, -122);
  ctx.lineTo(15, -122);
  ctx.lineTo(19, -106);
  ctx.closePath();
  stroke(ctx, khaki);
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(-15, -112, 32, 5);
  ctx.fillStyle = INK;
  ctx.fillRect(8, -100, 4, 4);
  ctx.beginPath();
  ctx.moveTo(0, -92);
  ctx.quadraticCurveTo(10, -86, 18, -94);
  ctx.quadraticCurveTo(10, -90, 0, -92);
  ctx.lineWidth = 4;
  ctx.stroke();
}

export function drawEventNpc(ctx: Ctx, e: MatchEvent): void {
  const settled = Math.abs(e.x - (e.dir === 1 ? 300 : 660)) < 4;
  const walk = settled ? 0 : e.t * 12;
  ctx.save();
  ctx.fillStyle = 'rgba(26, 26, 26, 0.22)';
  ctx.beginPath();
  ctx.ellipse(e.x, GROUND_Y + 2, 30, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(e.x, GROUND_Y);
  ctx.scale(e.dir * 1.1, 1.1);
  if (e.kind === 'mummy') drawMummy(ctx, walk, e.t);
  else if (e.kind === 'papa') drawPapa(ctx, walk, e.t);
  else drawPolice(ctx, walk, e.t);
  ctx.restore();
}

/** Red and blue siren glow at the screen edges. Steady, not flashing, when motion is reduced. */
export function drawSiren(ctx: Ctx, e: MatchEvent, reducedMotion: boolean): void {
  if (e.kind !== 'police') return;
  const phase = reducedMotion ? 0 : Math.floor(e.t * 5) % 2;
  const left = phase ? PALETTE.blue : PALETTE.red;
  const right = phase ? PALETTE.red : PALETTE.blue;
  ctx.save();
  for (const [x, color] of [
    [0, left],
    [WORLD_W, right],
  ] as const) {
    const g = ctx.createRadialGradient(x, 120, 10, x, 120, 380);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }
  ctx.restore();
}
