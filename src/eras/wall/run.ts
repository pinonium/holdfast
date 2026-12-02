import { TUNING, type DefenseKind } from '../../tuning';
import { load, save } from '../../core/store';
import { heroStats, type HeroStats, type Perks, type PerkId } from './perks';

const BEST_KEY = 'holdfast.best';
const TIMBER_KEY = 'holdfast.timber';

export interface Best {
  night: number;
  score: number;
}

export interface Built {
  kind: DefenseKind;
  level: number;
}

export type Owner = 'hero' | 'defense';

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
  timber = 0;
  sortieDone = false;

  get mult(): number {
    return Math.min(TUNING.maxMult, 1 + Math.floor(this.streak / TUNING.streakPerMult));
  }

  get nightsHeld(): number {
    return this.night - 1;
  }

  get defenseShare(): number {
    const t = this.kills.hero + this.kills.defense;
    return t ? Math.round((100 * this.kills.defense) / t) : 0;
  }

  get automated(): boolean {
    const built = this.slots.filter(Boolean) as Built[];
    if (built.length < TUNING.sortieMinSlots) return false;
    return built.every((b) => b.level >= TUNING.sortieMinLevel);
  }

  addPerk(id: PerkId): void {
    if (id === 'mason') {
      this.hp = Math.min(TUNING.gateHp, this.hp + TUNING.masonRepair);
      return;
    }
    const cur = this.perks[id] ?? 0;
    if (cur >= TUNING.perkCap) return;
    this.perks[id] = cur + 1;
    this.hero = heroStats(this.perks);
  }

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

  canSortie(): boolean {
    return (
      !this.sortieDone &&
      this.night >= TUNING.sortieMinNight &&
      this.automated &&
      this.gold >= TUNING.sortieGoldCost
    );
  }

  doSortie(): string {
    if (!this.canSortie()) return '';
    this.gold -= TUNING.sortieGoldCost;
    this.sortieDone = true;
    const haul = TUNING.sortieTimber + (this.night >= 10 ? 4 : 0);
    this.timber += haul;
    save(TIMBER_KEY, this.timber);
    return `Champion clears the forest edge — +${haul} timber. Era II: The Clearing — soon.`;
  }

  saveBest(): { previous: Best; isNew: boolean } {
    const previous = loadBest();
    const isNew = this.night > previous.night || (this.night === previous.night && this.score > previous.score);
    if (isNew) save(BEST_KEY, { night: this.night, score: this.score });
    return { previous, isNew };
  }

  static timberSaved(): number {
    return load<number>(TIMBER_KEY, 0);
  }
}

export function loadBest(): Best {
  return load<Best>(BEST_KEY, { night: 0, score: 0 });
}