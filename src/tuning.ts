// ALL gameplay numbers live here. Change a value, save, and the dev server reloads.
// Distances are game pixels (screen is 450 wide x 800 tall). Times are seconds.
// Wave lists (what spawns each night) are in src/eras/wall/waves.ts.

export const TUNING = {
  // --- Gate & run ---
  gateHp: 100,
  gateY: 690,
  repairBetweenNights: 12,
  treelineY: 68, // spawn line — pulled back so more field shows north of the gate

  // --- Tap vs charge shooting ---
  tapMaxHold: 0.14, // release faster than this = quick tap (not a held draw)
  fullDrawSec: 0.9, // hold this long for a full-power charged shot
  minTapGap: 0.2, // fire-rate cap for quick taps
  minChargeGap: 0.32, // gap after a charged release
  tapSpread: 0.1, // radians of random spread on quick taps
  tapSpeed: 620,
  chargeSpeed: 1480, // full charge; scales up with draw
  tapRange: 270,
  fullRange: 1250,
  tapDamage: 1,
  chargeMaxDamage: 5, // full draw ~ five quick taps
  chargeMinStrong: 0.72, // from here up, shots break shields
  fullPierce: 2, // extra enemies a full-draw arrow passes through
  arrowHitRadius: 6,

  // --- Enemies (gold = dropped on kill, points = score) ---
  grunt: { gold: 2, radius: 15, hp: 1, speed: 58, gateDamage: 7, points: 10 },
  runner: { gold: 3, radius: 12, hp: 1, speed: 38, gateDamage: 9, points: 20 },
  shield: { gold: 5, radius: 17, hp: 2, speed: 44, gateDamage: 10, points: 25 },
  brute: { gold: 11, radius: 27, hp: 6, speed: 32, gateDamage: 25, points: 60 },
  captain: { gold: 45, radius: 22, hp: 28, speed: 26, gateDamage: 40, points: 150 },
  captainBannerR: 130, // escorts near the Captain march faster
  captainBannerMult: 1.2,
  runnerWindup: 0.55,
  runnerSprintSec: 0.5,
  runnerSprintSpeed: 240,
  runnerWalkSec: 1.4,

  // --- Waves & nights ---
  firstSpawnAt: 0.8,
  breatherSec: 3,
  nightSpeedStep: 0.065,
  nightCountStep: 0.42,
  nightGapStep: 0.07,
  nightHpStep: 0.18,
  // Once all spawns for the night are out, stragglers speed up so the tail does not drag.
  tailBoostMax: 1.75,
  tailRampSec: 9,
  eraClearNight: 10,

  // --- Score ---
  streakPerMult: 4,
  maxMult: 5,
  multiKillBonus: 50,
  nightBonusPerHp: 2,

  // --- Gold & Day shop (tighter sink) ---
  cardCostBase: 45,
  cardCostStep: 28,
  perkCap: 3, // max stacks per hero card

  // --- Hero cards (effects per stack; see src/eras/wall/perks.ts) ---
  quickDrawMult: 0.85,
  piercePlus: 1,
  tapGapMult: 0.88, // Swift Nock: tap fire-rate
  critPer: 0.22,
  critMult: 2,
  masonRepair: 28,
  autoBowReact: 0.38, // Take the Bow: seconds between auto shots

  // --- Defenses (arrays are per level: [lv1, lv2, lv3]) ---
  slotsX: [55, 135, 315, 395],
  slotY: 728,
  laneHalf: 52,
  archer: {
    cost: [55, 70, 88],
    interval: [1.55, 1.22, 0.95],
    range: 470,
    aimSec: 0.22,
    speed: 950,
    damage: 1,
  },
  spikes: {
    cost: [55, 62, 75],
    slow: [0.7, 0.6, 0.5],
    tick: [1.5, 1.2, 0.9],
    top: 520,
    bottom: 640,
  },
  bolt: {
    cost: [82, 72, 95],
    interval: [3.3, 2.7, 2.1],
    damage: [4, 5, 7],
    aimSec: 0.5,
    speed: 1400,
  },

  // --- Era II camp builder (dawns after Night 10) ---
  camp: {
    /** Camp dawn layout (800px tall canvas). */
    mapBuildScale: 0.88,
    nightBuildScale: 1.12,
    ui: { nightBtnY: 772, nightBtnH: 48, trayRowY: 556, trayHintY: 508, palisadeRowY: 648, trayPanelH: 118 },
    plots: {
      // cleared ground north of the gate — tap to build
      base: [
        { x: 98, y: 198 },
        { x: 225, y: 172 },
        { x: 352, y: 198 },
      ] as const,
      phase1: [
        { x: 58, y: 318 },
        { x: 392, y: 318 },
      ] as const,
      phase2: [
        { x: 138, y: 392 },
        { x: 312, y: 392 },
      ] as const,
    },
    phase1Builds: 1, // unlock side plots after the first structure
    phase2Builds: 3, // unlock rear plots
    palisadeMinBuilds: 3, // can ring the hamlet once three buildings stand
    upkeepGold: 5, // per building each camp dawn
    palisadeUpkeep: 8,
    gateRepairGold: 6,
    shelter: { gold: [42, 28], timber: [14, 18], goldPerDawn: [4, 7] },
    lumber: { gold: [34, 22], timber: [0, 10], timberPerDawn: [5, 9] },
    tower: { gold: [58, 48], timber: [16, 14], interval: [1.35, 1.0], damage: [2, 4], range: 420, aimSec: 0.16, boltSpeed: 980 },
    palisadeTimber: 28,
    palisadeGold: 38,
  },

  // --- Champion (hired on the Day screen; fights on the field in front of the wall) ---
  champion: {
    hireCost: 120,
    hireMinNight: 4, // can be hired on the Day before this night (after Night 3 holds)
    tendCost: 18, // Tend wounds at dawn costs this x level; skip it and the Champion rests a night
    idleX: 225, // hold ground facing outward — not the gate anchor
    idleY: 500,
    patrolY: 430, // will stroll this far north when hunting stragglers
    leash: 520, // fights no farther than this north of the gate (the wall's archers cover the rest)
    bodyR: 14,
    moveSpeed: 190,
    reach: 10, // swing reach beyond touching
    damage: 2, // per swing; swings break shields
    swingSec: 0.8,
    dmgPerLevel: 0.25, // every level adds a little swing damage on top of picks
    hp: 40,
    hpPerLevel: 6,
    engageMax: 3, // at most this many enemies stop to fight the Champion; the rest walk past
    engagePad: 6, // contact range beyond touching
    strikeSec: 1, // engaged enemies strike this often
    strike: { grunt: 3, runner: 3, shield: 4, brute: 9, captain: 11 },
    xpOwnPer: 1, // XP per enemy point/10 for own kills (grunt 1, runner 2, shield 2.5, brute 6)
    xpShare: 0.18, // share of that XP from everyone else's kills
    xpBase: 16, // XP for level 2; each level after needs xpGrowth times more
    xpGrowth: 1.35,
    maxLevel: 8,
    // level-up picks (per stack)
    mightPlus: 1, // Might: + swing damage
    swiftMult: 0.85, // Swift: swing interval x this
    vigorPlus: 15, // Vigor: + max HP
    cleaveR: [44, 56, 68], // Cleave: swings also hit enemies this close to the target
    cleaveDmg: 0.5, // ...for this share of the damage
    bannerRange: 150, // Banner: wall defenses within this many px (sideways) fire faster
    bannerMult: [0.88, 0.78, 0.7], // their reload x this
    bulwarkMult: [0.8, 0.65, 0.5], // Bulwark: damage taken x this
    furyMult: [0.8, 0.65, 0.5], // Fury: Rally cooldown x this
    // Rally (button in the strip below the gate)
    rallyCooldown: 18,
    rallyPulse: 3, // seconds the order lasts
    rallyReachPlus: 100, // can chase this far beyond the leash
    rallySpeedMult: 3,
    rallySlams: 3,
    rallySlamGap: 0.22,
    rallySlamR: 60,
    rallySlamMult: 1.5, // slam damage x swing damage
    rallyKnock: 34,
    rallyBtn: { x: 392, y: 772, w: 104, h: 50 }, // bottom-right thumb zone, below the gate
  },

  // --- Feel ---
  gateShake: 0.012,
  gateShakeMs: 140,
  hitFlashMs: 70,
  tapDelayMs: 450,
} as const;

export type EnemyKind = 'grunt' | 'runner' | 'shield' | 'brute' | 'captain';
export type DefenseKind = 'archer' | 'spikes' | 'bolt';