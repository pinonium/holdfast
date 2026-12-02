# Holdfast — Design Roadmap (designer-owned)

Owner: lead game designer (Grok Bot, for Daniel Pino). Written 2026-12-01 against `bc8613e` (live at https://pinonium.github.io/holdfast/).
Daniel's standing ask: *"Don't just react to my feedback. Take my feedback as input to help drive your road map. I'm just providing play feedback, not describing critical next features."*
So: this doc treats his notes as **symptoms**, names the cause, and picks the milestone order myself. Where he suggested a feature (e.g. "Champion roams beyond the wall") I treat it as a hint about the feeling he wants, not a spec.

Note on wording: Daniel says "level 3 / 5 / 8"; I read that as **nights** (the only level-like counter in Era I).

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

## 2. Diagnosis of the current build (bc8613e)

**Headline: the first five minutes are solved; the next ten are hollow.** The game delivers "impressed and stressed" at night 3, then runs out of verbs, choices and sinks by night 6–8, and the fiction promises a Champion that does not exist as a thing in the world.

### Feedback → cause → response
| Daniel's signal | What it actually tells us | Design response |
|---|---|---|
| Reload felt bad, two circles unclear; tap-vs-charge "feels much better" | Skill expression must be a *rhythm of choice*, not resource bookkeeping. Solved. | Leave alone. Do not add new meters. |
| "Sometimes too hard, sometimes too easy", cliff, lost night 7 with 4 maxed archers | Difficulty is a staircase and defense power is flat; player has nothing to *build toward* when threatened. | M2: smooth curve, defenses that scale, an authored finale. |
| "Fully maxed at level 8, waiting for the game to evolve"; gold piles up | The Era ends before the content does. Sinks run out before the arc. | M1 adds a real sink (Champion); M2 re-paces; M4 opens Era II. |
| "Asteroids / space game" | Enemy dots on an empty field; fiction is text lines, not seen. | M3: silhouettes, ground, Champion as a character. |
| "Champion isn't coming through… maybe it wanders beyond the wall" | He wants a *character in the world* whose deeds he can see, not a perk. | M1: the Champion becomes an entity on the field. |
| "Automated at 5" (said as a positive) | He enjoys being carried — if he earned it. Auto-pilot is wanted, but needs a promotion, not a void. | Player-role ladder (section 3). |

### Evidence from code and tuning
**Working**
- Tap/charge bow (`bow.ts`, `tuning.ts` tap*/charge*): one meter, two clear intents; full draw ≈ 5 taps (`chargeMaxDamage: 5`).
- Hand-authored nights 1–6 (`waves.ts`) with a wave track HUD; wall slots with visible aim lines (`defenses.ts`) make automation *legible*.
- Gate-HP carry-over + Day shop rhythm (`run.ts`, `dayScreen.ts`) gives a good night/day loop.

**Hollow**
1. **The Champion is a text fiction.** There is no champion entity in `src/eras/wall/`. "Champion" = the `autobow` perk (`autoBow.ts` fires the *player's* bow) plus a Day button `doSortie()` that pays 80g for +12 timber and a sentence. `narrative.ts` night 5 says *"Your Champion takes the wall"* — nothing takes the wall. (An XP / level-up Champion was built earlier at `4e7ab1a`, still in `/workspace/holdfast.bundle`, but is not in `main`; do not resurrect it wholesale — the new design is different.)
2. **Gold has nowhere to go.** Expected kill gold (computed from `waves.ts` × `TUNING.*.gold`): cumulative 1,060 by night 6; 2,018 by night 8; night 10 alone pays 773. Sink ceiling: 4 slots × 3 levels ≈ 190–250 g each ≈ <1,000 g, hero cards capped at `perkCap: 3` (≈15 stacks, random offers), plus one 80 g sortie. The shop is exhausted at ~night 6 — exactly when he reported "maxed".
3. **The curve is a staircase, and defenses are flat.**
   - Nights 7+ stack three multipliers at once: count +42%/night (`nightCountStep`), HP +22%/night (`nightHpStep`, starts after night 6), speed +6.5%/night. Enemy count jumps 78 → 112 (+44%) from night 6 to 7 — where Daniel died.
   - HP uses `Math.round(hp × mult)` (`enemies.ts`): grunts/runners stay at 1 HP until the multiplier passes 1.5 (night 9, then jump to 2). Archers do fixed `damage: 1` at every level (only fire interval improves), so their effective DPS **halves at night 9**. Too easy, too easy, then cliff.
   - Defense power is not a growth axis: 3 kinds × 3 levels × 4 slots. "Not sure what else to build" is literally true.
4. **The player's verbs never change.** Night 8 play = night 1 play. Hero cards cap at 15 stacks and all modify the same bow. No promotion exists.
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
- **Deeds, not stats.** Named, gets XP from his own kills (and a share of the wall's), levels at dawn with a pick-of-three, and the narrative cites him by name ("Aldric held the ford").
- **Stakes.** Falls at 0 HP, sits out the rest of the night, and must be tended at dawn (a gold sink with a feeling attached). Never permadeath in Era I.
- **First command verb.** One Rally button (lower-right of the thumb zone, below the gate where touches already don't shoot) sends him to hit the toughest enemy. That is the seed of Commander play.
- **Bridge to Era II.** At graduation he is the first unit to *leave* the wall — the player's view of the Champion walking into the treeline is the Era transition.
- **Why not a free-roaming wanderer now:** it fights the one-thumb pillar and turns the portrait field into a shooter-with-pet. Leash first; unleash in Era II when there is somewhere to go.

---

## 4. Milestones (each sized for one cloud-agent build)

Each ends with the same release gate: `npm run build`, playtest script green, mobile screenshots (390×844 and 450×800), dist committed, published.

### M1 — The Champion Rides Out  *(recommended next)*
- **Goal:** Make the Champion a real character on the field and the first meaningful gold sink.
- **Feeling:** "He's *mine*, I watched him win that, and I'm scared for him."
- **In:** Champion entity (melee, leash, engage cap), enemy engage behavior, HP/down/tend-at-dawn, XP + levels 1–8 with pick-of-3 at dawn, Rally button, arrival at dawn after night 4 (free), name + narrative lines, run-over three-way kill share, test hook state, tuning block.
- **Out:** equipment, multiple heroes, free-roam, permadeath, Era II changes, curve rebalance, art pass, removing sortie/score.
- **Success test:** Bot playtest: night 6 Champion earns ≥ 15% of kills and is downed at least once on a stressed night, not on every night; level 8 reached around night 11–12 (not before 9). Daniel test: after one run he can say what the Champion did, unprompted.

### M2 — The Captain's Night  *(Era I finale + honest curve)*
- **Goal:** Make Era I a complete arc: smooth difficulty, defenses that scale, a boss finale, a graduation moment.
- **Feeling:** Earned climax; "I built this and it held."
- **In:** replace staircase with one authored curve (fix `round()` HP lumpiness; stop stacking count+HP+speed at once); defender level 4–5 or role upgrades so power grows with threat; authored Night 10 *Captain* (brute escort, banner buff, shield wall); Era I clear screen and save flag; cut score streak/multiplier; persist run at Day (resume after tab kill).
- **Out:** new enemy art, Era II content, new defense kinds beyond upgrades.
- **Success test:** Bot with representative builds dies between nights 8–11 for 70% of runs, never wins before 10, never has a night > 1.35× the previous in required DPS; wall not maxed until ≥ night 9; Daniel clears or nearly clears at 12–15 min.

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

---

## 5. Recommended next: M1 — why

- It answers **three** pieces of feedback with one build: Champion "isn't coming through", "waiting for the game to evolve" (first promotion), and gold with nowhere to go.
- It must precede difficulty work: the Champion changes the power curve, so tuning the curve first would be wasted (M2 after M1).
- It is the smallest honest step toward the Era II fantasy (Champion walks out), without the whole map.
- Pacing fix is *tuning* and is safer to do once, after the new power source exists.

### Build brief for the cloud agent — M1: The Champion Rides Out

**Repo:** `pinonium/holdfast`, `main`. **Stack:** Phaser 3 + Vite + TypeScript, 450×800 portrait, touch + mouse. Rules: files ≲ 300 lines, all numbers in `src/tuning.ts`, gray-box art.

**Goal.** Add a Champion unit that fights on the field in front of the wall, levels up, can fall, and can be commanded once. Replace the "Champion" fiction that currently has no body.

**Behavior (spec).**
1. **Arrival:** free at dawn after night 4. Day screen shows a name pick (3 names) and a "Champion arrives" beat. Before then, no Champion exists. Fix `narrative.ts` night 4/5 lines so the story matches.
2. **Body:** `champion.ts`. HP `champion.hp` (start ~40, +level scaling), melee reach, speed ~110 px/s. Gray-box knight (distinct from enemies, with HP bar and Lv badge).
3. **AI (`championAI.ts`):** anchor near the gate; engage nearest enemy within a **leash** (~200 px north of `gateY`), prefer shields and brutes; return to anchor when none. Leash and speed in `tuning.ts`.
4. **Enemy engagement:** enemies within contact range of the Champion stop and strike him (damage per kind in tuning, ~1 hit/s). A max of **3 enemies** can be engaged at once; others pass to the gate. He never makes the wall irrelevant.
5. **Falling:** at 0 HP he is down for the rest of the night. At dawn, **Tend wounds** costs `champion.tendCost × level` gold; if skipped he sits out the next night. First fall is a story beat.
6. **XP and levels 1–8 (`championStats.ts`):** own kill = full XP; wall kills = 25% share. Levels are earned during the night but **picked on the Day screen only** (pick-of-3, no mid-fight pause). Options: Might (+damage), Vigor (+HP, regen), Cleave (hits 2), Banner (nearby defenses fire 12% faster), Bulwark (higher engage cap/taunt), Fury (Rally cooldown −). Targets: Lv 8 around night 11–12.
7. **Rally button (`rallyButton.ts`):** HUD button in the strip below the gate (y > `gateY`, thumb zone). Cooldown ~18 s, 3-second pulse. Champion dashes to the strongest enemy within leash+100 and does a 3× slam with knockback. Never block shooting input.
8. **Day screen:** a Champion panel (level, XP, pending pick, tend button). Existing hero cards stay. Do not remove Take the Bow or the sortie.
9. **HUD/readouts:** run-over card shows three-way kill share (you / wall / Champion by name). `window.holdfast.state()` exposes champion `{hp, level, xp, kills, down, engaged}`.
10. **Mobile:** all tap targets ≥ 44 px; works 390×844 and 450×800.

**Out of scope.** Equipment, multiple heroes, free-roam, permadeath, Era II scenes, curve rebalance, art/silhouettes, score changes, removing sortie, audio, any server.

**Files to read first.** `src/tuning.ts`, `src/eras/wall/{WallScene,enemies,defenses,run,dayScreen,narrative,perks,hud,testHook}.ts`, `scripts/playtest.mjs`, README, this doc.

**Files to create/change.** New: `champion.ts`, `championAI.ts`, `championStats.ts`, `rallyButton.ts`, `championPanel.ts` (Day UI). Change: `enemies.ts` (engage behavior), `WallScene.ts`, `run.ts`, `dayScreen.ts`, `narrative.ts`, `hud.ts`, `testHook.ts`, `tuning.ts`, `playtest.mjs`, `README.md`. Rebuild and commit `dist/` (relative paths).

**Acceptance checks.**
- [ ] `npm run build` clean; `npm run playtest` passes new scenarios.
- [ ] Bot night 5–8: Champion kills > 0, engaged ≤ 3, ≥ 10% of kills; downed at least once by night 9 with a stress build, not on every night.
- [ ] Level-up pick appears only on Day; no modal pause during a night.
- [ ] Tend cost spent from gold; skipping it leaves him out next night.
- [ ] Rally has a cooldown and does not consume the shooting touch.
- [ ] Night 3 wall + Day 4 Champion arrival + night 5 first fight all visible in screenshots (mobile + desktop), saved in `shots/`.
- [ ] No file > 300 lines; all numbers in `tuning.ts`.

**Do not.** Contact anyone, add network calls, change the publish workflow, touch other eras, or remove existing cards/defenses. Publish via the existing GitHub Pages flow once checks pass.

---

## Open questions (non-blocking; I will pick the default unless Daniel objects)
- Champion name: three picks vs. fixed. *Default: pick of 3.*
- Is permanent loss ever acceptable? *Default: not in Era I.*
- Should Take the Bow stay once the Champion exists? *Default: yes through M2, re-evaluate after.*
