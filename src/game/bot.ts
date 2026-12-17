import { FIGHTER } from './constants';
import { nearestEnemy } from './fighters';
import type { Fighter, FighterInput, Match } from './types';

export interface BotTuning {
  punchChance: number;
  thinkMin: number;
  thinkMax: number;
}

export const BOT_TUNING: BotTuning = { punchChance: 0.55, thinkMin: 0.12, thinkMax: 0.32 };
export const ALLY_TUNING: BotTuning = { punchChance: 0.5, thinkMin: 0.14, thinkMax: 0.34 };

/** Decides what an AI fighter does. Decisions are held between short "think" ticks so bots feel human. */
export function botInput(m: Match, f: Fighter, dt: number, tuning: BotTuning = BOT_TUNING): FighterInput {
  f.ai.thinkT -= dt;
  if (f.ai.thinkT <= 0) {
    f.ai.thinkT = m.rng.range(tuning.thinkMin, tuning.thinkMax);
    const target = nearestEnemy(m, f);
    if (!target) {
      f.ai.move = 0;
      f.ai.punch = false;
    } else {
      const dx = target.x - f.x;
      const dist = Math.abs(dx);
      const dir = dx >= 0 ? 1 : -1;
      if (dist > f.ai.gap + 8) {
        f.ai.move = dir;
        f.ai.punch = dist < FIGHTER.punchRange + 10 && m.rng.chance(tuning.punchChance);
      } else if (dist < f.ai.gap - 22 && m.rng.chance(0.3)) {
        f.ai.move = dir === 1 ? -1 : 1;
        f.ai.punch = false;
      } else {
        f.ai.move = 0;
        f.ai.punch = m.rng.chance(tuning.punchChance);
      }
    }
  }
  return { move: f.ai.move, punch: f.ai.punch };
}
