import { GROUND_Y, PALETTE, WORLD_H, WORLD_W } from '../../game/constants';
import { createRng } from '../../game/rng';
import { StageRenderer } from '../../render/stages/stage-renderer';

type Ctx = CanvasRenderingContext2D;

const SPACE = '#1B1035';
const DECK = '#5C6B80';

/** A space station deck: starfield, a ringed planet, Earth, and a riveted metal floor. */
export class OrbitRenderer extends StageRenderer {
  readonly id = 'orbit';
  readonly sky = SPACE;
  readonly floor = DECK;
  readonly horizonY = GROUND_Y - 40;

  protected paint(ctx: Ctx): void {
    const rng = createRng(11);
    ctx.fillStyle = SPACE;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    // Halftone nebula, in the same comic style as the gully sky.
    ctx.fillStyle = 'rgba(238, 66, 102, 0.22)';
    for (let y = 8; y < 320; y += 16) {
      for (let x = (y / 16) % 2 ? 8 : 0; x < WORLD_W; x += 16) {
        const r = 0.6 + Math.max(0, 1 - Math.hypot(x - 260, y - 120) / 320) * 4;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = rng.chance(0.2) ? PALETTE.yellow : PALETTE.paper;
      const s = rng.range(1.5, 3.5);
      ctx.fillRect(rng.range(0, WORLD_W), rng.range(0, GROUND_Y - 60), s, s);
    }
    // Ringed planet.
    ctx.lineWidth = 3;
    ctx.strokeStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(760, 140, 62, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.orange;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(760, 140, 110, 22, -0.3, 0, Math.PI * 2);
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = PALETTE.yellow;
    ctx.stroke();
    // Earth.
    ctx.beginPath();
    ctx.arc(170, 300, 90, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.blue;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(150, 240);
    ctx.lineTo(205, 250);
    ctx.lineTo(195, 290);
    ctx.lineTo(172, 330);
    ctx.lineTo(160, 290);
    ctx.lineTo(138, 270);
    ctx.closePath();
    ctx.fillStyle = PALETTE.green;
    ctx.fill();
    ctx.stroke();
    // Station window frame posts.
    for (const x of [330, 640]) {
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(x + 5, 0, 26, GROUND_Y - 40);
      ctx.fillStyle = '#8D99AE';
      ctx.fillRect(x, 0, 26, GROUND_Y - 40);
      ctx.strokeRect(x, -4, 26, GROUND_Y - 36);
    }
    // Deck.
    ctx.fillStyle = DECK;
    ctx.fillRect(0, GROUND_Y - 40, WORLD_W, WORLD_H - GROUND_Y + 40);
    ctx.fillStyle = '#7D8BA1';
    ctx.fillRect(0, GROUND_Y - 40, WORLD_W, 14);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y - 40);
    ctx.lineTo(WORLD_W, GROUND_Y - 40);
    ctx.stroke();
    ctx.lineWidth = 2;
    for (let x = 0; x < WORLD_W; x += 80) {
      ctx.strokeRect(x, GROUND_Y - 26, 80, WORLD_H - GROUND_Y + 26);
      ctx.fillStyle = PALETTE.ink;
      for (const [rx, ry] of [
        [8, 8],
        [72, 8],
      ])
        ctx.fillRect(x + rx - 2, GROUND_Y - 26 + ry - 2, 4, 4);
    }
    // Hazard stripe.
    for (let x = 0; x < WORLD_W; x += 40) {
      ctx.fillStyle = PALETTE.yellow;
      ctx.fillRect(x, GROUND_Y + 46, 20, 8);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(x + 20, GROUND_Y + 46, 20, 8);
    }
  }
}
