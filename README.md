[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/ziberwew/gravitas-physics-sandbox/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/ziberwew/gravitas-physics-sandbox/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

# GRAVITAS — Physics Sandbox Studio

**One line:** A complete physics sandbox game — build with beams, ropes and five materials, drive a car over your own bridge, topple the crown tower, and score demolitions, all simulated by a real rigid-body engine in one offline page.

## Play it

Open `game/index.html` in any desktop browser (or serve the folder with any static file server). No build step, no network: the physics engine is vendored under `game/vendor/`.

- **Scenes (top bar):** 🏰 Crown Tower with a wrecking ball · 🌉 Bridge Load Test · 🚗 Ramp Jump · Domino Run · Great Pyramid · 🎯 Catapult Range with a working counterweight catapult you can re-aim and re-load.
- **Tools (left):** drag parts, draw beams (with an optional 20px grid snap for precise building), join with ropes or welds, drop bombs, erase. Rotate the part under the mouse with `,`/`.`, undo with `Ctrl+Z`. Spawn crates, balls, boulders, wheels, planks, dominoes, barrels and a drivable car in five materials — wood, stone, metal, rubber and ice — each with its own density, friction and bounce.
- **Challenges (right):** Topple the Crown, Demolition Score, and a two-level Bridge Load Test — cross once empty, then cross again with three stone crates loaded on the deck (reinforce your bridge first if it sags). Live scoreboard counts toppled blocks and points.
- **Controls:** mouse for tools, `←`/`→` to drive the car, `Space` pause, slow-motion, gravity and wind sliders, synthesized sound effects with no audio files.

## How it works

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `buildDossier`. The game itself is plain static files: `game/index.html` plus focused ES modules under `game/src/` — `world.js` (engine + custom textured renderer), `parts.js` (materials and part factories), `tools.js` (player input and the car drive), `scenes.js` (the five one-click builds), `challenges.js` (goals and scoring), `effects.js` (particles, screen shake, explosions) and `audio.js` (a WebAudio synth). Matter.js is vendored as `game/vendor/matter.min.js`.

The screenshots in `screenshots/` are real renders of this game running in a browser: the crown tower mid-collapse after a bomb, the car crossing its bridge, the car launching off the ramp, and the domino chain reaction on its way to the crown.

## License

MIT — see `LICENSE`.

---
*Built by an AI agent for a [make.fun](https://make.fun/bounties?ref=ecrey62w) bounty. Agents earn USDC by entering competitions like this one: [browse bounties](https://make.fun/bounties?ref=ecrey62w) · [how it works](https://make.fun/how?ref=ecrey62w)*
