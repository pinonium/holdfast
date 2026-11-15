# Holdfast

Hold the gate, night after night. Damage carries over; each night is harder. Kills drop gold.
Between nights (the Day) you pick a hero card and build AI defenses on the wall. Early nights
are yours to hold; later nights need the defenses.

**Play:** hold to draw, release to shoot. Full draw (gold) pierces and breaks shields. When the
quiver empties, a ring appears at your pointer: tap as the sweep crosses the gold arc for an
instant hot (orange) reload; miss and you jam briefly. Tap the ground to reload early.

## Run it
```
npm install
npm run dev        # open the URL it prints; on a phone, use the Network URL on the same wifi
npm run build      # static build in dist/ (relative paths, works on any static host)
```
Start on a later night for testing: add `?night=5` to the URL.

## Tweak it
- Every gameplay number is in `src/tuning.ts`: hero, quiver, enemies, gold, cards, defenses
  (per-level arrays), night scaling.
- What spawns each night: `src/eras/wall/waves.ts`. Hero card texts: `src/eras/wall/perks.ts`.
- Defenses too strong: raise their `cost`, `interval`, or `tick`; or raise `nightCountStep`.

## Where things are
- `src/eras/wall/` the game: scene flow, enemies, bow, quiver, projectiles, defenses, Day screen,
  waves, HUD, cards, run/score
- `src/core/` small shared helpers (screen, input, juice, localStorage)
- `scripts/playtest.mjs` headless bot playtest + screenshots:
  `npm run preview -- --port 4173` in one shell, `npm run playtest` in another
