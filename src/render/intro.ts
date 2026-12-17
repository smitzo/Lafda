import { FIGHTER, GROUND_Y, PALETTE, WORLD_H, WORLD_W } from '../game/constants';
import { INTRO, isBumper } from '../game/intro';
import type { Fighter, Match } from '../game/types';
import { burst, comicText, speechBubble } from './draw';

type Ctx = CanvasRenderingContext2D;

const ITEM_COLORS: Record<string, string> = {
  'vada pav': PALETTE.orange,
  'cutting chai': '#C68642',
  phone: PALETTE.purple,
  samosa: '#E0AC69',
  'ice gola': PALETTE.blue,
};

function bumpers(m: Match): { a: Fighter; b: Fighter } {
  const a = m.fighters.find((f) => f.side === 'A' && isBumper(m, f)) ?? m.fighters[0];
  const b = m.fighters.find((f) => f.side === 'B' && isBumper(m, f)) ?? m.fighters[m.fighters.length - 1];
  return { a, b };
}

function headTop(f: Fighter): number {
  return GROUND_Y + f.depth - FIGHTER.bodyH * f.look.scale - 30;
}

/** Zoom factor for the slow-motion bump moment; the scene renderer applies it around the contact point. */
export function introZoom(m: Match, reducedMotion: boolean): { zoom: number; cx: number; cy: number } {
  const t = m.intro.t;
  const { a, b } = bumpers(m);
  const cx = (a.x + b.x) / 2;
  const cy = GROUND_Y - 80;
  if (reducedMotion || t < INTRO.walkEnd - 0.15 || t > INTRO.line1End) return { zoom: 1, cx, cy };
  const inT = Math.min((t - (INTRO.walkEnd - 0.15)) / 0.2, 1);
  const outT = Math.max(0, (t - (INTRO.line1End - 0.3)) / 0.3);
  return { zoom: 1 + 0.45 * inT * (1 - Math.min(outT, 1)), cx, cy };
}

/** Overlays for the intro: bump burst, dropped item, speech bubbles and the LAFDA slam. */
export function drawIntroOverlay(ctx: Ctx, m: Match, reducedMotion = false): void {
  const t = m.intro.t;
  const v = m.intro.variation;
  const { a, b } = bumpers(m);
  const victim = v.victim === 'A' ? a : b;
  const bumper = v.victim === 'A' ? b : a;
  const contactX = (a.x + b.x) / 2;

  if (t >= INTRO.walkEnd && t < INTRO.bumpEnd + 0.2) {
    const k = Math.min((t - INTRO.walkEnd) / 0.12, 1);
    burst(ctx, contactX, GROUND_Y - 84, 34 * k, PALETTE.paper);
    comicText(ctx, 'DHAKK!', contactX, GROUND_Y - 150, 40 * k, PALETTE.yellow, PALETTE.red);
  }

  // The victim's item falls and splats.
  if (t >= INTRO.walkEnd) {
    const ft = Math.min(t - INTRO.walkEnd, 0.6);
    const ix = victim.x + victim.facing * 22 + ft * victim.facing * -40;
    const iy = Math.min(GROUND_Y + victim.depth - 6, GROUND_Y - 60 + 0.5 * 1400 * ft * ft);
    ctx.save();
    ctx.fillStyle = ITEM_COLORS[v.item] ?? PALETTE.orange;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(ix, iy, 11, 7, ft * 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (t >= INTRO.bumpEnd && t < INTRO.line2End + 0.3) {
    speechBubble(ctx, v.line1, victim.x - victim.facing * 110, headTop(victim) - 90, victim.x, headTop(victim) + 8, 260);
  }
  if (t >= INTRO.line1End && t < INTRO.line2End + 0.3) {
    speechBubble(ctx, v.line2, bumper.x - bumper.facing * 110, headTop(bumper) - 90, bumper.x, headTop(bumper) + 8, 260);
  }

  if (t >= INTRO.line2End) {
    // The slam zooms in from huge; with reduced motion it simply appears.
    const k = reducedMotion ? 1 : Math.min((t - INTRO.line2End) / 0.14, 1);
    const scale = 2.4 - 1.4 * k;
    ctx.save();
    ctx.fillStyle = `rgba(26, 26, 26, ${0.25 * k})`;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    ctx.restore();
    burst(ctx, WORLD_W / 2, WORLD_H / 2 - 40, 190 * k, PALETTE.red, 16);
    comicText(ctx, 'LAFDA!', WORLD_W / 2, WORLD_H / 2 - 40, 120 * scale, PALETTE.yellow, PALETTE.purple);
  }
}
