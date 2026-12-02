import Phaser from 'phaser';
import { TUNING } from '../../tuning';

export type PerkId = 'quick' | 'autobow' | 'pierce' | 'swift' | 'crit' | 'mason';

/** Hero upgrade cards offered on the Day screen. */
export const PERKS: Record<PerkId, { name: string; text: string; tag: string }> = {
  quick: { name: 'Quick Draw', text: 'Full draw\n15% faster', tag: 'DRAW' },
  autobow: { name: 'Take the Bow', text: 'A squire takes\nthe bow for you', tag: 'BOW' },
  pierce: { name: 'Piercer', text: `Full draws pierce\n+${TUNING.piercePlus} more`, tag: 'PIERCE' },
  swift: { name: 'Swift Nock', text: 'Quick taps\nfire faster', tag: 'SWIFT' },
  crit: { name: 'Deadeye', text: `Full draws: +${TUNING.critPer * 100}%\ncrit (x${TUNING.critMult} dmg)`, tag: 'CRIT' },
  mason: { name: 'Mason', text: `Repair gate\n+${TUNING.masonRepair} now`, tag: '' },
};

export type Perks = Partial<Record<PerkId, number>>;

export interface HeroStats {
  fullDrawSec: number;
  fullPierce: number;
  critChance: number;
  minTapGap: number;
  autoBow: number; // stacks of Take the Bow
}

export function heroStats(p: Perks): HeroStats {
  const swift = Math.min(TUNING.perkCap, p.swift ?? 0);
  const quick = Math.min(TUNING.perkCap, p.quick ?? 0);
  const pierce = Math.min(TUNING.perkCap, p.pierce ?? 0);
  const crit = Math.min(TUNING.perkCap, p.crit ?? 0);
  const autoBow = Math.min(TUNING.perkCap, p.autobow ?? 0);
  return {
    fullDrawSec: TUNING.fullDrawSec * Math.pow(TUNING.quickDrawMult, quick),
    fullPierce: TUNING.fullPierce + TUNING.piercePlus * pierce,
    critChance: Math.min(0.75, TUNING.critPer * crit),
    minTapGap: TUNING.minTapGap * Math.pow(TUNING.tapGapMult, swift),
    autoBow,
  };
}

/** Three different random cards. Mason only when the gate is hurt; respect perk cap. */
export function rollOffers(gateHurt: boolean, perks: Perks): PerkId[] {
  const pool = (Object.keys(PERKS) as PerkId[]).filter((id) => {
    if (id === 'mason') return gateHurt;
    if (PERKS[id].tag && (perks[id] ?? 0) >= TUNING.perkCap) return false;
    return true;
  });
  return Phaser.Utils.Array.Shuffle(pool.length ? pool : (['quick'] as PerkId[])).slice(0, 3);
}

export function perkLabel(p: Perks): string {
  return (Object.keys(p) as PerkId[])
    .filter((id) => PERKS[id].tag && p[id])
    .map((id) => `${PERKS[id].tag} ${p[id]}`)
    .join('  ');
}