# Holdfast

Hold the gate, night after night. Damage carries over; each night is harder. Kills drop gold.
Between nights (the Day) you pick a hero card and build AI defenses on the wall.

**Shooting:** tap for quick arrows up close (spammable, short range). Hold to draw — release for charged shots that break shields, pierce, and reach the treeline. **Take the Bow** (hero card) gives the bow to a squire who auto-fires with the same logic.

**The Champion (M1):** from the Day after Night 3 you can hire a Champion (pick one of three names, 120 gold). The Champion walks out past the gate and fights in melee up to ~200 px beyond the wall — shields and brutes first, swings break shields. Up to 3 enemies stop to fight; the rest march on the wall. Kills (and a share of everyone else's) give XP; level-ups (to Lv 8) are picked at dawn, never mid-fight: Might, Swift, Vigor, Cleave, Banner, Bulwark, Fury. At 0 HP the Champion falls and lies on the field until dawn; **Tend wounds** (18 g × level) or the Champion rests in the keep for a night. **RALLY** (bottom-right, below the gate, any finger — works while you draw) sends the Champion dashing at the strongest foe for three shield-breaking slams (18 s cooldown).

**Play:** enemies march from the forest edge along the ground. Story beats appear on night cards and the Day screen. When the wall is fully manned (around night 8+), a **Forest Sortie** on the Day screen teases Era II — *The Clearing*.

## Run it
```
npm install
npm run dev
npm run build      # static build in dist/
```
Test shortcuts: `?night=5`, `?champ=3` (start with a Lv 3 Champion), `?gold=200`. `window.holdfast.state()` exposes everything incl. `champion {hp, level, xp, kills, down, engaged, …}`.

## Tweak it
- All gameplay numbers: `src/tuning.ts`
- Wave lists: `src/eras/wall/waves.ts`
- Hero cards: `src/eras/wall/perks.ts`
- Story lines: `src/eras/wall/narrative.ts`
- Champion: `champion.ts` (body), `championAI.ts` (brain), `championStats.ts` (XP, picks), `rallyButton.ts`, `dayChampion.ts`

## Playtest
`npm run preview -- --port 4173` then `npm run playtest` (bot runs; screenshots in `shots/`) and `npm run playtest:m1` (Champion scenario checks; screenshots in `shots/m1/`).