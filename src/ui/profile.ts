import { CHEATS, HELPERS } from '../game/helpers';
import { applyMatch, guestOfTheDay, helperPool, levelFor, NEW_PROFILE, xpForLevel, type Profile } from '../game/progress';
import type { HelperId, Match } from '../game/types';

const KEY = 'lafda.profile';

export function loadProfile(): Profile {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...NEW_PROFILE };
    const p = JSON.parse(raw) as Partial<Profile>;
    return {
      xp: Number(p.xp) || 0,
      matches: Number(p.matches) || 0,
      wins: Number(p.wins) || 0,
      seen: Array.isArray(p.seen) ? p.seen.filter((id): id is HelperId => id in HELPERS) : [],
    };
  } catch {
    return { ...NEW_PROFILE };
  }
}

function saveProfile(p: Profile): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable: progress lasts this visit only */
  }
}

/** The first cheat code listed for a helper, shown when it unlocks. */
export function cheatFor(id: HelperId): string {
  return Object.keys(CHEATS).find((code) => CHEATS[code] === id) ?? id;
}

/** Sets up the player's surprise pool for a new match. `unlockAll` is a testing aid (?unlockall). */
export function preparePool(m: Match, unlockAll: boolean): void {
  const level = unlockAll ? 99 : levelFor(loadProfile().xp);
  m.helperPool = helperPool(level, guestOfTheDay(new Date()));
}

/** Records a finished match and renders the XP summary into the results panel. */
export function recordMatch(m: Match, box: HTMLElement): void {
  const r = applyMatch(loadProfile(), m);
  saveProfile(r.profile);
  const next = xpForLevel(r.after + 1);
  const base = xpForLevel(r.after);
  const pct = Math.round(((r.profile.xp - base) / (next - base)) * 100);
  box.replaceChildren();
  const head = document.createElement('p');
  head.className = 'xp-head';
  head.textContent = `+${r.gained} LAFDA XP`;
  const list = document.createElement('ul');
  list.className = 'xp-lines';
  for (const line of r.lines) {
    const li = document.createElement('li');
    li.textContent = `${line.label} +${line.xp}`;
    list.append(li);
  }
  const bar = document.createElement('div');
  bar.className = 'xp-bar';
  bar.setAttribute('role', 'img');
  bar.setAttribute('aria-label', `Level ${r.after}, ${pct}% to level ${r.after + 1}`);
  const fill = document.createElement('span');
  fill.style.width = `${pct}%`;
  bar.append(fill);
  const lvl = document.createElement('p');
  lvl.className = 'xp-level';
  lvl.textContent = r.after > r.before ? `LEVEL UP! LVL ${r.after}` : `LVL ${r.after} · ${r.profile.xp - base}/${next - base}`;
  box.append(head, list, lvl, bar);
  for (const id of r.unlocked) {
    const u = document.createElement('p');
    u.className = 'xp-unlock';
    u.textContent = `NAYA HELPER: ${HELPERS[id].name.toUpperCase()}. ${HELPERS[id].blurb}. Cheat code: ${cheatFor(id)}`;
    box.append(u);
  }
  box.hidden = false;
}

/** Home badge: level and today's guest helper. */
export function homeBadge(el: HTMLElement): void {
  const level = levelFor(loadProfile().xp);
  const guest = HELPERS[guestOfTheDay(new Date())];
  el.textContent = `LVL ${level} · Aaj ka mehmaan: ${guest.name}`;
}
