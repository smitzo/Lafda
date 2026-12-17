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

| Action | Keyboard | Touch |
|---|---|---|
| Move left / right | A D or ← → | ◀ ▶ |
| Walk up / down the street | W S or ↑ ↓ | |
| Punch | J or Space | PUNCH |
| Throw: hold to charge, release to throw (more charge = farther and harder) | K | THROW |
| Dodge (short dash, briefly untouchable) | Shift, or double-tap a direction | DODGE |
| Switch weapon | L or Q | weapon button |
| Call bhai (max 3) | B | BHAI |
| Skip intro (after the first time) | Enter or Space | Skip |
| Pause / resume (shows these controls) | Esc or P | II |
| Rematch | R | Rematch |

## URL options

Useful for recording clips and debugging:

- `?autoplay`: the AI plays your side too.
- `?speed=4`: simulation speed (0.25 to 16).
- `?seed=42`: the same intro, fighters and match every time.

## Structure

Game rules are pure, seeded TypeScript in `src/game`, drawing is in
`src/render`, and DOM overlays are in `src/ui`. See
[docs/architecture.md](docs/architecture.md).
