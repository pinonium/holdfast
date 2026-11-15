import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, COLORS } from '../../core/screen';
import { floatText } from '../../core/juice';
import type { Projectiles } from './projectiles';
import type { HeroStats } from './perks';

/** The hero: hold to draw, release to fire. Charge sets speed, range, damage, and pierce. */
export class Bow {
  readonly player: Phaser.GameObjects.Rectangle;
  private aimLine: Phaser.GameObjects.Graphics;
  private drawing = false;
  private held = 0;
  private gap = 0;
  private aimX = 0;
  private aimY = 0;

  constructor(
    private scene: Phaser.Scene,
    private shots: Projectiles,
    private stats: HeroStats,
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
    return Math.min(1, this.held / this.stats.fullDrawSec);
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
    const crit = full && Math.random() < this.stats.critChance;
    const angle = Math.atan2(this.aimY - this.muzzleY, this.aimX - this.muzzleX);
    const damage = (strong ? TUNING.fullDamage : TUNING.weakDamage) * (crit ? TUNING.critMult : 1);
    if (crit) floatText(this.scene, this.muzzleX, this.muzzleY - 30, 'CRIT', '#ff8a5c', 16);
    this.shots.fire({
      x: this.muzzleX,
      y: this.muzzleY,
      angle,
      speed: Phaser.Math.Linear(TUNING.weakSpeed, TUNING.fullSpeed, c),
      range: Phaser.Math.Linear(TUNING.weakRange, TUNING.fullRange, c * c),
      pierce: (full ? this.stats.fullPierce : 0) + (hot ? TUNING.hotPierce : 0),
      damage,
      strong,
      owner: 'hero',
      color: crit ? 0xff8a5c : hot ? COLORS.hot : full ? COLORS.full : COLORS.arrow,
      len: full ? 28 : 18,
      width: full ? 4 : 3,
    });
    this.gap = TUNING.minShotGap;
    this.player.scaleY = 0.8;
    this.scene.tweens.add({ targets: this.player, scaleY: 1, duration: 90 });
    return true;
  }

  update(dt: number): void {
    this.gap -= dt;
    if (!this.drawing) return;
    this.held += dt;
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
