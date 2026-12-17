import { DISPLAY_FONT, GROUND_Y, PALETTE, WORLD_H, WORLD_W } from '../game/constants';
import { NUKE_CUTSCENE } from '../game/projectiles';
import type { Cutscene, Projectile } from '../game/types';
import { brutalBox, burst, comicText } from './draw';

type Ctx = CanvasRenderingContext2D;
const INK = PALETTE.ink;

/** Panel timeline in seconds. */
const BEAT = { slideIn: 0.25, reach: 0.9, press: 1.2, thumbs: 1.5, slideOut: NUKE_CUTSCENE - 0.35 } as const;
const PANEL = { x: 150, y: 70, w: 660, h: 370 } as const;

function fillStroke(ctx: Ctx, fill: string, width = 3): void {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = width;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/**
 * Tanashah Uncle: an original, unnamed parody dictator. Round body, grey buttoned
 * uniform, medals, a severe flat-top. Drawn seated, centred on (0, 0) = desk top.
 */
function drawUncle(ctx: Ctx, t: number): void {
  const skin = '#F1C27D';
  // Body.
  ctx.beginPath();
  ctx.ellipse(0, -40, 78, 70, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(78, 0);
  ctx.lineTo(-78, 0);
  ctx.closePath();
  fillStroke(ctx, '#4A4E57');
  // Buttons and collar.
  ctx.fillStyle = PALETTE.yellow;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(0, -86 + i * 22, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-22, -108);
  ctx.lineTo(0, -94);
  ctx.lineTo(22, -108);
  ctx.lineWidth = 3;
  ctx.stroke();
  // Medals.
  [PALETTE.red, PALETTE.yellow, PALETTE.teal, PALETTE.blue].forEach((c, i) => {
    ctx.beginPath();
    ctx.rect(-58 + i * 10, -82, 8, 12);
    fillStroke(ctx, c, 1.5);
  });
  // Head.
  const hy = -150;
  ctx.beginPath();
  ctx.ellipse(0, hy, 40, 44, 0, 0, Math.PI * 2);
  fillStroke(ctx, skin);
  // Flat-top: tall flat block on top, shaved sides.
  ctx.beginPath();
  ctx.moveTo(-34, hy - 18);
  ctx.lineTo(-30, hy - 52);
  ctx.lineTo(30, hy - 52);
  ctx.lineTo(34, hy - 18);
  ctx.quadraticCurveTo(0, hy - 30, -34, hy - 18);
  fillStroke(ctx, INK);
  ctx.fillStyle = 'rgba(26,26,26,0.25)';
  ctx.fillRect(-40, hy - 18, 8, 22);
  ctx.fillRect(32, hy - 18, 8, 22);
  // Face: blank stare, then a tiny satisfied smile.
  ctx.fillStyle = INK;
  ctx.fillRect(-16, hy - 4, 8, 4);
  ctx.fillRect(8, hy - 4, 8, 4);
  ctx.beginPath();
  if (t > BEAT.thumbs) ctx.arc(0, hy + 18, 9, 0.2, Math.PI - 0.2);
  else {
    ctx.moveTo(-8, hy + 22);
    ctx.lineTo(8, hy + 22);
  }
  ctx.lineWidth = 3;
  ctx.stroke();
  // Cheeks.
  ctx.fillStyle = 'rgba(238, 66, 102, 0.35)';
  ctx.beginPath();
  ctx.arc(-24, hy + 12, 7, 0, Math.PI * 2);
  ctx.arc(24, hy + 12, 7, 0, Math.PI * 2);
  ctx.fill();

  // Right arm: rests, reaches for the button, presses, then thumbs up.
  const reach = Math.min(1, Math.max(0, (t - BEAT.reach) / (BEAT.press - BEAT.reach)));
  const thumbs = t > BEAT.thumbs;
  const hx = thumbs ? 70 : 40 + reach * 120;
  const hyArm = thumbs ? -120 : -8 + reach * 4;
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(55, -70);
  ctx.lineTo(hx, hyArm);
  ctx.stroke();
  ctx.strokeStyle = '#4A4E57';
  ctx.lineWidth = 16;
  ctx.stroke();
  if (thumbs) {
    // Unmistakable thumbs-up: a sideways fist with curled fingers and the thumb on top.
    ctx.beginPath();
    ctx.roundRect(hx - 7, hyArm - 40, 14, 28, 7);
    fillStroke(ctx, skin, 3);
    ctx.beginPath();
    ctx.roundRect(hx - 16, hyArm - 16, 34, 30, 9);
    fillStroke(ctx, skin, 3);
    ctx.lineWidth = 2;
    for (const fy of [-6, 2, 9]) {
      ctx.beginPath();
      ctx.moveTo(hx + 4, hyArm + fy);
      ctx.lineTo(hx + 17, hyArm + fy);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.arc(hx, hyArm, 12, 0, Math.PI * 2);
    fillStroke(ctx, skin);
  }
}

function drawConsole(ctx: Ctx, t: number, reducedMotion: boolean): void {
  const pressed = t > BEAT.press - 0.05 && t < BEAT.press + 0.25;
  // Desk.
  ctx.beginPath();
  ctx.rect(-260, 0, 520, 90);
  fillStroke(ctx, '#6C757D');
  ctx.fillStyle = INK;
  for (let i = 0; i < 6; i++) ctx.fillRect(-230 + i * 34, 30, 22, 8);
  // Big red button on the right.
  const bx = 165;
  ctx.beginPath();
  ctx.rect(bx - 34, -10, 68, 14);
  fillStroke(ctx, '#ADB5BD');
  ctx.beginPath();
  ctx.ellipse(bx, pressed ? -10 : -18, 28, 12, 0, 0, Math.PI * 2);
  fillStroke(ctx, PALETTE.red);
  // Alarm light.
  const on = reducedMotion ? t > BEAT.press : Math.floor(t * 8) % 2 === 0 || t < BEAT.press;
  ctx.beginPath();
  ctx.arc(-200, -210, 16, Math.PI, Math.PI * 2);
  ctx.lineTo(-184, -206);
  ctx.lineTo(-216, -206);
  ctx.closePath();
  fillStroke(ctx, on && t > BEAT.press ? PALETTE.red : '#8D3B4A');
}

/** Comic cut-in panel shown while the fight is frozen for a nuke. */
export function drawNukeCutscene(ctx: Ctx, c: Cutscene, reducedMotion: boolean): void {
  const t = c.t;
  const slideIn = reducedMotion ? 1 : Math.min(1, t / BEAT.slideIn);
  const slideOut = reducedMotion ? 0 : Math.max(0, (t - BEAT.slideOut) / (NUKE_CUTSCENE - BEAT.slideOut));
  const offsetY = (1 - slideIn) * -WORLD_H + slideOut * -WORLD_H;

  ctx.save();
  ctx.fillStyle = `rgba(26, 26, 26, ${0.45 * Math.min(slideIn, 1 - slideOut)})`;
  ctx.fillRect(-200, -200, WORLD_W + 400, WORLD_H + 400);
  ctx.translate(0, offsetY);
  ctx.rotate(-0.012);

  const { x, y, w, h } = PANEL;
  brutalBox(ctx, x, y, w, h, '#2B2D42', 10);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  for (let yy = y + 10; yy < y + h; yy += 18) for (let xx = x + 10; xx < x + w; xx += 18) ctx.fillRect(xx, yy, 3, 3);
  ctx.translate(x + w / 2, y + h - 80);
  drawConsole(ctx, t, reducedMotion);
  ctx.translate(-30, 0);
  drawUncle(ctx, t);
  ctx.restore();

  // Caption and beats.
  const caption = 'MEANWHILE... TANASHAH UNCLE KA BUNKER';
  ctx.font = `22px ${DISPLAY_FONT}`;
  brutalBox(ctx, x + 14, y + 14, ctx.measureText(caption).width + 26, 40, PALETTE.yellow, 4);
  ctx.fillStyle = INK;
  ctx.font = `22px ${DISPLAY_FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(caption, x + 27, y + 35);
  if (t > BEAT.slideIn && t < BEAT.reach) comicText(ctx, '...', x + w / 2 + 70, y + 110, 44, PALETTE.paper, PALETTE.purple);
  if (t > BEAT.press - 0.05 && t < BEAT.thumbs) {
    burst(ctx, x + w / 2 + 165, y + h - 130, 46, PALETTE.yellow, 12);
    comicText(ctx, 'BEEP!', x + w / 2 + 165, y + h - 130, 30, PALETTE.red, INK);
  }
  if (t > BEAT.thumbs) comicText(ctx, 'APPROVED.', x + w - 120, y + 110, 40, PALETTE.yellow, PALETTE.red);
  ctx.restore();
}

/** While a nuke falls: darker sky, a target marker on the ground that tightens as it nears. */
export function drawIncoming(ctx: Ctx, projectiles: readonly Projectile[], time: number): void {
  for (const p of projectiles) {
    if (p.weapon !== 'nuke' || p.vx !== 0) continue;
    const progress = Math.min(1, Math.max(0, (p.y + 90) / (GROUND_Y + 90)));
    ctx.save();
    ctx.fillStyle = `rgba(26, 26, 26, ${0.25 + 0.15 * progress})`;
    ctx.fillRect(-200, -200, WORLD_W + 400, GROUND_Y - 40 + 200);
    const r = 70 - 40 * progress + Math.sin(time * 20) * 3;
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(p.x, GROUND_Y + 4, r, r * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x - r * 0.6, GROUND_Y + 4);
    ctx.lineTo(p.x + r * 0.6, GROUND_Y + 4);
    ctx.stroke();
    ctx.restore();
  }
}
