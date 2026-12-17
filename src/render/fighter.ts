import { FIGHTER, GROUND_Y, PALETTE } from '../game/constants';
import { damageMarks, damageStage } from '../game/damage';
import { flykickHeight, MELEE } from '../game/moves';
import type { Fighter } from '../game/types';
import { star } from './draw';
import { drawWeapon } from './props';

type Ctx = CanvasRenderingContext2D;

const INK = PALETTE.ink;

function limb(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, width: number): void {
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = width + 5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function circle(ctx: Ctx, x: number, y: number, r: number, fill: string): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** Speed lines trailing a dodge. */
function drawDodgeStreaks(ctx: Ctx, f: Fighter, baseY: number): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(26, 26, 26, 0.5)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const back = -f.dodgeDir;
  for (const [y, len] of [
    [-80, 34],
    [-55, 46],
    [-30, 30],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(f.x + back * 22, baseY + y * f.look.scale);
    ctx.lineTo(f.x + back * (22 + len), baseY + y * f.look.scale);
    ctx.stroke();
  }
  ctx.restore();
}

/** Chappal under a foot, or a bare foot when it has been lost. */
function foot(ctx: Ctx, x: number, chappal: boolean, skin: string, y = 0): void {
  ctx.beginPath();
  ctx.ellipse(x + 4, y - 2, chappal ? 9 : 7, chappal ? 3.5 : 4, 0, 0, Math.PI * 2);
  ctx.fillStyle = chappal ? '#3A3A3A' : skin;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** Ragged hole at the knee of the front leg showing skin. */
function tornKnee(ctx: Ctx, hipX: number, hipY: number, footX: number, skin: string, footY = 0): void {
  const kx = (hipX + footX) / 2;
  const ky = (hipY + footY) / 2;
  ctx.beginPath();
  ctx.moveTo(kx - 5, ky - 4);
  ctx.lineTo(kx - 1, ky - 6);
  ctx.lineTo(kx + 2, ky - 3);
  ctx.lineTo(kx + 6, ky - 5);
  ctx.lineTo(kx + 5, ky + 4);
  ctx.lineTo(kx + 1, ky + 6);
  ctx.lineTo(kx - 4, ky + 4);
  ctx.closePath();
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** Zigzag rip across the shirt with skin showing through. */
function rippedShirt(ctx: Ctx, half: number, shoulderY: number, hipY: number, at: number, skin: string): void {
  const y = shoulderY + (hipY - shoulderY) * at;
  ctx.beginPath();
  ctx.moveTo(-half + 3, y);
  ctx.lineTo(-half + 9, y - 6);
  ctx.lineTo(-half + 14, y + 2);
  ctx.lineTo(-half + 19, y - 5);
  ctx.lineTo(-half + 22, y + 4);
  ctx.lineTo(-half + 12, y + 9);
  ctx.closePath();
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** Bruise, black eye, band-aid and messy hair, by damage stage. */
function drawFaceDamage(ctx: Ctx, stage: number, headY: number, marks: ReturnType<typeof damageMarks>, ko: boolean): void {
  if (stage >= 1) {
    ctx.fillStyle = 'rgba(84, 13, 110, 0.45)';
    ctx.beginPath();
    ctx.ellipse(marks.bruiseX, headY + marks.bruiseY, 4.5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 2) {
    if (!ko) {
      ctx.strokeStyle = 'rgba(40, 10, 50, 0.85)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(10, headY - 1, 5.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Band-aid on the forehead.
    ctx.save();
    ctx.translate(-4, headY - 6);
    ctx.rotate(marks.tilt);
    ctx.fillStyle = '#F4D3A8';
    ctx.fillRect(-7, -2.5, 14, 5);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = INK;
    ctx.strokeRect(-7, -2.5, 14, 5);
    ctx.fillStyle = INK;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  if (stage >= 4) {
    // Hair sticking out every which way.
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    for (const [x1, y1, x2, y2] of [
      [-12, -12, -20, -22],
      [-4, -16, -6, -28],
      [6, -16, 12, -27],
      [12, -12, 21, -18],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(x1, headY + y1);
      ctx.lineTo(x2, headY + y2);
      ctx.stroke();
    }
  }
}

/** Short sleeve over the first part of an arm, in the shirt colour. */
function sleeve(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string): void {
  const k = 13 / Math.max(1, Math.hypot(x2 - x1, y2 - y1));
  limb(ctx, x1, y1, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, color, 11);
}

export interface FighterDrawOptions {
  highlight?: boolean;
  time: number;
  /** Rage-armed fist: what the fighter holds while brawling. */
  armed?: 'stone' | 'brick' | null;
}

/** Draws one cartoon fighter in world space. Facing right is the canonical pose; left is mirrored. */
export function drawFighter(ctx: Ctx, f: Fighter, opts: FighterDrawOptions): void {
  const s = f.look.scale;
  const baseY = GROUND_Y + f.depth;
  const ko = f.state === 'ko';
  const lying = ko && f.koY === 0 && f.koVy === 0;

  // Ground shadow.
  ctx.save();
  ctx.fillStyle = 'rgba(26, 26, 26, 0.22)';
  ctx.beginPath();
  ctx.ellipse(f.x, baseY + 2, lying ? 48 : 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const dodging = f.state === 'dodge';
  if (dodging) drawDodgeStreaks(ctx, f, baseY);

  const kicking = f.state === 'kick';
  const flying = f.state === 'flykick';
  ctx.save();
  ctx.translate(f.x, baseY + f.koY - (flying ? flykickHeight(f.stateT) * s : 0));
  if (flying) ctx.rotate(-0.3 * f.facing);
  else if (kicking) ctx.rotate(-0.12 * f.facing);
  if (dodging) {
    // Lean into the dash and turn see-through while untouchable.
    ctx.rotate(0.22 * f.dodgeDir);
    if (f.stateT < FIGHTER.dodgeInvuln) ctx.globalAlpha = 0.55;
  }
  if (ko) {
    // Lying flat: shift so the body is centred on the shadow.
    ctx.translate(lying ? -Math.sign(f.koAngle) * 49 * s : 0, lying ? -14 : -50 * s);
    ctx.rotate(f.koAngle);
    ctx.translate(0, lying ? 0 : 50 * s);
  }
  ctx.scale(f.facing * s, s);

  const hurt = f.state === 'hurt';
  if (hurt) ctx.rotate(-0.12);
  const fleeing = f.state === 'flee';
  const walking = f.state === 'walk' || (fleeing && f.stateT > 0.35);
  const swing = walking ? Math.sin(f.walkPhase) * 0.55 : 0;
  const bob = walking ? Math.abs(Math.sin(f.walkPhase)) * -3 : 0;
  const hipY = -42 + bob;
  const shoulderY = -80 + bob;
  const headY = -98 + bob;

  const stage = damageStage(f);
  const marks = damageMarks(f.id);

  // Legs, with chappals on the feet (one goes missing at stage 4).
  let backFootX = -4 + Math.sin(swing) * 30;
  let frontFootX = 6 - Math.sin(swing) * 30;
  let backFootY = 0;
  let frontFootY = 0;
  if (kicking) {
    // Front leg snaps out at waist height.
    const out = Math.min(1, f.stateT / MELEE.kick.hitFrom);
    frontFootX = 6 + out * 46;
    frontFootY = -out * 34;
    backFootX = -10;
  } else if (flying) {
    // Front leg straight out, back leg tucked.
    frontFootX = 50;
    frontFootY = hipY + 6;
    backFootX = -8;
    backFootY = hipY + 26;
  }
  limb(ctx, -4, hipY, backFootX, backFootY, f.look.pants, 9);
  limb(ctx, 6, hipY, frontFootX, frontFootY, f.look.pants, 9);
  foot(ctx, backFootX, true, f.look.skin, backFootY);
  foot(ctx, frontFootX, stage < 4, f.look.skin, frontFootY);
  if (stage >= 3) tornKnee(ctx, 6, hipY, frontFootX, f.look.skin, frontFootY);

  const bhai = f.look.build === 'bhai';
  const half = bhai ? 20 : 16;
  const armW = bhai ? 10 : 8;

  // Back arm.
  const punching = f.state === 'punch';
  const backHandX = -14 - swing * 14;
  limb(ctx, -6, shoulderY + 6, backHandX, shoulderY + 34, f.look.skin, armW);
  if (!bhai) sleeve(ctx, -6, shoulderY + 6, backHandX, shoulderY + 34, f.look.shirt);

  // Torso.
  ctx.fillStyle = f.look.shirt;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-half, shoulderY, half * 2, hipY - shoulderY + 4, 8);
  ctx.fill();
  ctx.stroke();
  if (bhai) {
    // Sleeveless vest over a white baniyan, plus a gold chain.
    ctx.beginPath();
    ctx.moveTo(-9, shoulderY);
    ctx.lineTo(0, shoulderY + 22);
    ctx.lineTo(9, shoulderY);
    ctx.closePath();
    ctx.fillStyle = PALETTE.paper;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, shoulderY + 2);
    ctx.quadraticCurveTo(0, shoulderY + 24, 8, shoulderY + 2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = PALETTE.yellow;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else {
    // Collar.
    ctx.beginPath();
    ctx.moveTo(-6, shoulderY);
    ctx.lineTo(0, shoulderY + 9);
    ctx.lineTo(6, shoulderY);
    ctx.stroke();
  }

  if (stage >= 3) rippedShirt(ctx, half, shoulderY, hipY, marks.tearY, f.look.skin);

  // Front arm: straight out when punching, wound up then flung forward when throwing.
  const throwing = f.state === 'throw';
  const extend = punching ? Math.min(f.stateT / FIGHTER.punchHitAt, 1) : 0;
  const released = throwing && f.stateT >= FIGHTER.throwReleaseAt;
  let handX = punching ? 18 + extend * 30 : 10 + swing * 14;
  let handY = punching ? shoulderY + 10 : shoulderY + 34;
  if (throwing) {
    handX = released ? 30 : -14;
    handY = released ? shoulderY - 4 : shoulderY - 28;
  } else if (fleeing) {
    // Panic: hands up.
    handX = 8;
    handY = shoulderY - 30;
  }
  limb(ctx, 6, shoulderY + 6, handX, handY, f.look.skin, armW);
  if (!bhai) sleeve(ctx, 6, shoulderY + 6, handX, handY, f.look.shirt);
  circle(ctx, handX, handY, punching ? 8 : 6, f.look.skin);
  if (opts.armed && !throwing && !fleeing && !ko) drawWeapon(ctx, opts.armed, handX + 4, handY - 6, punching ? 0.4 : -0.3, 0.75);

  // Head.
  circle(ctx, 0, headY, 15, f.look.skin);
  ctx.fillStyle = INK;
  if (f.look.hair === 0) {
    ctx.beginPath();
    ctx.arc(0, headY - 2, 15, Math.PI, Math.PI * 2);
    ctx.fill();
  } else if (f.look.hair === 1) {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      ctx.moveTo(-14 + i * 7, headY - 8);
      ctx.lineTo(-11 + i * 7, headY - 24);
      ctx.lineTo(-7 + i * 7, headY - 8);
    }
    ctx.fill();
  } else {
    ctx.fillRect(-15, headY - 19, 30, 9);
  }

  if (bhai) {
    // Red headband with tails flying behind.
    ctx.fillStyle = PALETTE.red;
    ctx.fillRect(-15, headY - 11, 30, 6);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(-15, headY - 11, 30, 6);
    ctx.beginPath();
    ctx.moveTo(-15, headY - 8);
    ctx.lineTo(-27, headY - 14 + Math.sin(opts.time * 12) * 3);
    ctx.lineTo(-25, headY - 4 + Math.sin(opts.time * 12 + 1) * 3);
    ctx.closePath();
    ctx.fillStyle = PALETTE.red;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
  }

  // Face.
  if (ko) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    for (const ex of [3, 10]) {
      ctx.beginPath();
      ctx.moveTo(ex - 3, headY - 4);
      ctx.lineTo(ex + 3, headY + 2);
      ctx.moveTo(ex + 3, headY - 4);
      ctx.lineTo(ex - 3, headY + 2);
      ctx.stroke();
    }
  } else if (bhai) {
    // Black shades.
    ctx.beginPath();
    ctx.roundRect(1, headY - 5, 14, 7, 3);
    ctx.fill();
  } else {
    ctx.fillRect(8, headY - 3, 4, 4);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(3, headY - 9);
    ctx.lineTo(13, headY - 5);
    ctx.stroke();
    if (f.look.glasses) {
      ctx.lineWidth = 2;
      ctx.strokeRect(5, headY - 6, 9, 7);
    }
  }
  if (f.look.mustache) ctx.fillRect(4, headY + 4, 10, 3);
  drawFaceDamage(ctx, stage, headY, marks, ko);
  if (punching || throwing || hurt || ko || fleeing) {
    ctx.beginPath();
    ctx.ellipse(9, headY + 9, 3.5, hurt || ko ? 4 : 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Dizzy stars over a fighter lying down.
  if (lying) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const a = opts.time * 4 + (i * Math.PI * 2) / 3;
      star(ctx, f.x + Math.sign(f.koAngle) * 49 * s + Math.cos(a) * 20, baseY - 40 + Math.sin(a) * 6, 6);
      ctx.fillStyle = PALETTE.yellow;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Marker over the player's fighter.
  if (opts.highlight && !ko) {
    const y = baseY - 128 * s + Math.sin(opts.time * 6) * 3;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(f.x - 9, y - 10);
    ctx.lineTo(f.x + 9, y - 10);
    ctx.lineTo(f.x, y);
    ctx.closePath();
    ctx.fillStyle = PALETTE.paper;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  }
}
