import Phaser from 'phaser';
import { TUNING } from '../../tuning';

export type PerkId = 'quick' | 'quiver' | 'pierce' | 'steady' | 'crit' | 'mason';

/** Hero upgrade cards offered on the Day screen. */
export const PERKS: Record<PerkId, { name: string; text: string; tag: string }> = {
  quick: { name: 'Quick Draw', text: 'Full draw\n20% faster', tag: 'DRAW' },
  quiver: { name: 'Deep Quiver', text: `+${TUNING.quiverPlus} arrows`, tag: 'QUIV' },
  pierce: { name: 'Piercer', text: `Full draws pierce\n+${TUNING.piercePlus} more`, tag: 'PIERCE' },
  steady: { name: 'Steady Hands', text: 'Reload sweet\nspot wider', tag: 'STEADY' },
  crit: { name: 'Deadeye', text: `Full draws: +${TUNING.critPer * 100}%\ncrit (x${TUNING.critMult} dmg)`, tag: 'CRIT' },
  mason: { name: 'Mason', text: `Repair gate\n+${TUNING.masonRepair} now`, tag: '' },
};

export type Perks = Partial<Record<PerkId, number>>;

/** Hero numbers after cards are applied. Everything the bow and quiver read comes from here. */
export interface HeroStats {
  fullDrawSec: number;
  quiverSize: number;
  fullPierce: number;
  sweetStart: number;
  sweetEnd: number;
  critChance: number;
}

export function heroStats(p: Perks): HeroStats {
  const mid = (TUNING.sweetStart + TUNING.sweetEnd) / 2;
  const half = ((TUNING.sweetEnd - TUNING.sweetStart) / 2) * (1 + TUNING.sweetPlus * (p.steady ?? 0));
  return {
    fullDrawSec: TUNING.fullDrawSec * Math.pow(TUNING.quickDrawMult, p.quick ?? 0),
    quiverSize: TUNING.quiverSize + TUNING.quiverPlus * (p.quiver ?? 0),
    fullPierce: TUNING.fullPierce + TUNING.piercePlus * (p.pierce ?? 0),
    sweetStart: Math.max(0.2, mid - half),
    sweetEnd: Math.min(0.95, mid + half),
    critChance: Math.min(0.75, TUNING.critPer * (p.crit ?? 0)),
  };
}

/** Three different random cards. Mason only shows up when the gate is hurt. */
export function rollOffers(gateHurt: boolean): PerkId[] {
  const pool = (Object.keys(PERKS) as PerkId[]).filter((id) => id !== 'mason' || gateHurt);
  return Phaser.Utils.Array.Shuffle(pool).slice(0, 3);
}

/** Short label of owned cards for the HUD, e.g. "DRAW 2  PIERCE 1". */
export function perkLabel(p: Perks): string {
  return (Object.keys(p) as PerkId[])
    .filter((id) => PERKS[id].tag && p[id])
    .map((id) => `${PERKS[id].tag} ${p[id]}`)
    .join('  ');
}
