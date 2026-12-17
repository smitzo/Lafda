import { GROUND_Y, PALETTE, WORLD_H, WORLD_W } from '../game/constants';
import { createRng } from '../game/rng';

type Ctx = CanvasRenderingContext2D;

let cache: { canvas: HTMLCanvasElement; scale: number } | null = null;

/** Draws the gully backdrop, cached per render scale because it never changes. */
export function drawBackground(ctx: Ctx, scale: number): void {
  if (!cache || cache.scale !== scale) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(WORLD_W * scale);
    canvas.height = Math.ceil(WORLD_H * scale);
    const c = canvas.getContext('2d');
    if (c) {
      c.scale(scale, scale);
      paintGully(c);
    }
    cache = { canvas, scale };
  }
  ctx.drawImage(cache.canvas, 0, 0, WORLD_W, WORLD_H);
}

function paintGully(ctx: Ctx): void {
  const rng = createRng(7);
  // Sky with halftone dots.
  ctx.fillStyle = PALETTE.yellow;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.fillStyle = 'rgba(238, 66, 102, 0.18)';
  for (let y = 8; y < 300; y += 16) {
    for (let x = (y / 16) % 2 ? 8 : 0; x < WORLD_W; x += 16) {
      const r = 1 + (y / 300) * 3.2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Buildings.
  const colors = [PALETTE.teal, PALETTE.paper, PALETTE.orange, PALETTE.blue, '#F7B2BD', PALETTE.green];
  let x = -10;
  while (x < WORLD_W) {
    const w = rng.int(110, 170);
    const h = rng.int(170, 290);
    const top = GROUND_Y - 40 - h;
    const color = rng.pick(colors);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(x + 6, top + 6, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, top, w, h);
    ctx.lineWidth = 3;
    ctx.strokeStyle = PALETTE.ink;
    ctx.strokeRect(x, top, w, h);
    // Windows with the odd laundry line.
    for (let wy = top + 22; wy < GROUND_Y - 90; wy += 52) {
      for (let wx = x + 16; wx < x + w - 30; wx += 40) {
        ctx.fillStyle = rng.chance(0.25) ? PALETTE.yellow : PALETTE.purple;
        ctx.fillRect(wx, wy, 22, 28);
        ctx.strokeRect(wx, wy, 22, 28);
      }
    }
    if (rng.chance(0.5)) {
      ctx.beginPath();
      ctx.moveTo(x + 8, top + 60);
      ctx.quadraticCurveTo(x + w / 2, top + 76, x + w - 8, top + 60);
      ctx.lineWidth = 2;
      ctx.stroke();
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = rng.pick([PALETTE.red, PALETTE.blue, PALETTE.paper]);
        const cx = x + 24 + k * ((w - 48) / 2);
        ctx.fillRect(cx - 8, top + 66, 16, 20);
        ctx.strokeRect(cx - 8, top + 66, 16, 20);
      }
    }
    x += w + rng.int(0, 10);
  }

  // Overhead wires.
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 70 + i * 22);
    ctx.quadraticCurveTo(WORLD_W / 2, 110 + i * 26, WORLD_W, 60 + i * 20);
    ctx.stroke();
  }

  // Chai tapri sign.
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(724, GROUND_Y - 150, 150, 46);
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(718, GROUND_Y - 156, 150, 46);
  ctx.lineWidth = 3;
  ctx.strokeRect(718, GROUND_Y - 156, 150, 46);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = "26px Impact, 'Arial Black', sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CHAI ₹10', 793, GROUND_Y - 133);

  // Road.
  ctx.fillStyle = '#9A8C98';
  ctx.fillRect(0, GROUND_Y - 40, WORLD_W, WORLD_H - GROUND_Y + 40);
  ctx.fillStyle = '#B8ACB6';
  ctx.fillRect(0, GROUND_Y - 40, WORLD_W, 14);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 40);
  ctx.lineTo(WORLD_W, GROUND_Y - 40);
  ctx.stroke();
  ctx.fillStyle = PALETTE.paper;
  for (let lx = 20; lx < WORLD_W; lx += 120) ctx.fillRect(lx, GROUND_Y + 46, 60, 8);
}
