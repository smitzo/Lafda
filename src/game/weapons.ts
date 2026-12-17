import type { SideState, WeaponId } from './types';

export interface WeaponDef {
  id: WeaponId;
  label: string;
  /** Anger needed before this weapon can be thrown. */
  unlockAt: number;
  damage: number;
  cooldown: number;
  /** 0 = direct hit only; otherwise explodes and damages everyone in range. */
  radius: number;
  /** Anger spent per throw, so big weapons cannot be spammed. */
  angerCost: number;
  knockback: number;
  shake: number;
  /** Seconds of flight per 500 px of distance, clamped; heavy things fly higher. */
  airtime: number;
  word: string;
}

/** Escalation ladder, lowest first. Add a weapon by appending here and drawing it in render/projectiles. */
export const WEAPONS: readonly WeaponDef[] = [
  { id: 'chappal', label: 'Chappal', unlockAt: 0, damage: 9, cooldown: 0.75, radius: 0, angerCost: 0, knockback: 200, shake: 4, airtime: 0.55, word: 'CHATAAK!' },
  { id: 'stone', label: 'Patthar', unlockAt: 20, damage: 12, cooldown: 0.95, radius: 0, angerCost: 0, knockback: 240, shake: 5, airtime: 0.7, word: 'THAKK!' },
  { id: 'brick', label: 'Eent', unlockAt: 40, damage: 17, cooldown: 1.25, radius: 0, angerCost: 0, knockback: 300, shake: 7, airtime: 0.8, word: 'DHADAAM!' },
  { id: 'bomb', label: 'Sutli Bomb', unlockAt: 65, damage: 26, cooldown: 2, radius: 90, angerCost: 20, knockback: 420, shake: 14, airtime: 0.95, word: 'DHAMAKA!' },
  { id: 'nuke', label: 'NUKE', unlockAt: 100, damage: 55, cooldown: 4, radius: 340, angerCost: 60, knockback: 720, shake: 32, airtime: 1.3, word: 'NUCLEAR LAFDA!' },
];

const BY_ID = new Map(WEAPONS.map((w) => [w.id, w]));

export function weapon(id: WeaponId): WeaponDef {
  const w = BY_ID.get(id);
  if (!w) throw new Error(`Unknown weapon ${id}`);
  return w;
}

export function weaponIndex(id: WeaponId): number {
  return WEAPONS.findIndex((w) => w.id === id);
}

export function unlockedWeapons(anger: number): WeaponDef[] {
  return WEAPONS.filter((w) => anger >= w.unlockAt);
}

export function isUnlocked(id: WeaponId, anger: number): boolean {
  return anger >= weapon(id).unlockAt;
}

export function bestWeapon(anger: number): WeaponDef {
  const list = unlockedWeapons(anger);
  return list[list.length - 1];
}

/** The weapon the player throws next: their pick if still unlocked, otherwise the best available. */
export function currentWeapon(side: SideState): WeaponDef {
  if (side.selected && isUnlocked(side.selected, side.anger)) return weapon(side.selected);
  return bestWeapon(side.anger);
}

/** Cycles downward through unlocked weapons, wrapping back to the best one. */
export function cycleWeapon(side: SideState): void {
  const list = unlockedWeapons(side.anger);
  const idx = list.findIndex((w) => w.id === currentWeapon(side).id);
  const next = idx <= 0 ? list[list.length - 1] : list[idx - 1];
  side.selected = next.id === list[list.length - 1].id ? null : next.id;
}
