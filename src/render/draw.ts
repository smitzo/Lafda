import { DISPLAY_FONT, PALETTE } from '../game/constants';

type Ctx = CanvasRenderingContext2D;

/** Comic display text: ink outline plus a hard offset shadow. */
export function comicText(ctx: Ctx, text: string, x: number, y: number, size: number, fill: string, shadow: string = PALETTE.ink, align: CanvasTextAlign = 'center'): void {
  ctx.save();
  ctx.font = `${size}px ${DISPLAY_FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const off = Math.max(2, size * 0.07);
  ctx.fillStyle = shadow;
  ctx.fillText(text, x + off, y + off);
  ctx.lineWidth = Math.max(3, size * 0.12);
  ctx.strokeStyle = PALETTE.ink;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Neo-brutalist panel: flat fill, thick ink border, hard shadow. */
export function brutalBox(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, shadow = 5): void {
  ctx.save();
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(x + shadow, y + shadow, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.ink;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

export function star(ctx: Ctx, x: number, y: number, r: number, points = 5, inner = 0.45): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (Math.PI * i) / points - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * inner;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

/** Spiky comic burst used behind impact words. */
export function burst(ctx: Ctx, x: number, y: number, r: number, fill: string, points = 12): void {
  ctx.save();
  star(ctx, x, y, r, points, 0.7);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();
  ctx.restore();
}

/** Speech bubble with a tail pointing down to (tailX, tailY). */
export function speechBubble(ctx: Ctx, text: string, cx: number, y: number, tailX: number, tailY: number, maxW = 300): void {
  ctx.save();
  ctx.font = `bold 20px system-ui, sans-serif`;
  const lines = wrap(ctx, text, maxW - 28);
  const lineH = 24;
  const w = Math.min(maxW, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 28);
  const h = lines.length * lineH + 18;
  const x = Math.max(12, Math.min(948 - w, cx - w / 2));
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(x + 5, y + 5, w, h);
  ctx.beginPath();
  ctx.moveTo(Math.max(x + 14, Math.min(x + w - 34, tailX - 10)), y + h - 1);
  ctx.lineTo(tailX, tailY);
  ctx.lineTo(Math.max(x + 34, Math.min(x + w - 14, tailX + 12)), y + h - 1);
  ctx.closePath();
  ctx.fillStyle = PALETTE.paper;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);
  // Hide the tail's joint line inside the bubble.
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(x + 2, y + h - 3, w - 4, 2);
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, x + w / 2, y + 10 + i * lineH));
  ctx.restore();
}

function wrap(ctx: Ctx, text: string, maxW: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}
