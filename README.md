# AURORA GP: 8 racers, 3 laps, 4 items, slipstream boost, 212 km/h

![make.fun competition](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)
![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/yunqi-tian/aurora-gp/rank.svg)
![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/yunqi-tian/aurora-gp/reward.svg)

Entry for [Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600) on make.fun.

A night ice-circuit kart racer under the aurora borealis. Eight racers, three laps,
glowing cyan track edges, headlight cones on the ice. Draft behind a rival to charge
your slipstream meter, drift through hairpins to build a mini-turbo, and spend items —
turbo, shield, ice patch, magnet — to steal first place at the finish gantry.

## Play

Open `game/index.html` in a modern browser. No build step, network connection,
external assets or libraries are used.

- Arrow keys / WASD: steer, accelerate, brake
- Shift or Space (hold while steering): drift — sparks turn blue, then orange; release for mini-turbo
- E or mouse click: use item
- Enter: start / restart. M: mute

## How it works

Pseudo-3D segment road projection on a 2D canvas. Source is split by job under
`game/src/`: `track.js` (circuit + projection), `kart.js` (physics + rival AI),
`items.js`, `render.js` (aurora sky, ice track, karts, HUD), `audio.js`
(WebAudio synthesis), `input.js`, `shots.js` (deterministic screenshot scenes),
`main.js` (loop + race states). `main.ts` hands the game in: it copies `game/`
and `screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library.
