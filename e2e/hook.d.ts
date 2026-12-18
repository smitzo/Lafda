/** The read-only test hook the app exposes as window.__lafda (see src/app/game.ts). */
interface Window {
  __lafda: {
    phase: string;
    result: { winner: string } | null;
    introLines: string[];
    setup: { stage: string; mode: string; roster: { A: string[]; B: string[] } };
    stats: { bhaisCalledA: number; topWeapon: number; projectiles: number; playerThrows: number; fighters: number; hero: { state: string; charge: number; dodgeCd: number } };
  };
}
