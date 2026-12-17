# Architecture

Lafda is a single-page Canvas 2D game with no engine and no image assets. Every
character, weapon and vehicle is drawn in code.

## Layers

```text
src/game/    rules: pure TypeScript, no DOM. Seeded, fixed-step, unit-tested.
src/render/  drawing: reads a Match and paints one frame. Never mutates state.
src/ui/      DOM overlays (title, skip, results, touch buttons) and focus.
src/input.ts keyboard + touch -> PlayerInput (held buttons and one-shot taps).
src/main.ts  wiring: requestAnimationFrame loop, fixed-step accumulator.
```

Dependencies point one way: `main -> ui/render/input -> game`. `game` imports
nothing from the other layers, which is what makes it testable in Node.

## Game modules

| Module | Owns |
|---|---|
| `match.ts` | State machine `title -> intro -> fight -> event -> over`, one `stepMatch` per tick |
| `intro.ts` | The signature walk/bump/lines/slam timeline, a pure function of time and variation |
| `fight.ts` | Per-fighter update: movement, punch, throw, hurt, KO, control hand-off |
| `combat.ts` | Hits, knockouts and explosions (damage falloff, side filtering) |
| `weapons.ts` | The escalation ladder as data: unlock anger, damage, radius, cost |
| `projectiles.ts` | Auto-aimed arcs, direct hits, ground impacts, nuke flash |
| `anger.ts` | Anger meter rules (passive, damage taken, damage dealt) |
| `bhai.ts` | Call Bhai limit, cooldown and arrival (run, bike, auto) |
| `spacing.ts` | Crowd separation and the back-row rule that keeps fights readable |
| `bot.ts` | Fighter AI (think ticks, melee, throws) and side AI (when to call bhais) |
| `events.ts` | Random Mummy/police endings with a minimum fight duration |
| `news.ts` | End-screen headline built from what actually happened |

Adding a weapon is a data change in `weapons.ts` plus a drawing case in
`render/props.ts`. Adding an ending is a new `EventKind` with its NPC in
`render/npc.ts`.

## Invariants

- Simulation runs at a fixed 60 Hz step with a seeded RNG (`rng.ts`). The same
  seed and inputs produce the same match, so tests and `?seed=` are reproducible.
- Only *active* fighters (standing and not still arriving) can hit or be hit.
  Arriving bhais still count as alive for knockout checks.
- Explosions damage only the side that did not set them off.
- Random endings never start before `EVENTS.minFightT`; police always end a
  fight by `EVENTS.policeAt`, so no match runs forever.
- At most `BHAI.max` (3) bhais per side per match.
- Reduced motion disables shake, intro zoom and the slam scale, softens the nuke
  flash and keeps the police siren steady instead of flashing.

## Pacing

Measured over 40 seeded bot-vs-bot matches (v1 tuning): median fight ~44 s,
first sutli bomb ~16 s, first nuke ~25 s (in ~80% of matches). Endings: ~55%
knockout, ~40% Mummy, the rest police. Tuning constants live next to the rules
they affect: `FIGHTER` in `constants.ts`, `ANGER`, `BHAI`, `EVENTS`,
`SPACING` and the bot tunings.
