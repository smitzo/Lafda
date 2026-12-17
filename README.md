# Lafda

A browser street-fight game. Two gangs walk past each other, shoulders bump,
someone says *"Oye! Dekh ke nahi chal sakta?"* and the lafda starts. It escalates
from chappals to bricks to sutli bombs to a nuke, until somebody is knocked
out, Mummy arrives with a chappal, or the police show up.

Canvas 2D + TypeScript + Vite. No game engine, no image assets.

## Run

```bash
npm ci
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the build
```

## Test

```bash
npm run lint
npm test                         # unit tests (game rules)
npx playwright install chromium  # first time only
npm run test:e2e                 # desktop + phone smoke tests on the build
```

## Controls

Before the fight, pick a style: **Haath se** (hand-to-hand: tougher, kicks, a stone and then a brick in the fist as anger rises) or **Dimaag se** (stay away: faster, cheaper throws, quicker feet, weaker punches).

| Action | Keyboard | Touch |
|---|---|---|
| Move left / right | A D or ← → | ◀ ▶ |
| Punch (Haath se: the 3rd quick punch is a kick) | J or Space | PUNCH |
| Throw: tap to auto-aim at the nearest enemy, or hold to set the range (more charge = farther and harder) | K | THROW |
| Dodge (short dash, briefly untouchable; Haath se: punch mid-dodge for a flying kick) | Shift, or double-tap a direction | DODGE |
| Switch weapon | L or Q | weapon button |
| Call bhai (max 3) | B | BHAI |
| Skip intro (after the first time) | Enter or Space | Skip |
| Call your helper, or a surprise (costs 35 gussa, 16 s cooldown) | E | BULAO |
| Cheat box: type a helper's name, then Enter | / or T | ⌨ |
| Pause / resume (shows these controls) | Esc or P | II |
| Rematch | R | Rematch |

## Surprise helpers

On the title screen choose who comes when you press E: **Surprise!** (a random
helper each time), **Mummy** or **Papa**. The other gang calls surprises too.

| Helper | What happens |
|---|---|
| Dogesh Bhai | A street dog in shades and a gold chain runs through and bites everyone in the way |
| Saanp | A snake lands on the nearest enemy and bites three times |
| Mummy | Runs to the enemies and swings the belan at everyone close |
| Papa | One belt crack down the street that stuns |
| Mummy aur Papa (rare) | Both at once |

Cheat codes summon an exact helper at the same cost: `dogesh`, `dog`,
`saanp`, `snake`, `mummy`, `mom`, `papa`, `dad`, `momdad`, `mummypapa`.

## URL options

Useful for recording clips and debugging:

- `?autoplay`: the AI plays your side too.
- `?speed=4`: simulation speed (0.25 to 16).
- `?seed=42`: the same intro, fighters and match every time.

## Structure

Game rules are pure, seeded TypeScript in `src/game`, drawing is in
`src/render`, and DOM overlays are in `src/ui`. See
[docs/architecture.md](docs/architecture.md).
