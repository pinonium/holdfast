import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, COLORS } from '../../core/screen';
import { floatText } from '../../core/juice';
import type { Projectiles } from './projectiles';
import type { HeroStats } from './perks';

/** Hold to draw (charge meter on the bow); quick tap = spammable weak shot. */
export class Bow {
  readonly player: Phaser.GameObjects.Rectangle;
  private drawGfx: Phaser.GameObjects.Graphics;
  private drawing = false;
  private held = 0;
  private tapGap = 0;
  private chargeGap = 0;
  private aimX = 0;
  private aimY = 0;

  constructor(
    private scene: Phaser.Scene,
    private shots: Projectiles,
    private stats: HeroStats,
  ) {
    this.player = scene.add.rectangle(WIDTH / 2, TUNING.gateY + 34, 40, 40, COLORS.player).setOrigin(0.5, 1).setDepth(8);
    this.drawGfx = scene.add.graphics().setDepth(9);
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
  get canFire(): boolean {
    return this.tapGap <= 0 && this.chargeGap <= 0;
  }

  startDraw(x: number, y: number): void {
    if (!this.canFire) return;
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
    this.drawGfx.clear();
    this.player.setFillStyle(COLORS.player);
    this.player.scaleY = 1;
  }

  /** Release after a hold; returns true if a shot fired. */
  release(): boolean {
    if (!this.drawing) return false;
    const held = this.held;
    if (held < TUNING.tapMaxHold) {
      this.cancel();
      return this.fireTap();
    }
    const c = this.chargeFromHeld(held);
    this.cancel();
    return this.fireCharge(c);
  }

  /** Quick tap shot (also used by Take the Bow for swarms). */
  fireTap(aimX = this.aimX, aimY = this.aimY): boolean {
    if (this.tapGap > 0) return false;
    const spread = (Math.random() - 0.5) * 2 * TUNING.tapSpread;
    const angle = Math.atan2(aimY - this.muzzleY, aimX - this.muzzleX) + spread;
    this.shots.fire({
      x: this.muzzleX,
      y: this.muzzleY,
      angle,
      speed: TUNING.tapSpeed,
      range: TUNING.tapRange,
      pierce: 0,
      damage: TUNING.tapDamage,
      strong: false,
      owner: 'hero',
      color: COLORS.arrow,
      len: 16,
      width: 2,
    });
    this.tapGap = this.stats.minTapGap;
    this.kick(0.85);
    return true;
  }

  /** Charged shot; charge 0..1 (usually from held time or auto full draw). */
  fireCharge(charge: number, aimX = this.aimX, aimY = this.aimY): boolean {
    if (this.chargeGap > 0 && charge < 0.5) return false;
    const c = Phaser.Math.Clamp(charge, 0.05, 1);
    const full = c >= 1;
    const strong = full || c >= TUNING.chargeMinStrong;
    const crit = full && Math.random() < this.stats.critChance;
    const angle = Math.atan2(aimY - this.muzzleY, aimX - this.muzzleX);
    const damage =
      Phaser.Math.Linear(TUNING.tapDamage, TUNING.chargeMaxDamage, c * c) * (crit ? TUNING.critMult : 1);
    if (crit) floatText(this.scene, this.muzzleX, this.muzzleY - 30, 'CRIT', '#ff8a5c', 16);
    this.shots.fire({
      x: this.muzzleX,
      y: this.muzzleY,
      angle,
      speed: Phaser.Math.Linear(TUNING.tapSpeed, TUNING.chargeSpeed, c),
      range: Phaser.Math.Linear(TUNING.tapRange, TUNING.fullRange, c * c),
      pierce: full ? this.stats.fullPierce : 0,
      damage,
      strong,
      owner: 'hero',
      color: crit ? 0xff8a5c : full ? COLORS.full : 0xe8ecf2,
      len: full ? 30 : 20 + 8 * c,
      width: full ? 4 : 3,
    });
    this.chargeGap = TUNING.minChargeGap;
    this.kick(1);
    return true;
  }

  private chargeFromHeld(held: number): number {
    return Math.min(1, held / this.stats.fullDrawSec);
  }

  private kick(scale: number): void {
    this.player.scaleY = scale;
    this.scene.tweens.add({ targets: this.player, scaleY: 1, duration: 90 });
  }

  update(dt: number): void {
    this.tapGap -= dt;
    this.chargeGap -= dt;
    if (!this.drawing) return;
    this.held += dt;
    const c = this.charge;
    const charging = this.held >= TUNING.tapMaxHold;
    const ang = Math.atan2(this.aimY - this.muzzleY, this.aimX - this.muzzleX);
    const g = this.drawGfx;
    g.clear();
    if (charging) {
      const full = c >= 1;
      g.lineStyle(4, full ? COLORS.full : COLORS.white, 0.35 + 0.55 * c);
      g.lineBetween(this.muzzleX, this.muzzleY, this.muzzleX + Math.cos(ang) * (50 + 90 * c), this.muzzleY + Math.sin(ang) * (50 + 90 * c));
      // charge meter: short bar along the bow limb
      const mx = this.muzzleX - 22;
      const my = this.muzzleY - 8;
      g.fillStyle(0x000000, 0.45);
      g.fillRect(mx, my, 44, 6);
      g.fillStyle(full ? COLORS.full : COLORS.white, 0.9);
      g.fillRect(mx, my, 44 * c, 6);
      this.player.setFillStyle(full ? COLORS.full : COLORS.player);
      this.player.scaleY = 1 - 0.18 * c;
    }
  }
}