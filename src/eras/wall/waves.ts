import { TUNING, type EnemyKind } from '../../tuning';

export interface Wave {
  mix: Partial<Record<EnemyKind, number>>;
  gap: number;
}

const NIGHTS: Wave[][] = [
  [
    { mix: { grunt: 5 }, gap: 0.8 },
    { mix: { grunt: 6, runner: 2 }, gap: 0.7 },
    { mix: { grunt: 7, runner: 3, shield: 1 }, gap: 0.58 },
  ],
  [
    { mix: { grunt: 7, shield: 1 }, gap: 0.65 },
    { mix: { grunt: 6, runner: 4, shield: 2 }, gap: 0.58 },
    { mix: { grunt: 8, runner: 4, shield: 2 }, gap: 0.5 },
  ],
  [
    { mix: { grunt: 7, runner: 3, shield: 2 }, gap: 0.52 },
    { mix: { grunt: 6, shield: 3, brute: 1 }, gap: 0.5 },
    { mix: { grunt: 8, runner: 5, shield: 2 }, gap: 0.45 },
    { mix: { grunt: 9, runner: 4, shield: 3, brute: 1 }, gap: 0.44 },
  ],
  [
    { mix: { grunt: 8, runner: 4, shield: 2 }, gap: 0.5 },
    { mix: { grunt: 7, shield: 3, brute: 1 }, gap: 0.48 },
    { mix: { grunt: 9, runner: 5, shield: 3 }, gap: 0.44 },
    { mix: { grunt: 10, runner: 5, shield: 3, brute: 2 }, gap: 0.42 },
  ],
  [
    { mix: { grunt: 8, runner: 5, shield: 3 }, gap: 0.48 },
    { mix: { grunt: 7, shield: 4, brute: 2 }, gap: 0.46 },
    { mix: { grunt: 9, runner: 6, shield: 3, brute: 2 }, gap: 0.42 },
    { mix: { grunt: 11, runner: 6, shield: 4, brute: 2 }, gap: 0.4 },
  ],
  [
    { mix: { grunt: 9, runner: 5, shield: 3, brute: 1 }, gap: 0.46 },
    { mix: { grunt: 8, shield: 4, brute: 2 }, gap: 0.44 },
    { mix: { grunt: 10, runner: 6, shield: 4, brute: 2 }, gap: 0.4 },
    { mix: { grunt: 11, runner: 6, shield: 4, brute: 3 }, gap: 0.38 },
  ],
  [
    { mix: { grunt: 10, runner: 6, shield: 4, brute: 2 }, gap: 0.44 },
    { mix: { grunt: 9, shield: 5, brute: 2 }, gap: 0.42 },
    { mix: { grunt: 11, runner: 7, shield: 4, brute: 3 }, gap: 0.38 },
    { mix: { grunt: 6, shield: 3, brute: 4, captain: 1 }, gap: 1.1 },
  ],
];

/** Authored Night 10 finale — Captain with escorts; slower gaps so the beat reads. */
const CAPTAIN_NIGHT: Wave[] = [
  { mix: { grunt: 6, runner: 3 }, gap: 0.55 },
  { mix: { grunt: 5, shield: 2, brute: 1 }, gap: 0.5 },
  { mix: { shield: 3, brute: 2, captain: 1 }, gap: 0.85 },
  { mix: { grunt: 6, shield: 2 }, gap: 0.5 },
  { mix: { brute: 3 }, gap: 1.0 },
];

export function wavesForNight(n: number): Wave[] {
  if (n === TUNING.eraClearNight) return CAPTAIN_NIGHT;
  const base = NIGHTS[Math.min(n, NIGHTS.length) - 1];
  const extra = Math.max(0, n - NIGHTS.length);
  const countMult = 1 + TUNING.nightCountStep * extra * 0.85;
  const gapMult = Math.max(0.36, 1 - TUNING.nightGapStep * extra);
  return base.map((w) => ({
    gap: w.gap * gapMult,
    mix: Object.fromEntries(Object.entries(w.mix).map(([k, v]) => [k, Math.round((v ?? 0) * countMult)])),
  }));
}

export function waveCount(w: Wave): number {
  return Object.values(w.mix).reduce((a, b) => a + (b ?? 0), 0);
}

export function waveDuration(w: Wave): number {
  return Math.max(0, waveCount(w) - 1) * w.gap;
}

export function nightSpeed(n: number): number {
  return 1 + TUNING.nightSpeedStep * (n - 1) * (n >= TUNING.eraClearNight ? 0.85 : 1);
}

export function nightHp(n: number): number {
  const extra = Math.max(0, n - 4);
  return 1 + TUNING.nightHpStep * extra;
}