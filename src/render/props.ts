import { PALETTE } from '../game/constants';
import type { ArrivalStyle, WeaponId } from '../game/types';
import { star } from './draw';

type Ctx = CanvasRenderingContext2D;
const INK = PALETTE.ink;

function outline(ctx: Ctx, fill: string, width = 3): void {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = width;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** Draws a weapon centred at (x, y). Used for projectiles and HUD icons. */
export function drawWeapon(ctx: Ctx, id: WeaponId, x: number, y: number, angle = 0, scale = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  switch (id) {
    case 'chappal':
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 7, 0, 0, Math.PI * 2);
      outline(ctx, PALETTE.blue);
      ctx.beginPath();
      ctx.moveTo(-2, -5);
      ctx.lineTo(6, 0);
      ctx.lineTo(-2, 5);
      ctx.lineWidth = 3;
      ctx.strokeStyle = PALETTE.paper;
      ctx.stroke();
      break;
    case 'stone':
      ctx.beginPath();
      ctx.moveTo(-10, -2);
      ctx.lineTo(-5, -9);
      ctx.lineTo(6, -8);
      ctx.lineTo(11, 0);
      ctx.lineTo(6, 8);
      ctx.lineTo(-7, 7);
      ctx.closePath();
      outline(ctx, '#9A9A9A');
      break;
    case 'brick':
      ctx.beginPath();
      ctx.rect(-14, -7, 28, 14);
      outline(ctx, '#C1440E');
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(14, 0);
      ctx.moveTo(-2, -7);
      ctx.lineTo(-2, 0);
      ctx.moveTo(6, 0);
      ctx.lineTo(6, 7);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      break;
    case 'bomb':
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      outline(ctx, '#A0522D');
      ctx.beginPath();
      ctx.moveTo(-10, -4);
      ctx.lineTo(10, 4);
      ctx.moveTo(-8, 7);
      ctx.lineTo(8, -7);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.quadraticCurveTo(6, -18, 2, -22);
      ctx.lineWidth = 2;
      ctx.stroke();
      star(ctx, 2, -23, 6, 6);
      outline(ctx, PALETTE.yellow, 1.5);
      break;
    case 'nuke':
      ctx.beginPath();
      ctx.moveTo(-22, -6);
      ctx.lineTo(-30, -14);
      ctx.lineTo(-30, 14);
      ctx.lineTo(-22, 6);
      ctx.closePath();
      outline(ctx, PALETTE.red);
      ctx.beginPath();
      ctx.roundRect(-24, -10, 46, 20, 10);
      outline(ctx, PALETTE.yellow);
      ctx.beginPath();
      ctx.arc(2, 0, 6, 0, Math.PI * 2);
      outline(ctx, INK, 1);
      ctx.fillStyle = PALETTE.yellow;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.arc(2, 0, 5, a, a + 0.6);
        ctx.closePath();
        ctx.fill();
      }
      break;
  }
  ctx.restore();
}

/** Belan (rolling pin), centred, lying along the x axis. */
export function drawBelan(ctx: Ctx, x: number, y: number, angle = 0, scale = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  for (const hx of [-26, 26]) {
    ctx.beginPath();
    ctx.roundRect(hx - 7, -4, 14, 8, 4);
    outline(ctx, '#8B5A2B', 2.5);
  }
  ctx.beginPath();
  ctx.roundRect(-19, -8, 38, 16, 7);
  outline(ctx, '#E0B070');
  ctx.restore();
}

/** Leather belt held at (x, y), waving out in +x with a buckle at the tip. */
export function drawBelt(ctx: Ctx, x: number, y: number, t: number, length = 76): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  const path = (): void => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let i = 1; i <= 12; i++) {
      const px = (i / 12) * length;
      ctx.lineTo(px, Math.sin(t * 14 - i * 0.7) * (i / 12) * 14 - i * 1.5);
    }
  };
  path();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.stroke();
  path();
  ctx.strokeStyle = '#7A4A22';
  ctx.lineWidth = 6;
  ctx.stroke();
  const ty = Math.sin(t * 14 - 12 * 0.7) * 14 - 18;
  ctx.beginPath();
  ctx.rect(length - 6, ty - 7, 13, 14);
  outline(ctx, PALETTE.yellow, 2.5);
  ctx.restore();
}

function wheel(ctx: Ctx, x: number, y: number, r: number, t: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  outline(ctx, INK);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
  outline(ctx, '#BBBBBB', 1.5);
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(t) * r * 0.45, y + Math.sin(t) * r * 0.45);
  ctx.lineTo(x - Math.cos(t) * r * 0.45, y - Math.sin(t) * r * 0.45);
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** Bike or auto rickshaw, ground contact at (x, groundY), drawn facing `facing`. */
export function drawVehicle(ctx: Ctx, style: ArrivalStyle, x: number, groundY: number, facing: 1 | -1, t: number): void {
  if (style === 'run') return;
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(facing, 1);
  const spin = t * 18;
  if (style === 'bike') {
    wheel(ctx, -26, -13, 13, spin);
    wheel(ctx, 28, -13, 13, spin);
    ctx.beginPath();
    ctx.moveTo(-26, -13);
    ctx.lineTo(-4, -34);
    ctx.lineTo(20, -34);
    ctx.lineTo(28, -13);
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-14, -46, 34, 16, 6);
    outline(ctx, PALETTE.red);
    ctx.beginPath();
    ctx.moveTo(22, -40);
    ctx.lineTo(30, -56);
    ctx.lineWidth = 4;
    ctx.stroke();
  } else {
    // Auto rickshaw: green body, yellow canopy, three wheels (two visible).
    ctx.beginPath();
    ctx.moveTo(-44, -14);
    ctx.lineTo(-44, -62);
    ctx.quadraticCurveTo(-40, -86, 4, -86);
    ctx.quadraticCurveTo(36, -86, 40, -60);
    ctx.lineTo(44, -14);
    ctx.closePath();
    outline(ctx, PALETTE.yellow);
    ctx.beginPath();
    ctx.rect(-44, -46, 88, 32);
    outline(ctx, PALETTE.green);
    ctx.beginPath();
    ctx.rect(-30, -74, 26, 24);
    outline(ctx, PALETTE.paper, 2);
    ctx.beginPath();
    ctx.arc(42, -34, 5, 0, Math.PI * 2);
    outline(ctx, PALETTE.paper, 2);
    wheel(ctx, -28, -12, 12, spin);
    wheel(ctx, 30, -12, 12, spin);
  }
  ctx.restore();
}
