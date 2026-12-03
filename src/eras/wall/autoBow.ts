import { TUNING } from '../../tuning';
import type { Bow } from './bow';
import type { Enemy } from './enemies';

/** Take the Bow: Champion auto-aims — taps close soft targets, full draws for shields/brutes. */
export class AutoBow {
  private wait = 0;
  private target: Enemy | null = null;
  private aimX = 0;
  private aimY = 0;

  constructor(private bow: Bow) {}

  reset(): void {
    this.wait = 0;
    this.target = null;
    this.bow.cancel();
  }

  update(dt: number, enemies: Enemy[]): void {
    void dt;
    if (!enemies.length) {
      this.target = null;
      this.bow.cancel();
      return;
    }
    this.wait -= dt;
    if (this.target && !enemies.includes(this.target)) this.target = null;
    if (!this.target) {
      this.target = pick(enemies);
      if (!this.target || this.wait > 0) return;
    }
    const e = this.target;
    const lead = e.kind === 'runner' && e.phase === 'sprint' ? 0.35 : 0.45;
    this.aimX = e.root.x;
    this.aimY = e.root.y + e.speed * lead;
    const close = e.root.y > TUNING.gateY - 220;
    const heavy = !!(e.bar || e.kind === 'brute' || e.kind === 'captain');
    const wantTap = !heavy && close && e.root.y > TUNING.gateY - 120;

    if (wantTap) {
      if (this.bow.canFire && this.bow.fireTap(this.aimX, this.aimY)) {
        this.wait = TUNING.autoBowReact * 0.7;
        this.target = null;
      }
      return;
    }

    if (!this.bow.isDrawing) {
      if (!this.bow.canFire) return;
      this.bow.startDraw(this.aimX, this.aimY);
    } else {
      this.bow.aim(this.aimX, this.aimY);
      if (this.bow.charge >= 0.98) {
        if (this.bow.release()) {
          this.wait = TUNING.autoBowReact;
          this.target = null;
        }
      }
    }
  }
}

function pick(enemies: Enemy[]): Enemy | null {
  const heavy = enemies.filter((e) => (e.bar || e.kind === 'brute' || e.kind === 'captain') && e.root.y > TUNING.treelineY + 40);
  const pool = heavy.length ? heavy : enemies.filter((e) => e.root.y > TUNING.treelineY);
  if (!pool.length) return null;
  return pool.sort((a, b) => b.root.y - a.root.y)[0];
}