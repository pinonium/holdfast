// ALL gameplay numbers live here. Change a value, save, and the dev server reloads.
// Distances are in game pixels (the screen is 450 wide x 800 tall). Times are in seconds.

export const TUNING = {
  // --- The night ---
  nightSeconds: 90, // how long you must hold. Test override: add ?night=5 to the URL.

  // --- Gate ---
  gateHp: 100, // gate health at the start of the night
  gateY: 690, // where the gate line sits (enemies that reach it hurt you)

  // --- Your bow ---
  fireCooldown: 0.24, // seconds between shots (lower = faster shooting)
  arrowSpeed: 1300, // pixels per second
  arrowHitRadius: 6, // extra forgiveness added to enemy size when checking hits
  arrowDamage: 1, // damage per arrow

  // --- Spawning (ramps from start to end over the night) ---
  spawnIntervalStart: 1.2, // seconds between spawns at the start of the night
  spawnIntervalEnd: 0.4, // seconds between spawns in the final moments
  rampCurve: 1.6, // >1 keeps the early night calm and makes the end spike harder
  doubleSpawnChanceEnd: 0.3, // chance a spawn comes as a pair, reached at the end

  // --- Grunts (small fast circles) ---
  gruntRadius: 15,
  gruntHp: 1,
  gruntSpeedStart: 58, // pixels per second early in the night
  gruntSpeedEnd: 92, // pixels per second at the end
  gruntGateDamage: 8, // gate HP lost when one reaches the gate

  // --- Brutes (big slow circles, show up later) ---
  bruteRadius: 26,
  bruteHp: 4,
  bruteSpeed: 38,
  bruteGateDamage: 22,
  bruteChanceStart: 0, // chance a spawn is a brute at the start
  bruteChanceEnd: 0.18, // chance a spawn is a brute at the end
  bruteFirstAt: 0.25, // brutes can't appear before this fraction of the night

  // --- Feel ---
  gateShake: 0.012, // camera shake strength when the gate is hit
  gateShakeMs: 140,
  hitFlashMs: 70, // how long an enemy flashes white when hit
  retryDelayMs: 450, // ignore taps this long after the end screen appears (no accidental retries)
} as const;
