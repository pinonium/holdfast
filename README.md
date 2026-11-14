# Holdfast: One Night

Hold the gate for 90 seconds. Tap or click to shoot. That's the whole game, for now.

## Run it
```
npm install
npm run dev        # open the URL it prints; on a phone, use the Network URL on the same wifi
npm run build      # static build in dist/ (relative paths, works on any static host)
```
Shortcut for testing the end of the night: add `?night=5` to the URL.

## Tweak it
Every gameplay number is in `src/tuning.ts`, one line each with a comment.
Save the file and the game reloads. Good first knobs:
- Too hard: raise `gateHp` or `fireCooldown` down, or `spawnIntervalEnd` up.
- Too easy: lower `spawnIntervalEnd`, raise `gruntSpeedEnd` or `bruteChanceEnd`.
- Calm start, brutal end: raise `rampCurve`. Steady climb: set it to 1.

## Where things are
- `src/eras/wall/` this game (scene, enemies, bow and arrows, HUD, end screen)
- `src/core/` small shared helpers (screen size, tap input, screen juice)
- `scripts/playtest.mjs` headless bot playtest + screenshots (`npm run playtest` with `npm run preview -- --port 4173` running)
