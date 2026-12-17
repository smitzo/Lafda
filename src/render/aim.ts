import { aimLanding, planArc } from '../game/aim';
import { GROUND_Y, PALETTE } from '../game/constants';
import { nearestEnemy } from '../game/fighters';
import { GRAVITY } from '../game/physics';
import type { Fighter, Match } from '../game/types';
import { currentWeapon } from '../game/weapons';

type Ctx = CanvasRenderingContext2D;

/** Dotted arc to where a charging throw will land, a landing mark, and a charge meter over the head. */
export function drawAimPreview(ctx: Ctx, m: Match, f: Fighter): void {
  if (f.charge === null) return;
  const id = currentWeapon(m.sides[f.side]).id;
  const target = nearestEnemy(m, f);
  const landX = aimLanding(f.x, f.facing, target ? target.x : null, f.charge);
  ctx.save();
  ctx.fillStyle = PALETTE.paper;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  if (id !== 'nuke') {
    const arc = planArc(f, id, landX);
    for (let i = 1; i <= 12; i++) {
      const t = (arc.flight * i) / 12;
      ctx.beginPath();
      ctx.arc(arc.x + arc.vx * t, arc.y + arc.vy * t + 0.5 * GRAVITY * t * t, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  // Landing mark.
  ctx.strokeStyle = PALETTE.red;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(landX, GROUND_Y + 4, 22, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Charge meter above the head.
  const x = f.x - 22;
  const y = GROUND_Y + f.depth - 140 * f.look.scale;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(x, y, 44, 8);
  ctx.fillStyle = f.charge >= 1 ? PALETTE.red : PALETTE.yellow;
  ctx.fillRect(x, y, 44 * f.charge, 8);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, 44, 8);
  ctx.restore();
}
