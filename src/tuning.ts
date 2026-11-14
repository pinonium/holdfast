// ALL gameplay numbers live here. Change a value, save, and the dev server reloads.
// Distances are game pixels (screen is 450 wide x 800 tall). Times are seconds.
// Wave lists (what spawns each night) are in src/eras/wall/waves.ts.

export const TUNING = {
  // --- Gate & run ---
  gateHp: 100, // gate health at the start of a run (damage carries over between nights)
  gateY: 690, // the gate line; enemies that reach it hurt you
  repairBetweenNights: 15, // gate HP restored after each night held

  // --- Drawing the bow (hold to draw, release to fire) ---
  fullDrawSec: 0.5, // hold this long for a full-power shot
  minShotGap: 0.12, // smallest time between shots
  weakSpeed: 650, // arrow speed for a quick tap
  fullSpeed: 1500, // arrow speed at full draw
  weakRange: 330, // a quick tap's arrow drops after this distance
  fullRange: 1200, // full draw flies off screen
  weakDamage: 1, // damage of any shot below full draw
  fullDamage: 2, // damage of a full-draw shot
  fullPierce: 2, // extra enemies a full-draw arrow passes through (2 = up to 3 hits)
  arrowHitRadius: 5, // extra forgiveness added to enemy size for hits

  // --- Quiver & active reload ---
  quiverSize: 6, // arrows per quiver
  reloadSec: 1.3, // normal reload (just wait)
  sweetStart: 0.55, // sweet spot start, as a fraction of the reload bar
  sweetEnd: 0.72, // sweet spot end
  jamSec: 1.6, // extra wait if you tap outside the sweet spot
  hotPierce: 1, // bonus pierce on every arrow of a "hot" quiver (sweet-spot reward)
  // hot arrows also always break shields and count as full draw

  // --- Enemies ---
  grunt: { radius: 15, hp: 1, speed: 58, gateDamage: 7, points: 10 },
  runner: { radius: 12, hp: 1, speed: 38, gateDamage: 9, points: 20 },
  shield: { radius: 17, hp: 2, speed: 44, gateDamage: 10, points: 25 }, // blocks anything but full draw / hot arrows
  brute: { radius: 27, hp: 6, speed: 32, gateDamage: 25, points: 60 },
  runnerWindup: 0.55, // runner freezes and blinks this long before a sprint (the tell)
  runnerSprintSec: 0.5, // sprint duration
  runnerSprintSpeed: 240, // pixels per second during a sprint
  runnerWalkSec: 1.4, // time walking between sprints

  // --- Waves & nights ---
  firstSpawnAt: 0.8, // seconds after tapping start before the first enemy appears
  breatherSec: 3, // pause between waves
  nightSpeedStep: 0.07, // each night, enemies get this much faster (0.07 = +7%)
  nightCountStep: 0.25, // each night past the authored ones adds this share of enemies
  nightGapStep: 0.06, // each night past the authored ones spawns this much tighter

  // --- Score ---
  streakPerMult: 4, // hits in a row needed for each +1 multiplier
  maxMult: 5,
  multiKillBonus: 50, // per extra enemy killed by one arrow (x multiplier)
  nightBonusPerHp: 2, // night-held bonus per gate HP left

  // --- Feel ---
  gateShake: 0.012,
  gateShakeMs: 140,
  hitFlashMs: 70,
  tapDelayMs: 450, // ignore taps this long after a card appears (no accidental skips)
} as const;

export type EnemyKind = 'grunt' | 'runner' | 'shield' | 'brute';
