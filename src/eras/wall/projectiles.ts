import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, HEIGHT, COLORS } from '../../core/screen';
import type { Enemies, Enemy, HitResult } from './enemies';
import type { Owner } from './run';

export interface Shot {
  x: number;
  y: number;
  angle: number;
  speed: number;
  range: number;
  pierce: number; // extra enemies it passes through
  damage: number;
  strong: boolean; // breaks shields
  owner: Owner;
  color: number;
  len: number;
  width: number;
}

interface Flying extends Shot {
  shape: Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
  hits: Set<Enemy>;
  kills: number;
  landed: boolean;
}

/** What happened when a projectile finished. */
export interface ShotReport {
  owner: Owner;
  kills: number;
  landed: boolean; // hit at least one enemy (blocked doesn't count)
  x: number;
  y: number;
}

/** Every arrow and bolt in flight, from the hero and from defenses. */
export class Projectiles {
  private list: Flying[] = [];

  constructor(
    private scene: Phaser.Scene,
    private enemies: Enemies,
    private onHit: (e: Enemy, r: HitResult, owner: Owner) => void,
    private onDone: (r: ShotReport) => void,
  ) {}

  /** Active projectiles (for playtest screenshots). */
  activeCounts(): { total: number; defense: number } {
    let defense = 0;
    for (const a of this.list) if (a.owner === 'defense') defense++;
    return { total: this.list.length, defense };
  }

  fire(s: Shot): void {
    const shape = this.scene.add.rectangle(s.x, s.y, s.len, s.width, s.color).setRotation(s.angle).setDepth(6);
    this.list.push({ ...s, shape, vx: Math.cos(s.angle) * s.speed, vy: Math.sin(s.angle) * s.speed, hits: new Set(), kills: 0, landed: false });
  }

  update(dt: number): void {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const a = this.list[i];
      if (this.step(a, dt)) continue;
      this.onDone({ owner: a.owner, kills: a.kills, landed: a.landed, x: a.shape.x, y: a.shape.y });
      a.shape.destroy();
      this.list.splice(i, 1);
    }
  }

  /** Sub-steps so fast shots can't skip over enemies. Returns false when spent. */
  private step(a: Flying, dt: number): boolean {
    const dist = a.speed * dt;
    const n = Math.max(1, Math.ceil(dist / 10));
    for (let s = 0; s < n; s++) {
      a.shape.x += (a.vx * dt) / n;
      a.shape.y += (a.vy * dt) / n;
      a.range -= dist / n;
      if (!this.collide(a)) return false;
    }
    const { x, y } = a.shape;
    if (a.range <= 0) {
      const dot = this.scene.add.rectangle(x, y, 3, 3, COLORS.arrow);
      this.scene.tweens.add({ targets: dot, alpha: 0, duration: 300, onComplete: () => dot.destroy() });
      return false;
    }
    return x > -30 && x < WIDTH + 30 && y > -30 && y < HEIGHT + 30;
  }

  private collide(a: Flying): boolean {
    for (const e of [...this.enemies.list]) {
      if (a.hits.has(e)) continue;
      const r = e.radius + TUNING.arrowHitRadius;
      if (Phaser.Math.Distance.Squared(a.shape.x, a.shape.y, e.root.x, e.root.y) > r * r) continue;
      a.hits.add(e);
      const result = this.enemies.damage(e, a.damage, a.strong);
      this.onHit(e, result, a.owner);
      if (result === 'blocked') return false;
      a.landed = true;
      if (result === 'killed') a.kills++;
      if (a.pierce-- <= 0) return false;
    }
    return true;
  }
}
