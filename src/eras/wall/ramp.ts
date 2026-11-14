import { TUNING } from '../../tuning';

/** Night progress 0..1 bent by rampCurve, so difficulty spikes toward the end. */
export function rampT(progress: number): number {
  return Math.pow(Math.min(1, Math.max(0, progress)), TUNING.rampCurve);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
