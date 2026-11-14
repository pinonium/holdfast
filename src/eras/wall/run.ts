import { TUNING } from '../../tuning';
import { load, save } from '../../core/store';

const BEST_KEY = 'holdfast.best';

export interface Best {
  night: number; // furthest night reached in one run
  score: number;
}

/** One run = a chain of nights. Gate HP and score carry over between nights. */
export class Run {
  night = 1;
  hp: number = TUNING.gateHp;
  score = 0;
  streak = 0;
  bestStreak = 0;

  get mult(): number {
    return Math.min(TUNING.maxMult, 1 + Math.floor(this.streak / TUNING.streakPerMult));
  }

  get nightsHeld(): number {
    return this.night - 1;
  }

  /** Arrow landed on something. Returns the points added. */
  hit(points: number): number {
    this.streak++;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    const p = points * this.mult;
    this.score += p;
    return p;
  }

  /** Bonus for one arrow killing several. Returns points added. */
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
