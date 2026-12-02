import Phaser from 'phaser';
import { TUNING, type EnemyKind } from '../../tuning';
import { type Wave, waveDuration } from './waves';

/** Turns a night's waves into a timed spawn list and tracks timeline progress. */
export class Spawner {
  private queue: { at: number; kind: EnemyKind }[] = [];
  readonly waveStarts: number[] = [];
  readonly totalTime: number;
  private t = 0;

  constructor(waves: Wave[]) {
    let at = TUNING.firstSpawnAt;
    for (const w of waves) {
      this.waveStarts.push(at);
      const kinds: EnemyKind[] = [];
      for (const [k, n] of Object.entries(w.mix)) for (let i = 0; i < (n ?? 0); i++) kinds.push(k as EnemyKind);
      Phaser.Utils.Array.Shuffle(kinds);
      kinds.forEach((kind, i) => this.queue.push({ at: at + i * w.gap, kind }));
      at += waveDuration(w) + TUNING.breatherSec;
    }
    this.totalTime = at - TUNING.breatherSec;
  }

  /** Test hook: drop everything still to come (the night ends once the field is clear). */
  skipRest(): void {
    this.queue.length = 0;
  }

  /** Advance time; returns kinds to spawn this frame. */
  update(dt: number): EnemyKind[] {
    this.t += dt;
    const out: EnemyKind[] = [];
    while (this.queue.length && this.queue[0].at <= this.t) out.push(this.queue.shift()!.kind);
    return out;
  }

  get done(): boolean {
    return this.queue.length === 0;
  }

  /** 0..1 along the night's timeline. */
  get progress(): number {
    return Math.min(1, this.t / this.totalTime);
  }

  get currentWave(): number {
    let i = 0;
    while (i + 1 < this.waveStarts.length && this.t >= this.waveStarts[i + 1]) i++;
    return i;
  }
}
