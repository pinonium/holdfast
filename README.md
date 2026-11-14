# Holdfast

Hold the gate, night after night. Damage carries over; each night is harder. How far can you get?

**Play:** hold to draw, release to shoot. Full draw (bow turns gold) flies fast, pierces a line
of enemies, and breaks shields. Quiver holds 6. Empty: tap when the marker crosses the gold for an
instant reload and a hot (orange) quiver; miss and you jam. Tap the ground to reload early.

## Run it
```
npm install
npm run dev        # open the URL it prints; on a phone, use the Network URL on the same wifi
npm run build      # static build in dist/ (relative paths, works on any static host)
```
Start on a later night for testing: add `?night=3` to the URL.

## Tweak it
- Every gameplay number is in `src/tuning.ts` (one commented line each).
- What spawns each night is in `src/eras/wall/waves.ts` (a short list per night).
- Too hard: raise `gateHp`, `repairBetweenNights`, or widen `sweetStart`..`sweetEnd`.
- Too easy: raise `nightSpeedStep`, lower wave `gap`s, add enemies to waves.

## Where things are
- `src/eras/wall/` the game: scene flow, enemies, bow, quiver, waves, HUD, cards, run/score
- `src/core/` small shared helpers (screen, input, juice, localStorage)
- `scripts/playtest.mjs` headless bot playtest + screenshots:
  `npm run preview -- --port 4173` in one shell, `npm run playtest` in another
