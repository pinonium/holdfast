import { TUNING, type EnemyKind } from '../../tuning';

/** A wave: how many of each kind, and seconds between spawns. */
export interface Wave {
  mix: Partial<Record<EnemyKind, number>>;
  gap: number;
}

// Hand-authored nights. Each night starts at least as hard as the last one ended.
// Night 1 teaches grunts, then runners, then previews shields; night 2 leans on shields; night 3 adds brutes.
const NIGHTS: Wave[][] = [
  [
    { mix: { grunt: 6 }, gap: 0.75 },
    { mix: { grunt: 6, runner: 3 }, gap: 0.65 },
    { mix: { grunt: 9, runner: 5, shield: 2 }, gap: 0.5 },
  ],
  [
    { mix: { grunt: 7, shield: 1 }, gap: 0.62 },
    { mix: { grunt: 6, runner: 4, shield: 2 }, gap: 0.58 },
    { mix: { grunt: 9, runner: 5, shield: 3 }, gap: 0.48 },
  ],
  [
    { mix: { grunt: 8, runner: 3, shield: 2 }, gap: 0.5 },
    { mix: { grunt: 6, shield: 3, brute: 1 }, gap: 0.55 },
    { mix: { grunt: 8, runner: 6, shield: 2 }, gap: 0.42 },
    { mix: { grunt: 10, runner: 5, shield: 3, brute: 2 }, gap: 0.42 },
  ],
];

/** Waves for night n (1-based). Past the authored nights, the last one keeps scaling up. */
export function wavesForNight(n: number): Wave[] {
  const base = NIGHTS[Math.min(n, NIGHTS.length) - 1];
  const extra = Math.max(0, n - NIGHTS.length);
  const countMult = 1 + TUNING.nightCountStep * extra;
  const gapMult = Math.max(0.4, 1 - TUNING.nightGapStep * extra);
  return base.map((w) => ({
    gap: w.gap * gapMult,
    mix: Object.fromEntries(Object.entries(w.mix).map(([k, v]) => [k, Math.round((v ?? 0) * countMult)])),
  }));
}

export function waveCount(w: Wave): number {
  return Object.values(w.mix).reduce((a, b) => a + (b ?? 0), 0);
}

/** Seconds from the start of a wave until its last spawn. */
export function waveDuration(w: Wave): number {
  return Math.max(0, waveCount(w) - 1) * w.gap;
}

/** Enemy speed multiplier for night n. */
export function nightSpeed(n: number): number {
  return 1 + TUNING.nightSpeedStep * (n - 1);
}

/** Enemy HP multiplier for night n (only grows past the authored nights). */
export function nightHp(n: number): number {
  return 1 + TUNING.nightHpStep * Math.max(0, n - NIGHTS.length);
}
