import { BODY_FONT, DISPLAY_FONT, PALETTE } from '../game/constants';
import type { NewsStory } from '../game/news';
import { brutalBox, burst } from './draw';
import { drawWeapon } from './props';

type Ctx = CanvasRenderingContext2D;

export const CARD_SIZE = 1080;

function wrap(ctx: Ctx, text: string, maxW: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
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

/** Shrinks the font until the text fits in `maxLines` and `maxHeight`. Returns the chosen size and lines. */
function fitText(ctx: Ctx, text: string, font: (size: number) => string, start: number, maxW: number, maxLines: number, lineGap: number, maxHeight = Infinity): { size: number; lines: string[] } {
  for (let size = start; size > 22; size -= 2) {
    ctx.font = font(size);
    const lines = wrap(ctx, text, maxW);
    if (lines.length <= maxLines && lines.length * size * lineGap <= maxHeight) return { size, lines };
  }
  ctx.font = font(22);
  return { size: 22, lines: wrap(ctx, text, maxW).slice(0, maxLines) };
}

/** Draws the square, shareable fake-newspaper card. */
export function drawNewsCard(ctx: Ctx, story: NewsStory): void {
  const S = CARD_SIZE;
  const pad = 64;
  ctx.save();
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, S, S);
  // Halftone corner.
  ctx.fillStyle = 'rgba(238, 66, 102, 0.22)';
  for (let y = 0; y < 300; y += 22) {
    for (let x = S - 300; x < S; x += 22) {
      const r = ((x - (S - 300)) / 300) * ((300 - y) / 300) * 9;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.lineWidth = 10;
  ctx.strokeStyle = PALETTE.ink;
  ctx.strokeRect(5, 5, S - 10, S - 10);

  // Masthead.
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `92px ${DISPLAY_FONT}`;
  ctx.fillText('THE LAFDA TIMES', pad, 140);
  ctx.fillRect(pad, 162, S - pad * 2, 8);
  ctx.font = `bold 28px ${BODY_FONT}`;
  ctx.fillText(`${story.city} edition · Gully desk · Price: 1 chai`, pad, 208);

  // Breaking banner.
  ctx.save();
  ctx.translate(pad, 238);
  ctx.rotate(-0.025);
  brutalBox(ctx, 0, 0, 420, 70, PALETTE.red, 8);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = `48px ${DISPLAY_FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText(story.kicker, 22, 38);
  ctx.restore();

  // Headline.
  // Headline sits beside the art panel and must end above the panel's bottom edge.
  const head = fitText(ctx, story.headline.toUpperCase(), (s) => `${s}px ${DISPLAY_FONT}`, 92, S - pad * 2 - 300, 5, 1.05, 330);
  ctx.fillStyle = PALETTE.ink;
  ctx.textBaseline = 'alphabetic';
  ctx.font = `${head.size}px ${DISPLAY_FONT}`;
  let y = 360 + head.size;
  for (const line of head.lines) {
    ctx.fillText(line, pad, y);
    y += head.size * 1.05;
  }

  // Art panel.
  const ax = S - pad - 270;
  const ay = 360;
  brutalBox(ctx, ax, ay, 270, 300, PALETTE.yellow, 10);
  burst(ctx, ax + 135, ay + 150, 110, PALETTE.orange, 14);
  drawWeapon(ctx, story.weaponId ?? 'chappal', ax + 135, ay + 150, -0.3, story.weaponId === 'nuke' ? 3.4 : 4.6);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `30px ${DISPLAY_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('EXCLUSIVE PHOTO', ax + 135, ay + 285);
  ctx.textAlign = 'left';

  // Sub-headline fills the space between the art panel and the fact chips.
  const factsTop = S - 190;
  const subTop = Math.max(y - head.size * 0.6, ay + 330);
  const sub = fitText(ctx, story.sub, (s) => `600 ${s}px ${BODY_FONT}`, 40, S - pad * 2, 4, 1.3, factsTop - 24 - subTop);
  ctx.font = `600 ${sub.size}px ${BODY_FONT}`;
  let sy = subTop + sub.size;
  for (const line of sub.lines) {
    ctx.fillText(line, pad, sy);
    sy += sub.size * 1.3;
  }

  // Fact chips.
  ctx.font = `34px ${DISPLAY_FONT}`;
  let fx = pad;
  const fy = factsTop;
  for (const fact of story.facts) {
    const w = ctx.measureText(fact).width + 40;
    brutalBox(ctx, fx, fy, w, 62, PALETTE.teal, 6);
    ctx.fillStyle = PALETTE.ink;
    ctx.textBaseline = 'middle';
    ctx.fillText(fact, fx + 20, fy + 33);
    fx += w + 24;
  }

  // Footer.
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, S - 90, S, 90);
  ctx.fillStyle = PALETTE.yellow;
  ctx.font = `44px ${DISPLAY_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('LAFDA! · Kandha takraya, ab lafda hoga', S / 2, S - 44);
  ctx.restore();
}

/** Renders the card to a PNG blob. */
export function renderNewsCard(story: NewsStory): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_SIZE;
  canvas.height = CARD_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(null);
  drawNewsCard(ctx, story);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
