# Cinderwild — Survive the Ember Night

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/choirunconslet-boop/best-survival-game-20261130-2200-entry/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/choirunconslet-boop/best-survival-game-20261130-2200-entry/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A complete, original survival game that plays offline in a desktop browser
from its own static files — an entry for the make.fun bounty
[Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200).

## The game

You are a lone survivor in a valley that burns low at its edges. Gather by
day, build by dusk, and hold the fire when the ember wolves come out at night.

- **A living valley** — procedurally grown pines, rocks, berry bushes, fiber
  tufts and ponds, under a full day/night cycle with drifting embers.
- **Health and hunger** — hunger drains faster at night; starve and your
  health follows. Eat berries, rest by the fire or in a shelter to recover.
- **A small inventory** — wood, stone, fiber and berries, gathered by
  clicking trees, rocks, bushes and tufts.
- **Something gathered, something built** — chop and mine, then craft a
  campfire (its glow keeps wolves at bay), a torch, a wooden spear, a
  shelter and spike traps. Every craft spends one resource to save another.
- **A threat on screen** — ember wolves spawn at the map edge each night,
  stalk you, and shy away from firelight. Drive them off with the spear or
  let the spikes do the work.

## How to play

Serve the game and open it in a desktop browser:

```
node serve.ts
# open http://localhost:8080
```

- Move: WASD / arrow keys
- Gather: click a tree, rock, bush or fiber tuft nearby
- Craft: keys 1–5 (campfire, torch, spear, shelter, spike trap)
- Eat a berry: E
- Attack with a spear: click a wolf, or Space
- Survive as many days as you can — press R to try again after game over.

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/` — the playable game as static files (`index.html` + ES modules
  under `game/src/`, one file per system: config, random, world, input,
  player, enemies, crafting, audio, render, shots, main).
- `game/src/shots.js` — deterministic screenshot poses (`?shot=<name>`).
- `screenshots/` — 4 real renders of the game's own code.
- `shots.json` — the screenshot list (cover first).
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `serve.ts` — a tiny static server for local play-testing.

## License

MIT — see `LICENSE`.
