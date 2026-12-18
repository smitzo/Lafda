import { bhaisLeft, BHAI } from '../game/bhai';
import { DISPLAY_FONT, PALETTE, WORLD_W } from '../game/constants';
import { sideHealth } from '../game/fighters';
import { canCallHelper, HELPERS, SURPRISE } from '../game/helpers';
import type { Match, SideId } from '../game/types';
import { currentWeapon, WEAPONS } from '../game/weapons';
import { brutalBox, comicText } from './draw';
import { drawWeapon } from './props';

type Ctx = CanvasRenderingContext2D;

const LABEL: Record<SideId, string> = { A: 'TERI GANG', B: 'UNKI GANG' };
const DUO_LABEL: Record<SideId, string> = { A: 'P1', B: 'P2' };
const BAR_W = 340;

/** HUD label: ink text with a paper halo, readable on any stage (bright gully or dark space). */
function label(ctx: Ctx, text: string, x: number, y: number): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.paper;
  ctx.strokeText(text, x, y);
  ctx.restore();
  ctx.fillText(text, x, y);
}

function barX(side: SideId): number {
  return side === 'A' ? 24 : WORLD_W - 24 - BAR_W;
}

function healthBar(ctx: Ctx, m: Match, side: SideId): void {
  const x = barX(side);
  const y = 34;
  const { hp, max } = sideHealth(m, side);
  const pct = max > 0 ? hp / max : 0;
  brutalBox(ctx, x, y, BAR_W, 24, PALETTE.paper, 4);
  ctx.fillStyle = side === 'A' ? PALETTE.teal : PALETTE.red;
  const fillW = (BAR_W - 6) * pct;
  ctx.fillRect(side === 'A' ? x + 3 : x + BAR_W - 3 - fillW, y + 3, fillW, 18);
  ctx.font = `20px ${DISPLAY_FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textBaseline = 'bottom';
  ctx.textAlign = side === 'A' ? 'left' : 'right';
  label(ctx, (m.rivalId !== null ? DUO_LABEL : LABEL)[side], side === 'A' ? x : x + BAR_W, y - 3);
}

/** Anger meter with a notch and icon at every weapon unlock. */
function angerBar(ctx: Ctx, m: Match, side: SideId): void {
  const x = barX(side);
  const y = 68;
  const w = BAR_W;
  const anger = m.sides[side].anger;
  brutalBox(ctx, x, y, w, 14, PALETTE.paper, 3);
  const inner = w - 4;
  const fill = (inner * anger) / 100;
  ctx.fillStyle = anger >= 100 ? (Math.floor(m.time * 6) % 2 ? PALETTE.red : PALETTE.yellow) : PALETTE.purple;
  // Fills from the outside edge toward the middle, matching the health bar.
  ctx.fillRect(side === 'A' ? x + 2 : x + 2 + inner - fill, y + 2, fill, 10);
  for (const wpn of WEAPONS) {
    if (wpn.unlockAt === 0) continue;
    const pos = side === 'A' ? x + 2 + (inner * wpn.unlockAt) / 100 : x + 2 + inner - (inner * wpn.unlockAt) / 100;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(pos - 1, y, 2, 14);
    ctx.save();
    ctx.globalAlpha = anger >= wpn.unlockAt ? 1 : 0.35;
    drawWeapon(ctx, wpn.id, Math.min(Math.max(pos, x + 12), x + w - 12), y + 26, 0, 0.6);
    ctx.restore();
  }
}

function bhaiPips(ctx: Ctx, m: Match, side: SideId): void {
  const left = bhaisLeft(m, side);
  const startX = side === 'A' ? barX(side) : barX(side) + BAR_W - 3 * 20 - 46;
  const y = 104;
  ctx.font = `16px ${DISPLAY_FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  label(ctx, 'BHAI', startX, y + 7);
  for (let i = 0; i < BHAI.max; i++) {
    ctx.fillStyle = i < left ? (m.sides[side].bhaiCd > 0 ? PALETTE.paper : PALETTE.red) : 'rgba(26,26,26,0.2)';
    ctx.fillRect(startX + 42 + i * 20, y, 14, 14);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(startX + 42 + i * 20, y, 14, 14);
  }
}

/** Player's helper: what comes on E, and whether it is ready. */
function helperStatus(ctx: Ctx, m: Match): void {
  const s = m.sides.A;
  const name = m.playerHelper === 'surprise' ? 'SURPRISE' : HELPERS[m.playerHelper].name.toUpperCase();
  const ready = canCallHelper(m, 'A');
  let status = 'READY!';
  if (s.helperCd > 0) status = `${Math.ceil(s.helperCd)}s`;
  else if (s.anger < SURPRISE.cost) status = `${SURPRISE.cost} GUSSA`;
  const x = barX('A');
  ctx.font = `16px ${DISPLAY_FONT}`;
  ctx.textAlign = 'left';
  if (ready) {
    const text = `E: ${name} ${status}`;
    brutalBox(ctx, x - 6, 124, ctx.measureText(text).width + 12, 20, PALETTE.yellow, 2);
  }
  ctx.fillStyle = PALETTE.ink;
  if (ready) ctx.fillText(`E: ${name} ${status}`, x, 134);
  else label(ctx, `E: ${name} ${status}`, x, 134);
}

export function drawHud(ctx: Ctx, m: Match): void {
  for (const side of ['A', 'B'] as const) {
    healthBar(ctx, m, side);
    angerBar(ctx, m, side);
    bhaiPips(ctx, m, side);
  }
  // Player's next throw.
  const w = currentWeapon(m.sides.A);
  ctx.font = `16px ${DISPLAY_FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  label(ctx, `THROW: ${w.label.toUpperCase()}`, barX('A') + 120, 111);
  helperStatus(ctx, m);
  if (m.sides.A.anger >= 100 && m.phase === 'fight') {
    comicText(ctx, 'NUKE READY!', WORLD_W / 2, 100, 26 + Math.sin(m.time * 8) * 2, PALETTE.yellow, PALETTE.red);
  }

  // Fight clock in the middle.
  brutalBox(ctx, WORLD_W / 2 - 34, 26, 68, 40, PALETTE.yellow, 4);
  ctx.font = `28px ${DISPLAY_FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.floor(m.fightT)), WORLD_W / 2, 47);
}
