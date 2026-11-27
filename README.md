# Gobble Dash — A Turkey's Great Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/q1990032670/makefun-turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/q1990032670/makefun-turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

An original turkey escape game: Thanksgiving is coming, the farmer wants
dinner, and one turkey wants the forest. Run, jump, duck and dash across the
farmyard, the barnyard and the kitchen — dodge fences, hay bales, ovens and
the farmer's thrown carving knives, grab corn, hide in the hay when the
farmer closes in, and reach the forest gate at 3000 m.

## How to play

- **Space / click** — jump
- **Down arrow** — duck; duck inside a hay bale to hide from the farmer
- **Shift** — dash (opens up some room behind you)
- **P** — pause, **M** — sound on/off, **R** — run again

The farmer chases you the whole way: every stumble lets him close in, and
if he catches up, dinner is served. Three lives, corn for points, a pumpkin
restores a life, and the run gets faster the further you get.

## Run it

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome — for example:

```sh
node serve.ts
```

Then open http://localhost:8080. The game is plain static files (Canvas 2D,
no libraries, no build step) and makes no network requests; all art is drawn
in code and all sounds are synthesised with the Web Audio API.

## Layout

- `game/index.html` — page shell
- `game/src/config.js` — tuning, stages and spawn tables
- `game/src/world.js` — physics, spawning, the chasing farmer, collisions, scoring
- `game/src/render.js` — all canvas art: turkey, farmer, farm, kitchen, forest, HUD
- `game/src/audio.js` — synthesised sounds (gobble, jump, corn, caught, escaped)
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/shots.js` — the screenshot scenes (a careful autopilot plays the real rules forward)
- `game/src/main.js` — boot, frame loop and screen machine
- `screenshots/` — four real renders of the game's own code
- `main.ts` — the entry program; writes `dossier.json` with the vendored library
