import type { Run } from './run';

/**
 * How strong the keep is: defense levels + Champion level + hero cards.
 * Restored from the shipped build. Its power-scaled enemy health (enemyHp) is deliberately NOT
 * restored: it would silently overwrite the hand-made waves and pacing; M2 owns the curve.
 * Kept as a readout (test hook / playtests) so M2 can tune against it.
 */
export function power(run: Run): number {
  const defense = run.slots.reduce((a, b) => a + (b ? b.level + 1 : 0), 0);
  const champ = run.champ ? run.champ.level : 0;
  const cards = Object.values(run.perks).reduce((a, b) => a + (b ?? 0), 0);
  return defense + champ + cards;
}
