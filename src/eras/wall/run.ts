import { TUNING, type DefenseKind } from '../../tuning';
import { load, save } from '../../core/store';
import { heroStats, type HeroStats, type Perks, type PerkId } from './perks';

const BEST_KEY = 'holdfast.best';

export interface Best {
  night: number; // furthest night reached in one run
  score: number;
}

export interface Built {
  kind: DefenseKind;
  level: number; // 0-based index into the tuning arrays
}

export type Owner = 'hero' | 'defense';

/** One run = a chain of nights. Gate HP, gold, cards, defenses and score carry over. */
export class Run {
  night = 1;
  hp: number = TUNING.gateHp;
  score = 0;
  gold = 0;
  streak = 0;
  bestStreak = 0;
  perks: Perks = {};
  slots: (Built | null)[] = TUNING.slotsX.map(() => null);
  kills: Record<Owner, number> = { hero: 0, defense: 0 };
  nightKills: Record<Owner, number> = { hero: 0, defense: 0 };
  hero: HeroStats = heroStats({});

  get mult(): number {
    return Math.min(TUNING.maxMult, 1 + Math.floor(this.streak / TUNING.streakPerMult));
  }

  get nightsHeld(): number {
    return this.night - 1;
  }

  /** Share of all kills made by defenses, 0..100. */
  get defenseShare(): number {
    const t = this.kills.hero + this.kills.defense;
    return t ? Math.round((100 * this.kills.defense) / t) : 0;
  }

  addPerk(id: PerkId): void {
    if (id === 'mason') this.hp = Math.min(TUNING.gateHp, this.hp + TUNING.masonRepair);
    else this.perks[id] = (this.perks[id] ?? 0) + 1;
    this.hero = heroStats(this.perks);
  }

  /** Hero arrow landed. Returns points added. */
  hit(points: number): number {
    this.streak++;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    const p = points * this.mult;
    this.score += p;
    return p;
  }

  kill(owner: Owner, gold: number): void {
    this.kills[owner]++;
    this.nightKills[owner]++;
    this.gold += gold;
  }

  /** Defense kills score base points (no streak multiplier). */
  defensePoints(points: number): void {
    this.score += points;
  }

  multiKill(kills: number): number {
    const p = TUNING.multiKillBonus * (kills - 1) * this.mult;
    this.score += p;
    return p;
  }

  breakStreak(): void {
    this.streak = 0;
  }

  /** Night survived: bonus for gate HP left, then a small repair. Returns the bonus. */
  holdNight(): number {
    const bonus = Math.max(0, Math.round(this.hp)) * TUNING.nightBonusPerHp;
    this.score += bonus;
    this.night++;
    this.hp = Math.min(TUNING.gateHp, this.hp + TUNING.repairBetweenNights);
    return bonus;
  }

  startNight(): void {
    this.nightKills = { hero: 0, defense: 0 };
  }

  /** Save if this run beat the record. Returns the record before this run. */
  saveBest(): { previous: Best; isNew: boolean } {
    const previous = loadBest();
    const isNew = this.night > previous.night || (this.night === previous.night && this.score > previous.score);
    if (isNew) save(BEST_KEY, { night: this.night, score: this.score });
    return { previous, isNew };
  }
}

export function loadBest(): Best {
  return load<Best>(BEST_KEY, { night: 0, score: 0 });
}
