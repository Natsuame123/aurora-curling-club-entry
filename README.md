# Aurora Curling Club

A complete curling game in the browser: four ends, eight stones a side,
hammer to the end loser, against the Frostbite skip.

- Mouse calls the line, A / D chooses the turn (which way the stone curls).
- Hold mouse or Space to set the weight, release to throw.
- While your stone runs, hold to sweep: straighter and farther.
- Draw around guards, freeze on their stone, or peel it out with red weight.
- Hog-line and back-line rules apply. M toggles sound.

Static files under `game/`, no build step, no network. Serve `game/` with any
static server and open `index.html`. `main.ts` hands the entry in: it copies
`game/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes
`dossier.json` with the vendored make.fun library.

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/Natsuame123/aurora-curling-club-entry/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/Natsuame123/aurora-curling-club-entry/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
