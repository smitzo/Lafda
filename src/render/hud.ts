import { DISPLAY_FONT, PALETTE, WORLD_W } from '../game/constants';
import { sideHealth } from '../game/fighters';
import type { Match, SideId } from '../game/types';
import { brutalBox } from './draw';

type Ctx = CanvasRenderingContext2D;

const LABEL: Record<SideId, string> = { A: 'TERI GANG', B: 'UNKI GANG' };

function healthBar(ctx: Ctx, m: Match, side: SideId, x: number, y: number, w: number): void {
  const { hp, max } = sideHealth(m, side);
  const pct = max > 0 ? hp / max : 0;
  brutalBox(ctx, x, y, w, 26, PALETTE.paper, 4);
  ctx.fillStyle = side === 'A' ? PALETTE.teal : PALETTE.red;
  const fillW = (w - 6) * pct;
  // Bars drain toward the centre of the screen like a fighting game.
  ctx.fillRect(side === 'A' ? x + 3 : x + w - 3 - fillW, y + 3, fillW, 20);
  ctx.font = `20px ${DISPLAY_FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textBaseline = 'bottom';
  ctx.textAlign = side === 'A' ? 'left' : 'right';
  ctx.fillText(LABEL[side], side === 'A' ? x : x + w, y - 3);
}

export function drawHud(ctx: Ctx, m: Match): void {
  const w = 340;
  healthBar(ctx, m, 'A', 24, 38, w);
  healthBar(ctx, m, 'B', WORLD_W - 24 - w, 38, w);
  // Fight clock in the middle.
  brutalBox(ctx, WORLD_W / 2 - 34, 28, 68, 40, PALETTE.yellow, 4);
  ctx.font = `28px ${DISPLAY_FONT}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.floor(m.fightT)), WORLD_W / 2, 49);
}
