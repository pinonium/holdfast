# Holdfast

Hold the gate, night after night. Damage carries over; each night is harder. Kills drop gold.
Between nights (the Day) you pick a hero card and build AI defenses on the wall.

**Shooting:** tap for quick arrows up close (spammable, short range). Hold to draw — release for charged shots that break shields, pierce, and reach the treeline. **Take the Bow** (hero card) lets the Champion auto-fire with the same logic.

**Play:** enemies march from the forest edge along the ground. Story beats appear on night cards and the Day screen. When the wall is fully manned (around night 8+), a **Forest Sortie** on the Day screen teases Era II — *The Clearing*.

## Run it
```
npm install
npm run dev
npm run build      # static build in dist/
```
Test shortcut: `?night=5`

## Tweak it
- All gameplay numbers: `src/tuning.ts`
- Wave lists: `src/eras/wall/waves.ts`
- Hero cards: `src/eras/wall/perks.ts`
- Story lines: `src/eras/wall/narrative.ts`

## Playtest
`npm run preview -- --port 4173` then `npm run playtest` (screenshots in `shots/`)