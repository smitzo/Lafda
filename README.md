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
npm run build      # production build in dist/ (fails if the bundle budget is exceeded)
npm run preview    # serve the build
```

## Test

```bash
npm run lint
npm test                         # unit tests (game rules)
npx playwright install chromium  # first time only
npm run test:e2e                 # desktop + phone smoke tests on the build
```

## Modes

KHELO starts the mode you played last (Akela the first time). The chips under it
switch mode:

- **Akela**: you against one bot.
- **Gang**: 2 vs 2, a bot fights on your side.
- **Dost**: 1 vs 1 against a friend on the same device. P1 keeps the keys
  below; P2 uses ← → to move, `.` punch, `/` throw, ↓ or right Shift to dodge,
  `'` bhai, `;` helper. On a phone each player gets a pad on their own side.

## Controls

After the shoulder-bump intro, pick a style (J or K, or tap): **Haath se** (hand-to-hand: tougher, kicks, a stone and then a brick in the fist as anger rises) or **Dimaag se** (stay away: faster, cheaper throws, quicker feet, weaker punches).

| Action | Keyboard | Touch |
|---|---|---|
| Move left / right | A D or ← → | ◀ ▶ |
| Punch (Haath se: the 3rd quick punch is a kick) | J or Space | PUNCH |
| Throw: tap to auto-aim at the nearest enemy, or hold to set the range (more charge = farther and harder) | K | THROW |
| Dodge (short dash, briefly untouchable; Haath se: punch mid-dodge for a flying kick) | Shift, or double-tap a direction | DODGE |
| Switch weapon | L or Q | weapon button |
| Call bhai (max 3) | B | BHAI |
| Skip intro (after the first time) | Enter or Space | Skip |
| Call a surprise helper (costs 35 gussa, 16 s cooldown) | E | BULAO |
| Cheat box: type a helper's name, then Enter | / or T | ⌨ |
| Pause / resume (shows these controls) | Esc or P | II |
| Rematch | R | Rematch |

## Surprise helpers

Press E and a random helper from your unlocked roster comes running. The other
gang calls surprises too.

| Helper | What happens |
|---|---|
| Dogesh Bhai | A street dog in shades and a gold chain runs through and bites everyone in the way |
| Saanp | A snake lands on the nearest enemy and bites three times |
| Mummy | Runs to the enemies and swings the belan at everyone close |
| Papa | One belt crack down the street that stuns |
| Mummy aur Papa (rare) | Both at once |

| Tanashah Uncle (rare, 80 gussa) | The bunker cutscene, then a nuke on the other gang |

### Lafda XP and unlocks

Every match earns Lafda XP (playing, winning, knockouts, helpers, nukes).
Levels add helpers to your surprise pool and reveal their cheat code on the
results screen: Dogesh Bhai and Mummy from the start, Saanp at level 2, Papa at
3, Mummy aur Papa at 4, Tanashah Uncle at 5. Each day one helper is "Aaj ka
mehmaan": it can turn up even before you unlock it. Progress is saved in the
browser (localStorage).

Cheat codes summon an exact helper at its normal cost, whether or not it is
unlocked yet, if you know the code: `dogesh`, `saanp`, `mummy`/`mom`,
`papa`/`dad`, `momdad`, `tanashah`/`kimjong`.

## Editions and routes

`/street` (default) and `/space` are editions; `/` opens the one you played
last. The production build works offline after the first visit (service
worker). Deploy `dist/` as a single-page app: unknown paths must serve
`index.html` (`dist/_redirects` does this on hosts that read it).

## URL options

- `?unlockall`: every helper in your surprise pool (testing).

Useful for recording clips and debugging:

- `?autoplay`: the AI plays your side too.
- `?speed=4`: simulation speed (0.25 to 16).
- `?seed=42`: the same intro, fighters and match every time.

## Structure

Game rules are pure, seeded TypeScript in `src/game`, drawing is in
`src/render`, and DOM overlays are in `src/ui`. See
[docs/architecture.md](docs/architecture.md).
