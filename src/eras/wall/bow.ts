import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, HEIGHT, COLORS } from '../../core/screen';
import { kick } from '../../core/juice';
import type { Enemies } from './enemies';

interface Arrow {
  line: Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
}

/** The player box at the gate, plus the arrows it fires. */
export class Bow {
  readonly player: Phaser.GameObjects.Rectangle;
  private arrows: Arrow[] = [];
  private cooldown = 0;
  private queued: { x: number; y: number } | null = null; // tap during cooldown fires as soon as ready
  kills = 0;

  constructor(private scene: Phaser.Scene, private enemies: Enemies) {
    this.player = scene.add.rectangle(WIDTH / 2, TUNING.gateY + 34, 40, 40, COLORS.player).setOrigin(0.5, 1);
  }

  aim(x: number, y: number): void {
    if (this.cooldown > 0) this.queued = { x, y };
    else this.fire(x, y);
  }

  update(dt: number): void {
    this.cooldown -= dt;
    if (this.cooldown <= 0 && this.queued) {
      this.fire(this.queued.x, this.queued.y);
      this.queued = null;
    }
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      a.line.x += a.vx * dt;
      a.line.y += a.vy * dt;
      if (this.hitSomething(a) || this.offscreen(a)) {
        a.line.destroy();
        this.arrows.splice(i, 1);
      }
    }
  }

  private fire(x: number, y: number): void {
    const sx = this.player.x;
    const sy = this.player.y - 40;
    const angle = Math.atan2(y - sy, x - sx);
    const line = this.scene.add.rectangle(sx, sy, 22, 3, COLORS.arrow).setRotation(angle);
    this.arrows.push({ line, vx: Math.cos(angle) * TUNING.arrowSpeed, vy: Math.sin(angle) * TUNING.arrowSpeed });
    this.cooldown = TUNING.fireCooldown;
    kick(this.scene, this.player);
  }

  private hitSomething(a: Arrow): boolean {
    for (const e of this.enemies.list) {
      const r = e.radius + TUNING.arrowHitRadius;
      if (Phaser.Math.Distance.Squared(a.line.x, a.line.y, e.shape.x, e.shape.y) <= r * r) {
        if (this.enemies.damage(e, TUNING.arrowDamage)) this.kills++;
        return true;
      }
    }
    return false;
  }

  private offscreen(a: Arrow): boolean {
    const { x, y } = a.line;
    return x < -30 || x > WIDTH + 30 || y < -30 || y > HEIGHT + 30;
  }
}
