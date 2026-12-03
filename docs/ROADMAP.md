# Holdfast — Design Roadmap (designer-owned)

Owner: lead game designer (Grok Bot, for Daniel Pino). First written 2026-12-01 against `bc8613e` (live at https://pinonium.github.io/holdfast/). M1 restored the Champion; **M2** (2026-12-03) adds the Captain finale, Era II opening, and the base-builder spine below.

Daniel's standing ask: *"Don't just react to my feedback. Take my feedback as input to help drive your road map. I'm just providing play feedback, not describing critical next features."*

## Base-builder spine (Daniel, Dec 3 — the arc to hold in your head)

| Phase | Nights / Era | You feel | Core verbs |
|---|---|---|---|
| **Survive the night** | Era I | One more dawn; gate HP matters | Shoot, wall, Champion, Rally |
| **Graduate** | Night 10 → dawn | Captain falls; camp revealed | Story beats, Era I clear |
| **Push outward** | Era II start | First assault, first outpost | Assault camp, timber, shelter seed |
| **Base builder** | Era II–III | Repair, housing, defenses between nights | Camp screen, build slots, automation |
| **Tower defense** | Later era | Paths, chokepoints, spikes, western gate | Lanes, turrets, routing *(parked — not Era I)* |
| **Push / nation** | Era III+ | City, multiple camps, offense | Tiers, General, assault maps |

*One sentence:* survive each night at the wall, then invest dawns in camp, housing, and outward pushes until the kingdom grows beyond a single gate.

Note on wording: Daniel says "level 3 / 5 / 8"; I read that as **nights** (the only level-like counter in Era I).

**Standing publish rule:** never force-push. Never start a build or publish from a stale `main`. Always fetch and merge (or rebase onto) current `origin/main` before pushing. The shooting rework violated this and overwrote a shipped feature.

---

## 1. Pillars

### Holdfast (all eras)
1. **Earn it, then be carried, then rise.** Every automation is bought with skill or sacrifice and celebrated. The verb you mastered gets automated and you are *promoted* to a bigger verb. Hands never go idle; they move up a level.
2. **Every night has a stake and a story.** Named threats, damage that carries over, losses that matter. If a night cannot be told in one sentence ("the Captain came for the gate"), it is filler.
3. **One thumb, thirty seconds to fun.** Portrait, mobile-first, no precision UI, no mid-fight modal pauses. Sessions resume gracefully after a tab kill.
4. **Readable fiction.** You can say what is happening by looking: silhouettes, not dots; a place, not a void. Gray-box is fine, ambiguity is not.
5. **Ruthless.** A system stays only if it creates a decision or a feeling *now*. Ammo, reload, quiver: cut. Score streaks: next to go.
6. **A visible next horizon.** At any moment something one step ahead is on screen, in fiction, and slightly out of reach.

### Era I — The Wall (what the player should feel, by phase)
| Nights | Phase | Player feels | Player verb |
|---|---|---|---|
| 1–2 | **Alone** | Tense, skilled, "I am the wall." Learning tap vs hold. | Shoot (tap swarm, charge heavies) |
| 3–4 | **The Wall Rises** | Impressed *and* stressed: relief arrives just as pressure does. This is the best minute in the game today. | Shoot + place defenders |
| 5–9 | **The Keep Stands** | Pride of command; watching *my* people fight; leaning in to help at the hard moments; a Champion whose deeds I remember. | Direct the Champion, spend gold on meaningful choices, still shoot for clutch |
| 10 | **The Captain** | Climax: everything I built is tested at once; win is earned, not survived. | All verbs |
| Dawn after | **Graduation** | Relief, then curiosity: the forest edge is *open*. The player is a commander now. | Unlocks Era II |

Targets: first full Era I run ≈ 12–15 min. Wall is **not** maxed before night 9. First automation at night 3, Champion at night 5, graduation at night 10 — each beat ~2 nights apart.

---

## 2. Diagnosis of the current build (bc8613e, live after the shooting rework)

**Headline: the first five minutes are solved; the next ten are hollow — and a shipped Champion was lost to a bad publish.** The game delivers "impressed and stressed" at night 3, then runs out of verbs, choices and sinks by night 6–8. A real Champion did ship; the live game no longer has it.

### What happened to the Champion
A playable Champion *was* published on 2026-12-01 to GitHub `main` (`7ff0949` / `5c78808` / `616234d`): hired on the Day screen, auto-shot, gained XP, and offered level-up picks. Daniel then asked for a shooting rework (tap vs charge, pacing, narrative). That rework (`9199543`) was built on the older pre-Champion commit `efe1bbd`, and its push overwrote `main`. The live site therefore lost a shipped feature.

The Champion code is **safe** on the box at commit `4e7ab1a` (bundle: `/workspace/holdfast.bundle`), including `champion.ts`, `championStats.ts`, `levelUp.ts`, and `difficulty.ts`. M1 must **restore and reuse** that code as its starting point — not write a Champion from scratch — then evolve it into a field fighter. Future publishes must follow the standing publish rule above.

What is on live `main` now is only the leftover fiction: the `autobow` perk (`autoBow.ts` fires the *player's* bow) plus a Day button `doSortie()` that pays 80g for timber and a sentence. `narrative.ts` night 5 still says *"Your Champion takes the wall"* — but after the overwrite, nothing does.

### Feedback → cause → response
| Daniel's signal | What it actually tells us | Design response |
|---|---|---|
| Reload felt bad, two circles unclear; tap-vs-charge "feels much better" | Skill expression must be a *rhythm of choice*, not resource bookkeeping. Solved. | Leave alone. Do not add new meters. |
| "Sometimes too hard, sometimes too easy", cliff, lost night 7 with 4 maxed archers | Difficulty is a staircase and defense power is flat; player has nothing to *build toward* when threatened. | M2: smooth curve, defenses that scale, an authored finale. |
| "Fully maxed at level 8, waiting for the game to evolve"; gold piles up | The Era ends before the content does. Sinks run out before the arc. | M1 restores the Champion as a sink and a promotion; M2 re-paces; M4 opens Era II. |
| "Asteroids / space game" | Enemy dots on an empty field; fiction is text lines, not seen. | M3: silhouettes, ground, Champion as a character. |
| "Champion isn't coming through… maybe it wanders beyond the wall" | He wants a *character in the world* whose deeds he can see, not an auto-fire upgrade. The hired Champion already existed; after the overwrite, live play reduced it to a bow perk. | M1: restore the shipped Champion, then have him leave the wall and fight in front of it. |
| "Automated at 5" (said as a positive) | He enjoys being carried — if he earned it. Auto-pilot is wanted, but needs a promotion, not a void. | Player-role ladder (section 3). |

### Evidence from code and tuning
**Working**
- Tap/charge bow (`bow.ts`, `tuning.ts` tap*/charge*): one meter, two clear intents; full draw ≈ 5 taps (`chargeMaxDamage: 5`).
- Hand-authored nights 1–6 (`waves.ts`) with a wave track HUD; wall slots with visible aim lines (`defenses.ts`) make automation *legible*.
- Gate-HP carry-over + Day shop rhythm (`run.ts`, `dayScreen.ts`) gives a good night/day loop.

**Hollow**
1. **The shipped Champion is missing from live.** See above. Do not invent a new Champion; restore `4e7ab1a` onto current `main` (which kept tap-vs-charge, story, scenery, and the sortie) and evolve it.
2. **Gold has nowhere to go.** Expected kill gold (computed from `waves.ts` × `TUNING.*.gold`): cumulative 1,060 by night 6; 2,018 by night 8; night 10 alone pays 773. Sink ceiling: 4 slots × 3 levels ≈ 190–250 g each ≈ <1,000 g, hero cards capped at `perkCap: 3` (≈15 stacks, random offers), plus one 80 g sortie. The shop is exhausted at ~night 6 — exactly when he reported "maxed". Hiring and tending a Champion is the first real late sink.
3. **The curve is a staircase, and defenses are flat.**
   - Nights 7+ stack three multipliers at once: count +42%/night (`nightCountStep`), HP +22%/night (`nightHpStep`, starts after night 6), speed +6.5%/night. Enemy count jumps 78 → 112 (+44%) from night 6 to 7 — where Daniel died.
   - HP uses `Math.round(hp × mult)` (`enemies.ts`): grunts/runners stay at 1 HP until the multiplier passes 1.5 (night 9, then jump to 2). Archers do fixed `damage: 1` at every level (only fire interval improves), so their effective DPS **halves at night 9**. Too easy, too easy, then cliff.
   - Defense power is not a growth axis: 3 kinds × 3 levels × 4 slots. "Not sure what else to build" is literally true.
4. **The player's verbs never change.** Night 8 play = night 1 play. Hero cards cap at 15 stacks and all modify the same bow. No promotion exists on live.
5. **Era II is a button.** `sortieReadyText` is the whole teaser: no scene change, no new verb, no risk.
6. **Arcade leftovers.** Score, streak, multiplier, `breakStreak()` punish missed shots with nothing the fiction cares about. They are noise after automation.
7. **No resume.** `store.ts` only persists `best` and `timber`. On mobile, a killed tab loses the run (pause-on-blur exists, persistence doesn't).
8. **Seen-ness.** Enemies are colored shapes (`looks.ts`), the field is empty ground, story lines clip at screen edges. The fiction lives only in strings.

---

## 3. Player-role progression and the Champion

**Ladder: Archer → Captain → Commander → Lord → (Sovereign).** Each promotion is *triggered by mastery* and keeps the old verb as an optional override.

| Era | Role | You do | What gets automated | Old verb stays as |
|---|---|---|---|---|
| I early | **Archer** | Aim, tap, charge | nothing | — |
| I late | **Captain** | Shoot for clutch moments; point your Champion; choose wall layout | Wall defenders, then bow (Take the Bow) | Bow = best DPS per second of attention |
| II | **Commander** | Pick where the Champion and a squad go each Day; plan expeditions; hold outposts at night | Wall holds itself | Rally a unit mid-fight |
| III | **Lord** | Raise castle tiers, set policy, appoint the **General** who runs standing orders | Squads, outposts | One royal command per night |
| IV+ | **Sovereign** | Multi-base, tech, stars | Provinces | "Visit" a base and fight there |

### The Champion — fantasy
*"My oath-sworn blade — the one soldier who is me in the world."*
- **A body in the field.** Fights in front of the wall (leashed ~200 px beyond the gate, covered by archers). Enemies engage *him*; he can fall.
- **Deeds, not stats.** Named, hired (the gold sink from the shipped design), gets XP from his own kills (and a share of the wall's), levels at dawn with a pick-of-three, and the narrative cites him by name ("Aldric held the ford").
- **Stakes.** Falls at 0 HP, sits out the rest of the night, and must be tended at dawn (a gold sink with a feeling attached). Never permadeath in Era I.
- **First command verb.** One Rally button (lower-right of the thumb zone, below the gate where touches already don't shoot) sends him to hit the toughest enemy. That is the seed of Commander play.
- **Bridge to Era II.** At graduation he is the first unit to *leave* the wall — the player's view of the Champion walking into the treeline is the Era transition.
- **Why not a free-roaming wanderer now:** it fights the one-thumb pillar and turns the portrait field into a shooter-with-pet. Leash first; unleash in Era II when there is somewhere to go.

---

## 4. Milestones (each sized for one cloud-agent build)

Each ends with the same release gate: `npm run build`, playtest script green, mobile screenshots (390×844 and 450×800), dist committed, published — **from current `main`, never a force-push, never a stale base.**

### M1 — The Champion Rides Out  *(BUILT on the box 2026-12-02; patch pending publish)*
- **Status:** Champion restored from `4e7ab1a` and reworked into a melee field fighter (`championAI.ts`), hire after Night 3 with a pick of three names, XP/levels to 8 picked at dawn, fall and Tend wounds, Rally button, three-way kill share, test hook, `npm run playtest:m1`. Ranged picks and gear were cut. Tuning lives in `TUNING.champion`.
- **Goal:** Restore the shipped Champion onto current `main`, then make him a real fighter in front of the wall and a meaningful gold sink.
- **Feeling:** "He's *mine*, I watched him win that, and I'm scared for him."
- **In:** Restore `4e7ab1a` Champion code (`champion.ts`, `championStats.ts`, `levelUp.ts`, `difficulty.ts`) onto current `main` (keep tap-vs-charge, story, scenery, sortie). Reuse hire, XP, and dawn level-up picks. Then evolve: leave the wall (melee, leash, engage cap), HP/down/tend-at-dawn, Rally button, name + narrative lines that match, run-over three-way kill share, test hook, tuning. Adapt old ranged level-ups where they still fit; add field-combat picks (Vigor, Cleave, Banner, Bulwark, Fury).
- **Out:** equipment, multiple heroes, free-roam, permadeath, Era II changes, curve rebalance, art pass, removing sortie/score. Do not rewrite the Champion from scratch.
- **Success test:** Bot playtest: night 6 Champion earns ≥ 15% of kills and is downed at least once on a stressed night, not on every night; level 8 reached around night 11–12 (not before 9). Daniel test: after one run he can say what the Champion did, unprompted. Publish did not force-push or drop current `main` work.

### M2 — The Captain and the Camp  *(BUILT 2026-12-03)*
- **Goal:** Night 10 Captain boss, Era I graduation, Era II first assault/outpost, Champion pushes outward, gate/readout + story scenes.
- **In:** `captain` enemy + Night 10 waves; skippable story scenes; camp on skyline; Assault the Camp (replaces Sortie); tail spawn speedup; spikes cut from Day shop; gate cracks + dawn repair bar; run resume in localStorage; `npm run playtest:m2`.
- **Next:** M3 seen-ness + M4 full clearing map / base-builder Day loop.

### M3 — Seen at Night  *(look, narrative, mobile polish)*
- **Goal:** Make the fiction visible so it stops reading as Asteroids.
- **Feeling:** "A besieged keep at night", not "dots and lines".
- **In:** enemy silhouettes per kind (raider, wolf, shield, brute) with 2-frame walk bob; visible ground (path, mud, fires); wall with banners/torches; Champion portrait on the HUD; story text on a safe-area scrim that never clips; Day screen as a camp scene; safe-area/notch handling.
- **Out:** real art pipeline, animation system, audio.
- **Success test:** A stranger shown a screenshot calls it a castle/medieval defense; each enemy kind is identifiable at thumbnail size; no text clipped at 360 px wide.

### M4 — The Clearing  *(Era II: the first outward step)*
- **Goal:** Opening the forest: the Day becomes a small map; the Champion and a squad leave the wall.
- **Feeling:** The world got bigger; I'm pushing back the dark.
- **In:** three clearings as expedition nodes (each a short field fight, Champion + squad); timber economy; one outpost slot per cleared node that must be held at night; the wall still works but is no longer the whole game.
- **Out:** castle tiers, multi-base, tech tree, city.
- **Success test:** A Day offers a real choice (which clearing, whom to send); a lost outpost hurts; no one asks "what do I do with timber?"

### M5 — The Hamlet  *(Era III seed: castle tiers + the General)*
- **Goal:** A settlement under the keep: tiers (Palisade → Keep → Castle) and a General with standing orders.
- **Feeling:** I'm no longer a fighter; I'm a lord.
- **In:** settlers/income, tier-gated unlocks, General with 3 standing orders (hold, sally, escort), Champion reports to the General.
- **Out:** reverse TD, second base.
- **Success test:** Player reaches a Day where the best play is *policy*, not placement.

### M6 — The March  *(offense / reverse TD)*
- **Goal:** First time the player attacks an enemy fort.
- **Feeling:** The tables turned.
- **In:** one assault map, build a column, route it through enemy defenses.
- **Out / later:** multi-base CIV, tech tree, stars. **Unscheduled on purpose** — I will not specify them until M5 has been played; the Spore arc is a horizon, not a backlog.
- **Success test:** Designed after M5 playtest.

### Cuts (decided)
- Ammo, reload, quiver — already cut; stay cut.
- Score multiplier/streak — cut in M2 (keep best-night as the record).
- Forest Sortie button — replaced by real expeditions in M4 (stays as is until then).
- No new defender *types* in Era I; growth comes from levels and the Champion.
- No free-roaming Champion before Era II.
- Never rewrite the shipped Champion from scratch; restore it.

---

## 5. Recommended next: M1 — why

- It answers **three** pieces of feedback with one build: Champion "isn't coming through", "waiting for the game to evolve" (first promotion), and gold with nowhere to go — and it also **restores a shipped feature we accidentally dropped**.
- It must precede difficulty work: the Champion changes the power curve, so tuning the curve first would be wasted (M2 after M1).
- It is the smallest honest step toward the Era II fantasy (Champion walks out), without the whole map.
- Pacing fix is *tuning* and is safer to do once, after the new power source exists.
- Starting from `4e7ab1a` is faster and keeps the hire/XP/level-up work Daniel already played.

### Build brief for the cloud agent — M1: The Champion Rides Out

**Repo:** `pinonium/holdfast`, current `origin/main`. **Stack:** Phaser 3 + Vite + TypeScript, 450×800 portrait, touch + mouse. Rules: files ≲ 300 lines, all numbers in `src/tuning.ts`, gray-box art.

**Publish safety (non-negotiable).** Fetch `origin/main` first. Merge or rebase onto it before any commit meant for publish. Never force-push. Never start from a stale local `main` or from `efe1bbd`. The shooting rework (`9199543`) was built on stale `efe1bbd` and overwrote the Champion on `main` (`7ff0949` / `5c78808` / `616234d`). Do not repeat that.

**Starting point — restore, do not rewrite.** The Champion already exists at box commit `4e7ab1a` (also `/workspace/holdfast.bundle`): `champion.ts`, `championStats.ts`, `levelUp.ts`, `difficulty.ts`. Restore those files onto current `main` (which has tap-vs-charge, narrative, scenery, sortie). Reuse hire-on-Day, auto-shot, XP, and dawn pick-of-three. Then evolve the restored unit into a field fighter. Do not scaffold a new Champion from scratch.

**Goal.** Put the shipped Champion back in the live game, then have him fight on the field in front of the wall, level up, fall, and take one command.

**Behavior (spec).**
1. **Arrival:** restore the Day-screen hire (gold cost from the existing Champion tuning). Available once the wall has started to stand (around night 3–4). Keep the existing look (distinct figure, crown or equivalent, Lv badge, XP bar) and a name. Fix `narrative.ts` so the story matches (no "Champion takes the wall" before he is hired).
2. **Body:** reuse `champion.ts`. Add HP (`champion.hp`, start ~40, +level scaling). He leaves the wall and fights in front of it. Gray-box knight, distinct from enemies, with HP bar and Lv badge.
3. **AI (`championAI.ts`, new if needed):** anchor near the gate; engage nearest enemy within a **leash** (~200 px north of `gateY`), prefer shields and brutes; return to anchor when none. Leash and speed in `tuning.ts`. Keep auto-shot from the restored kit where it still helps at range.
4. **Enemy engagement:** enemies within contact range of the Champion stop and strike him (damage per kind in tuning, ~1 hit/s). A max of **3 enemies** can be engaged at once; others pass to the gate. He never makes the wall irrelevant.
5. **Falling:** at 0 HP he is down for the rest of the night. At dawn, **Tend wounds** costs `champion.tendCost × level` gold; if skipped he sits out the next night. First fall is a story beat.
6. **XP and levels 1–8:** reuse `championStats.ts` and `levelUp.ts`. Own kill = full XP; wall kills = a share (25%, or keep the shipped 35% if already tuned). Levels are earned during the night but **picked on the Day screen only** (pick-of-3, no mid-fight pause). Keep shipped options that still fit; add field-combat picks: Might, Vigor, Cleave, Banner (nearby defenses fire 12% faster), Bulwark, Fury (Rally cooldown −). Take the Bow stays as a hero card through M2. Target: Lv 8 around night 11–12.
7. **Rally button (`rallyButton.ts`):** HUD button in the strip below the gate (y > `gateY`, thumb zone). Cooldown ~18 s, 3-second pulse. Champion dashes to the strongest enemy within leash+100 and does a 3× slam with knockback. Never block shooting input. If Rally already existed as a level-up in `4e7ab1a`, reuse and retarget it to this command.
8. **Day screen:** restore the hire/panel (level, XP, pending pick) and add tend. Existing hero cards stay. Do not remove Take the Bow or the sortie.
9. **HUD/readouts:** run-over card shows three-way kill share (you / wall / Champion by name). `window.holdfast.state()` exposes champion `{hp, level, xp, kills, down, engaged}`.
10. **Mobile:** all tap targets ≥ 44 px; works 390×844 and 450×800.

**Out of scope.** Equipment, multiple heroes, free-roam, permadeath, Era II scenes, curve rebalance, art/silhouettes, score changes, removing sortie, audio, any server, rewriting Champion from scratch, force-pushing.

**Files to read first.** This doc; current `main` sources (`src/tuning.ts`, `src/eras/wall/*`, `scripts/playtest.mjs`, README); then the restored `4e7ab1a` Champion files from the box bundle. Adapt `difficulty.ts` only if it still applies; do not let it silently overwrite the current wave/pacing work.

**Files to change.** Restore and adapt the four Champion files. Add `championAI.ts`, `rallyButton.ts`, and Day-panel pieces only as needed. Change wall scene, enemies (engage), run, Day screen, narrative, HUD, test hook, tuning, playtest, README. Rebuild and commit `dist/` (relative paths).

**Acceptance checks.**
- [ ] Champion files were restored from `4e7ab1a` and adapted, not rewritten from a blank file.
- [ ] Work was based on current `origin/main`; no force-push; tap-vs-charge, story, scenery, and sortie still present.
- [ ] `npm run build` clean; `npm run playtest` passes new scenarios.
- [ ] Bot night 5–8: Champion kills > 0, engaged ≤ 3, ≥ 10% of kills; downed at least once by night 9 with a stress build, not on every night.
- [ ] Level-up pick appears only on Day; no modal pause during a night.
- [ ] Hire costs gold; tend cost spent from gold; skipping tend leaves him out next night.
- [ ] Rally has a cooldown and does not consume the shooting touch.
- [ ] Hire on Day + first fight beyond the wall visible in screenshots (mobile + desktop), saved in `shots/`.
- [ ] No file > 300 lines; all numbers in `tuning.ts`.

**Do not.** Contact anyone, add network calls, change the publish workflow except to obey the safety rule, touch other eras, or remove existing cards/defenses. Publish via the existing GitHub Pages flow once checks pass — from current `main` only.

---

## Open questions (non-blocking; I will pick the default unless Daniel objects)
- Champion name: three picks vs. fixed. *Default: pick of 3.*
- Is permanent loss ever acceptable? *Default: not in Era I.*
- Should Take the Bow stay once the Champion exists? *Default: yes through M2, re-evaluate after.*
- Hire cost: keep the shipped gold price, or make arrival free after night 4? *Default: keep the hire — it is the gold sink we need.*
