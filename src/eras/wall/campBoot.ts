import { TUNING } from '../../tuning';
import { urlNumber, urlFlag } from '../../core/screen';
import type { Run } from './run';
import { newCamp, seedMatureHamlet } from './campState';
import type { DaySummary } from './dayScreen';

/** `?camp=1` jumps straight to the first Era II camp dawn for playtests. */
export function applyCampDebug(run: Run): boolean {
  if (!urlNumber('camp') && !urlFlag('campgrown')) return false;
  if (urlFlag('campgrown')) {
    run.night = Math.max(run.night, 13);
    run.eraCleared = true;
    run.outpostSecured = true;
    run.gold = Math.max(run.gold, urlNumber('gold') ?? 900);
    run.timber = Math.max(run.timber, urlNumber('timber') ?? 60);
    const camp = newCamp();
    seedMatureHamlet(camp);
    run.camp = camp;
    return true;
  }
  run.night = Math.max(run.night, 11);
  run.eraCleared = true;
  run.outpostSecured = true;
  run.gold = Math.max(run.gold, urlNumber('gold') ?? 420);
  run.timber = Math.max(run.timber, urlNumber('timber') ?? 30);
  if (!run.camp || run.camp.plots.length === 0) run.camp = newCamp();
  return true;
}

export function campDebugDaySummary(run: Run): DaySummary {
  const heldNight = urlFlag('campgrown') ? run.night - 1 : TUNING.eraClearNight;
  return {
    heldNight,
    bonus: 0,
    heroKills: 0,
    defenseKills: 0,
    champKills: run.champ ? 0 : undefined,
    champName: run.champ?.name,
  };
}