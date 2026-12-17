import { HELPERS } from './helpers';
import type { HelperId, Match } from './types';

/** Saved between visits. Plain data so it can live in localStorage. */
export interface Profile {
  xp: number;
  matches: number;
  wins: number;
  /** Helpers the player has seen in a match (for "new!" badges later). */
  seen: HelperId[];
}

export const NEW_PROFILE: Profile = { xp: 0, matches: 0, wins: 0, seen: [] };

/** Lafda XP for one finished match. Rewards playing, winning, knockouts and big moments. */
export const XP = { played: 20, win: 30, perKo: 8, perHelper: 5, nuke: 15, survivedEnding: 10 } as const;

export interface XpLine {
  label: string;
  xp: number;
}

export function matchXp(m: Match): XpLine[] {
  const lines: XpLine[] = [{ label: 'Lafda kiya', xp: XP.played }];
  if (m.result?.type === 'ko' && m.result.winner === 'A') lines.push({ label: 'Jeet gaye', xp: XP.win });
  else if (m.result && m.result.type !== 'ko') lines.push({ label: 'Zinda bach gaye', xp: XP.survivedEnding });
  const kos = m.fighters.filter((f) => f.side === 'B' && f.state === 'ko').length;
  if (kos > 0) lines.push({ label: `${kos} ko gira diya`, xp: kos * XP.perKo });
  if (m.stats.helpersA > 0) lines.push({ label: `${m.stats.helpersA} helper bulaye`, xp: m.stats.helpersA * XP.perHelper });
  if (m.stats.nukes > 0) lines.push({ label: 'Nuke chalaya', xp: XP.nuke });
  return lines;
}

/** XP needed to reach `level` (level 1 needs 0). Each level asks a little more than the last. */
export function xpForLevel(level: number): number {
  return 30 * (level - 1) * level;
}

export function levelFor(xp: number): number {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  return level;
}

/** Helpers whose unlock level the player has reached, in unlock order. */
export function unlockedHelpers(level: number): HelperId[] {
  return Object.values(HELPERS)
    .filter((h) => h.unlockLevel <= level)
    .sort((a, b) => a.unlockLevel - b.unlockLevel)
    .map((h) => h.id);
}

/** Helpers that unlock when going from `before` to `after`. */
export function newlyUnlocked(before: number, after: number): HelperId[] {
  return Object.values(HELPERS)
    .filter((h) => h.unlockLevel > before && h.unlockLevel <= after)
    .map((h) => h.id);
}

/** "Aaj ka mehmaan": one helper featured per calendar day, free to use even before it unlocks. */
export function guestOfTheDay(date: Date): HelperId {
  const ids = Object.keys(HELPERS).sort() as HelperId[];
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  // A small hash so consecutive days do not just walk the list in order.
  return ids[(day * 2654435761) % ids.length >>> 0];
}

/** The surprise pool for a player: everything unlocked, plus today's guest counted twice so it shows up more. */
export function helperPool(level: number, guest: HelperId): HelperId[] {
  const pool = unlockedHelpers(level);
  return [...pool, guest, guest];
}

/** Applies a finished match to the profile. Returns the new profile and what changed. */
export function applyMatch(p: Profile, m: Match): { profile: Profile; lines: XpLine[]; gained: number; before: number; after: number; unlocked: HelperId[] } {
  const lines = matchXp(m);
  const gained = lines.reduce((sum, l) => sum + l.xp, 0);
  const before = levelFor(p.xp);
  const seen = [...new Set([...p.seen, ...m.stats.helpers])];
  const won = m.result?.type === 'ko' && m.result.winner === 'A';
  const profile: Profile = { xp: p.xp + gained, matches: p.matches + 1, wins: p.wins + (won ? 1 : 0), seen };
  const after = levelFor(profile.xp);
  return { profile, lines, gained, before, after, unlocked: newlyUnlocked(before, after) };
}
