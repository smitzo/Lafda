# Architecture

Lafda is a single-page Canvas 2D game with no engine and no image assets. Every
character, weapon and vehicle is drawn in code.

## Layers

```text
src/app/     LafdaApp: owns the current match, fixed-step loop, input, screens, drawing.
src/game/    rules: pure TypeScript, no DOM. Seeded, fixed-step, unit-tested.
src/render/  drawing: reads a Match and paints one frame. Never mutates state.
src/ui/      DOM overlays (title, skip, results, touch buttons) and focus.
src/input.ts keyboard + touch -> PlayerInput (held buttons and one-shot taps).
src/main.ts  wiring: requestAnimationFrame loop, fixed-step accumulator.
```

Dependencies point one way: `main -> app -> ui/render/input -> game`. `game` imports
nothing from the other layers, which is what makes it testable in Node.

## Content model: classes plus registries

Content is object-oriented and registered by id, so adding something is one new
class or instance plus one `register` call; nothing switches on ids.

| Class | Registry | Owns |
|---|---|---|
| `Character` (`game/content/character.ts`) | `CHARACTERS` | Name, tier (regular/hero), price, stats (hp/speed/power scale), fixed look parts |
| `Stage` (`game/content/stage.ts`) | `STAGES` | Arena rules for a place to fight |
| `StageRenderer` (`render/stages/`) | `STAGE_RENDERERS` | How a stage looks; the base class caches the backdrop per scale |
| `GameMode` (`game/content/mode.ts`) | `MODES` | Fighters per side, who controls each side (human/bot), extras, PvP |
| `Edition` (`game/content/edition.ts`) | `EDITIONS` | A themed bundle (Street, Space, seasonal): route, stages, characters |

`Registry<T>` (`game/registry.ts`) is the shared container. Built-in content is
registered in `game/catalog.ts`. A match is created from a `MatchSetup`
(mode, stage, roster of character ids per side); slots without a pick are
ordinary gully fighters.

The simulation state (`Match`, `Fighter`, ...) deliberately stays plain,
serialisable data stepped by systems at a fixed 60 Hz with a seeded RNG.
Behaviour and content live in classes; state stays data so that replays,
tests and future online play (sending or rolling back state) stay simple.

## Editions, routes and loading

- Routes: `/` opens the edition played last; each edition has its own path
  (`/street`, `/space`). `app/router.ts` uses the History API, so links switch
  editions without a reload. Hosts must serve `index.html` for unknown paths
  (`public/_redirects`).
- Each edition lives in `src/editions/<id>/` (stages, art, later characters)
  and is a separate lazy chunk (`editions/loaders.ts`). Street is the default
  and ships in the core bundle. Edition links prefetch on hover or focus.
- `tools/service-worker-plugin.ts` writes `dist/sw.js` at build time with the
  real hashed file names. The app shell is precached, navigations are served
  from the cache first (instant start, offline play), and `/assets/*` is
  cache-first because hashed names never change content. A new version waits
  and is offered only on the home or results screen, never mid-fight.
- `public/_headers` marks `/assets/*` immutable for a year, and `sw.js` and
  `index.html` as no-cache.
- `scripts/check-budget.mjs` runs after every build: the core JS and CSS must
  stay under 150 KB gzipped (now ~33 KB), and each lazy edition under 60 KB.

## Game modules

| Module | Owns |
|---|---|
| `match.ts` | State machine `title -> intro -> fight -> event -> over`, one `stepMatch` per tick |
| `intro.ts` | The signature walk/bump/lines/slam timeline, a pure function of time and variation |
| `fight.ts` | Per-fighter update: movement, punch/kick/flying kick, charged throw, dodge, hurt, KO, control hand-off |
| `aim.ts` | Pure throw math shared by physics and the aim preview: landing spot from charge, damage scale, arc |
| `moves.ts` | Close-combat move table (punch, kick, flying kick), fighting styles, rage-armed fists |
| `helpers.ts` | Surprise helper roster (data), four reusable behaviours (run through, swing, crack, latch), cheat codes |
| `progress.ts` | Pure Lafda XP rules: XP per match, level curve, unlocks, daily guest helper. Persistence lives in `ui/profile.ts` |
| `damage.ts` | Damage stage (0–4) as a pure function of health; per-fighter mark offsets |
| `combat.ts` | Hits, knockouts and explosions (damage falloff, side filtering) |
| `weapons.ts` | The escalation ladder as data: unlock anger, damage, radius, cost |
| `projectiles.ts` | Thrown arcs, direct hits, ground impacts, the nuke cutscene and its drop from the sky |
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
- A nuke never flies as an arc: launching it freezes the fight for
  `NUKE_CUTSCENE` seconds (no fighter, clock or projectile moves), then the bomb
  drops straight down onto the aimed spot.
- Damage visuals are derived from health on every frame, never stored, so they
  cannot drift from it.
- A dodging fighter is untouchable for `FIGHTER.dodgeInvuln`; any hit cancels a
  throw being charged.
- Helpers are data plus one drawing each: a roster entry picks one of four
  behaviours and its numbers, so new characters rarely need new code. Calling a
  helper, by E or by cheat code, always pays the same anger cost and cooldown.
- Helpers only hurt the other side, and are cleared when a random ending starts.
- Reduced motion disables shake, intro zoom and the slam scale, softens the nuke
  flash and keeps the police siren steady instead of flashing.

## Pacing

Measured over 40 seeded bot-vs-bot matches in game seconds (v2 tuning, with
dodging and charged throws): median fight ~43 s, first sutli bomb ~16 s, first
nuke ~30 s (in ~58% of matches). Endings: ~52% knockout, the rest split between
Mummy, Papa and police. Real time plays at `GAME_SPEED` (0.9x) so the brawl is
easier to follow. Tuning constants live next to the rules
they affect: `FIGHTER` in `constants.ts`, `ANGER`, `BHAI`, `EVENTS`,
`SPACING` and the bot tunings.
