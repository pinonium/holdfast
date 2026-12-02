import { TUNING, type DefenseKind } from '../../tuning';
import { load, save } from '../../core/store';
import { heroStats, type HeroStats, type Perks, type PerkId } from './perks';
import { addXp, newChamp, tendCost, type ChampData } from './championStats';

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

export type Owner = 'hero' | 'defense' | 'champion';

export class Run {
  night = 1;
  hp: number = TUNING.gateHp;
  score = 0;
  gold = 0;
  streak = 0;
  bestStreak = 0;
  perks: Perks = {};
  slots: (Built | null)[] = TUNING.slotsX.map(() => null);
  kills: Record<Owner, number> = { hero: 0, defense: 0, champion: 0 };
  nightKills: Record<Owner, number> = { hero: 0, defense: 0, champion: 0 };
  champ: ChampData | null = null;
  champFellTonight = false;
  champRested = false; // sat out the night that just ended
  hero: HeroStats = heroStats({});
  timber = 0;
  sortieDone = false;

  get mult(): number {
    return Math.min(TUNING.maxMult, 1 + Math.floor(this.streak / TUNING.streakPerMult));
  }

  get nightsHeld(): number {
    return this.night - 1;
  }

  /** Share of all kills per owner, 0..100 each. */
  get killShare(): Record<Owner, number> {
    const k = this.kills;
    const t = Math.max(1, k.hero + k.defense + k.champion);
    const p = (n: number) => Math.round((100 * n) / t);
    return { hero: p(k.hero), defense: p(k.defense), champion: p(k.champion) };
  }

  /** The Champion can be hired on the Day before this night or later. */
  get canHireChamp(): boolean {
    return !this.champ && this.night >= TUNING.champion.hireMinNight;
  }

  hireChamp(name: string): boolean {
    if (!this.canHireChamp || this.gold < TUNING.champion.hireCost) return false;
    this.gold -= TUNING.champion.hireCost;
    this.champ = newChamp(name);
    return true;
  }

  /** Tend the fallen Champion's wounds at dawn so it rides out tonight. */
  tendChamp(): boolean {
    const c = this.champ;
    if (!c || !c.wounded || this.gold < tendCost(c)) return false;
    this.gold -= tendCost(c);
    c.wounded = false;
    return true;
  }

  /** Is the Champion on the field tonight? (Wounded and untended = rests in the keep.) */
  get champFights(): boolean {
    return !!this.champ && !this.champ.wounded;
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

  /** A kill: count it, bank the gold, feed the Champion XP. Returns Champion levels gained. */
  kill(owner: Owner, gold: number, points: number): number {
    this.kills[owner]++;
    this.nightKills[owner]++;
    this.gold += gold;
    if (!this.champ) return 0;
    if (owner === 'champion') this.champ.kills++;
    const c = TUNING.champion;
    const xp = (points / 10) * c.xpOwnPer * (owner === 'champion' ? 1 : c.xpShare);
    return addXp(this.champ, xp);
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
    this.settleChamp();
    const bonus = Math.max(0, Math.round(this.hp)) * TUNING.nightBonusPerHp;
    this.score += bonus;
    this.night++;
    this.hp = Math.min(TUNING.gateHp, this.hp + TUNING.repairBetweenNights);
    return bonus;
  }

  startNight(): void {
    this.nightKills = { hero: 0, defense: 0, champion: 0 };
    this.champFellTonight = false;
    this.champRested = false;
  }

  /** Dawn bookkeeping: a fall wounds the Champion; a night of rest heals it for free. */
  private settleChamp(): void {
    const c = this.champ;
    if (!c) return;
    if (c.wounded) {
      c.wounded = false;
      this.champRested = true;
    } else if (this.champFellTonight) {
      c.wounded = true;
      c.falls++;
    }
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
    return `${this.champ?.name ?? 'Your scouts'} clear${this.champ ? 's' : ''} the forest edge — +${haul} timber. Era II: The Clearing — soon.`;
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