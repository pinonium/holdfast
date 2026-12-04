import { TUNING, type DefenseKind } from '../../tuning';
import { load, save } from '../../core/store';
import { heroStats, type HeroStats, type Perks, type PerkId } from './perks';
import { addXp, newChamp, tendCost, type ChampData } from './championStats';
import { newCamp, type CampData } from './campState';

const BEST_KEY = 'holdfast.best';
const TIMBER_KEY = 'holdfast.timber';
const RUN_KEY = 'holdfast.run';

export interface Best {
  night: number;
  score: number;
}

export interface Built {
  kind: DefenseKind;
  level: number;
}

export type Owner = 'hero' | 'defense' | 'champion';

export interface RunSnapshot {
  night: number;
  hp: number;
  score: number;
  gold: number;
  perks: Perks;
  slots: (Built | null)[];
  champ: ChampData | null;
  timber: number;
  eraCleared: boolean;
  outpostSecured: boolean;
  champHireSceneSeen: boolean;
  camp: CampData | null;
}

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
  champRested = false;
  hero: HeroStats = heroStats({});
  timber = 0;
  eraCleared = false;
  outpostSecured = false;
  champHireSceneSeen = false;
  camp: CampData | null = null;
  lastGateHpBeforeRepair: number = TUNING.gateHp;

  static resume(): Run | null {
    const snap = load<RunSnapshot | null>(RUN_KEY, null);
    if (!snap?.night) return null;
    const run = new Run();
    Object.assign(run, snap);
    run.hero = heroStats(run.perks);
    run.nightKills = { hero: 0, defense: 0, champion: 0 };
    if (run.eraCleared && !run.camp) run.camp = newCamp();
    return run;
  }

  persist(): void {
    const snap: RunSnapshot = {
      night: this.night,
      hp: this.hp,
      score: this.score,
      gold: this.gold,
      perks: this.perks,
      slots: this.slots,
      champ: this.champ,
      timber: this.timber,
      eraCleared: this.eraCleared,
      outpostSecured: this.outpostSecured,
      champHireSceneSeen: this.champHireSceneSeen,
      camp: this.camp,
    };
    save(RUN_KEY, snap);
  }

  static clearResume(): void {
    save(RUN_KEY, null);
  }

  get mult(): number {
    return Math.min(TUNING.maxMult, 1 + Math.floor(this.streak / TUNING.streakPerMult));
  }

  get nightsHeld(): number {
    return this.night - 1;
  }

  get killShare(): Record<Owner, number> {
    const k = this.kills;
    const t = Math.max(1, k.hero + k.defense + k.champion);
    const p = (n: number) => Math.round((100 * n) / t);
    return { hero: p(k.hero), defense: p(k.defense), champion: p(k.champion) };
  }

  get canHireChamp(): boolean {
    return !this.champ && this.night >= TUNING.champion.hireMinNight;
  }

  hireChamp(name: string): boolean {
    if (!this.canHireChamp || this.gold < TUNING.champion.hireCost) return false;
    this.gold -= TUNING.champion.hireCost;
    this.champ = newChamp(name);
    return true;
  }

  tendChamp(): boolean {
    const c = this.champ;
    if (!c || !c.wounded || this.gold < tendCost(c)) return false;
    this.gold -= tendCost(c);
    c.wounded = false;
    return true;
  }

  get champFights(): boolean {
    return !!this.champ && !this.champ.wounded;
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

  usesCampDay(): boolean {
    return this.eraCleared;
  }

  holdNight(): number {
    this.settleChamp();
    const heldNight = this.night;
    if (heldNight === TUNING.eraClearNight) {
      this.eraCleared = true;
      this.outpostSecured = true;
      if (!this.camp) this.camp = newCamp();
    }
    this.lastGateHpBeforeRepair = this.hp;
    const bonus = Math.max(0, Math.round(this.hp)) * TUNING.nightBonusPerHp;
    this.score += bonus;
    this.night++;
    this.hp = Math.min(TUNING.gateHp, this.hp + TUNING.repairBetweenNights);
    this.persist();
    return bonus;
  }

  startNight(): void {
    this.nightKills = { hero: 0, defense: 0, champion: 0 };
    this.champFellTonight = false;
    this.champRested = false;
  }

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

  /** Starting timber after graduation — enough to raise one shelter. */
  seedCampTimber(): void {
    if (!this.camp) return;
    if (this.camp.dawns === 0 && this.timber < 12) this.timber = 12;
    save(TIMBER_KEY, this.timber);
  }

  canPushCamp(): boolean {
    return false;
  }

  doCampPush(): string {
    return '';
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