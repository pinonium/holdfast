import Phaser from 'phaser';
import { TUNING } from '../../tuning';

const C = TUNING.champion;

/**
 * Restored from the shipped Champion (4e7ab1a) and re-cut for a fighter in the field:
 * Sharper -> Might, Swift stays, Rally aura -> Banner; Volley / Fire Arrow / Eagle Eye / Take the Bow
 * were ranged picks and are cut (Take the Bow lives on as a hero card).
 */
export type SkillId = 'might' | 'swift' | 'vigor' | 'cleave' | 'banner' | 'bulwark' | 'fury';

/** What the Run remembers about the hired Champion. */
export interface ChampData {
  name: string;
  level: number;
  xp: number;
  pending: number; // level-ups waiting for a pick on the Day screen
  skills: Partial<Record<SkillId, number>>;
  wounded: boolean; // fell last night: tend at dawn, or sit out the next night
  falls: number;
  kills: number;
}

const MAX: Partial<Record<SkillId, number>> = { cleave: 3, banner: 3, bulwark: 3, fury: 3 };

export const NAME_POOL = ['Aldric', 'Bryn', 'Corin', 'Edda', 'Garrick', 'Isolde', 'Maren', 'Osric', 'Rowan', 'Tamsin', 'Wulf', 'Hale'];

/** Three different names to choose from when hiring. */
export function rollNames(): string[] {
  return Phaser.Utils.Array.Shuffle([...NAME_POOL]).slice(0, 3);
}

const pct = (m: number) => Math.round((1 - m) * 100);

/** Card name + text for a pick, given how many the Champion already has. */
export function skillInfo(id: SkillId, have: number): { name: string; text: string } {
  const lv = Math.min(have, 2);
  const plus = have ? ' +' : '';
  switch (id) {
    case 'might':
      return { name: 'Might', text: `+${C.mightPlus} damage\nper swing` };
    case 'swift':
      return { name: 'Swift', text: `Swings ${pct(C.swiftMult)}%\nfaster` };
    case 'vigor':
      return { name: 'Vigor', text: `+${C.vigorPlus} health` };
    case 'cleave':
      return { name: 'Cleave' + plus, text: `Each swing also\nhits foes nearby` };
    case 'banner':
      return { name: 'Banner' + plus, text: `Wall defenders\nnear the Champion\nfire ${pct(C.bannerMult[lv])}% faster` };
    case 'bulwark':
      return { name: 'Bulwark' + plus, text: `Takes ${pct(C.bulwarkMult[lv])}% less\ndamage` };
    case 'fury':
      return { name: 'Fury' + plus, text: `Rally recharges\n${pct(C.furyMult[lv])}% faster` };
  }
}

export function newChamp(name: string): ChampData {
  return { name, level: 1, xp: 0, pending: 0, skills: {}, wounded: false, falls: 0, kills: 0 };
}

/** XP needed to go from `level` to `level + 1`. */
export function xpNeed(level: number): number {
  return Math.round(C.xpBase * Math.pow(C.xpGrowth, level - 1));
}

/** Add XP; returns how many levels were gained (capped at maxLevel). */
export function addXp(c: ChampData, xp: number): number {
  if (c.level >= C.maxLevel) return 0;
  c.xp += xp;
  let gained = 0;
  while (c.level < C.maxLevel && c.xp >= xpNeed(c.level)) {
    c.xp -= xpNeed(c.level);
    c.level++;
    c.pending++;
    gained++;
  }
  if (c.level >= C.maxLevel) c.xp = 0;
  return gained;
}

/** Three different picks; capped skills drop out. */
export function rollSkills(c: ChampData): SkillId[] {
  const all: SkillId[] = ['might', 'swift', 'vigor', 'cleave', 'banner', 'bulwark', 'fury'];
  const open = all.filter((id) => (c.skills[id] ?? 0) < (MAX[id] ?? Infinity));
  return Phaser.Utils.Array.Shuffle(open).slice(0, 3);
}

export function tendCost(c: ChampData): number {
  return C.tendCost * c.level;
}

/** Champion numbers after picks. */
export interface ChampStats {
  damage: number;
  swing: number; // seconds between swings
  maxHp: number;
  cleave: number; // 0 = none, else level 1..3
  banner: number;
  hurt: number; // damage taken multiplier
  rallyCd: number;
}

export function champStats(c: ChampData): ChampStats {
  const s = c.skills;
  const lv = (n: number | undefined) => Math.min(3, n ?? 0);
  return {
    damage: C.damage + C.mightPlus * (s.might ?? 0) + C.dmgPerLevel * (c.level - 1),
    swing: C.swingSec * Math.pow(C.swiftMult, s.swift ?? 0),
    maxHp: C.hp + C.hpPerLevel * (c.level - 1) + C.vigorPlus * (s.vigor ?? 0),
    cleave: lv(s.cleave),
    banner: lv(s.banner),
    hurt: s.bulwark ? C.bulwarkMult[lv(s.bulwark) - 1] : 1,
    rallyCd: C.rallyCooldown * (s.fury ? C.furyMult[lv(s.fury) - 1] : 1),
  };
}
