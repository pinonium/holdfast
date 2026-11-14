import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, HEIGHT, COLORS } from '../../core/screen';
import type { Enemies, Enemy, HitResult } from './enemies';

interface Arrow {
  shape: Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
  travelLeft: number;
  pierceLeft: number;
  damage: number;
  strong: boolean;
  hits: Set<Enemy>;
  kills: number;
  landed: boolean; // hit at least one enemy (blocked doesn't count)
}

/** What happened when an arrow finished, for scoring. */
export interface ShotReport {
  kills: number;
  landed: boolean;
  x: number;
  y: number;
}

/** Hold to draw, release to fire. Charge sets speed, range, damage, and pierce. */
export class Bow {
  readonly player: Phaser.GameObjects.Rectangle;
  private aimLine: Phaser.GameObjects.Graphics;
  private arrows: Arrow[] = [];
  private drawing = false;
  private held = 0;
  private gap = 0;
  private aimX = 0;
  private aimY = 0;

  constructor(
    private scene: Phaser.Scene,
    private enemies: Enemies,
    private onHit: (e: Enemy, result: HitResult) => void,
    private onArrowDone: (r: ShotReport) => void,
  ) {
    this.player = scene.add.rectangle(WIDTH / 2, TUNING.gateY + 34, 40, 40, COLORS.player).setOrigin(0.5, 1);
    this.aimLine = scene.add.graphics().setDepth(5);
  }

  get muzzleX(): number {
    return this.player.x;
  }
  get muzzleY(): number {
    return this.player.y - 40;
  }
  get charge(): number {
    return Math.min(1, this.held / TUNING.fullDrawSec);
  }
  get isDrawing(): boolean {
    return this.drawing;
  }

  startDraw(x: number, y: number): void {
    this.drawing = true;
    this.held = 0;
    this.aim(x, y);
  }

  aim(x: number, y: number): void {
    this.aimX = x;
    this.aimY = y;
  }

  cancel(): void {
    this.drawing = false;
    this.aimLine.clear();
    this.player.setFillStyle(COLORS.player);
  }

  /** Release: returns true if an arrow left the bow. */
  release(hot: boolean): boolean {
    if (!this.drawing) return false;
    const c = this.charge;
    this.cancel();
    if (this.gap > 0) return false;
    const full = c >= 1;
    const strong = full || hot;
    const angle = Math.atan2(this.aimY - this.muzzleY, this.aimX - this.muzzleX);
    const speed = Phaser.Math.Linear(TUNING.weakSpeed, TUNING.fullSpeed, c);
    const color = hot ? COLORS.hot : full ? COLORS.full : COLORS.arrow;
    const shape = this.scene.add.rectangle(this.muzzleX, this.muzzleY, full ? 28 : 18, full ? 4 : 3, color).setRotation(angle);
    this.arrows.push({
      shape,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      travelLeft: Phaser.Math.Linear(TUNING.weakRange, TUNING.fullRange, c * c),
      pierceLeft: (full ? TUNING.fullPierce : 0) + (hot ? TUNING.hotPierce : 0),
      damage: strong ? TUNING.fullDamage : TUNING.weakDamage,
      strong,
      hits: new Set(),
      kills: 0,
      landed: false,
    });
    this.gap = TUNING.minShotGap;
    this.player.scaleY = 0.8;
    this.scene.tweens.add({ targets: this.player, scaleY: 1, duration: 90 });
    return true;
  }

  update(dt: number): void {
    this.gap -= dt;
    if (this.drawing) {
      this.held += dt;
      this.drawAim();
    }
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      if (this.step(this.arrows[i], dt)) continue;
      const a = this.arrows[i];
      this.onArrowDone({ kills: a.kills, landed: a.landed, x: a.shape.x, y: a.shape.y });
      a.shape.destroy();
      this.arrows.splice(i, 1);
    }
  }

  /** Move in small sub-steps so fast arrows can't skip over enemies. Returns false when the arrow is spent. */
  private step(a: Arrow, dt: number): boolean {
    const dist = Math.hypot(a.vx, a.vy) * dt;
    const n = Math.max(1, Math.ceil(dist / 10));
    for (let s = 0; s < n; s++) {
      a.shape.x += (a.vx * dt) / n;
      a.shape.y += (a.vy * dt) / n;
      a.travelLeft -= dist / n;
      if (!this.collide(a)) return false;
    }
    const { x, y } = a.shape;
    if (a.travelLeft <= 0) {
      this.scene.tweens.add({ targets: this.scene.add.rectangle(x, y, 3, 3, COLORS.arrow), alpha: 0, duration: 300 });
      return false;
    }
    return x > -30 && x < WIDTH + 30 && y > -30 && y < HEIGHT + 30;
  }

  /** Returns false if the arrow stops here. */
  private collide(a: Arrow): boolean {
    for (const e of [...this.enemies.list]) {
      if (a.hits.has(e)) continue;
      const r = e.radius + TUNING.arrowHitRadius;
      if (Phaser.Math.Distance.Squared(a.shape.x, a.shape.y, e.root.x, e.root.y) > r * r) continue;
      a.hits.add(e);
      const result = this.enemies.damage(e, a.damage, a.strong);
      this.onHit(e, result);
      if (result === 'blocked') return false;
      a.landed = true;
      if (result === 'killed') a.kills++;
      if (a.pierceLeft-- <= 0) return false;
    }
    return true;
  }

  private drawAim(): void {
    const c = this.charge;
    const full = c >= 1;
    const len = 40 + 110 * c;
    const ang = Math.atan2(this.aimY - this.muzzleY, this.aimX - this.muzzleX);
    this.aimLine.clear();
    this.aimLine.lineStyle(full ? 3 : 2, full ? COLORS.full : COLORS.white, full ? 0.95 : 0.35 + 0.4 * c);
    this.aimLine.lineBetween(this.muzzleX, this.muzzleY, this.muzzleX + Math.cos(ang) * len, this.muzzleY + Math.sin(ang) * len);
    this.player.setFillStyle(full ? COLORS.full : COLORS.player);
    this.player.scaleY = 1 - 0.15 * c;
  }
}
