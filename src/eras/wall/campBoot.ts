import { TUNING } from '../../tuning';
import { urlNumber } from '../../core/screen';
import type { Run } from './run';
import { newCamp } from './campState';
import type { DaySummary } from './dayScreen';

/** `?camp=1` jumps straight to the first Era II camp dawn for playtests. */
export function applyCampDebug(run: Run): boolean {
  if (!urlNumber('camp')) return false;
  run.night = Math.max(run.night, 11);
  run.eraCleared = true;
  run.outpostSecured = true;
  run.gold = Math.max(run.gold, urlNumber('gold') ?? 420);
  run.timber = Math.max(run.timber, urlNumber('timber') ?? 30);
  if (!run.camp || run.camp.plots.length === 0) run.camp = newCamp();
  return true;
}

export function campDebugDaySummary(run: Run): DaySummary {
  return {
    heldNight: TUNING.eraClearNight,
    bonus: 0,
    heroKills: 0,
    defenseKills: 0,
    champKills: run.champ ? 0 : undefined,
    champName: run.champ?.name,
  };
}