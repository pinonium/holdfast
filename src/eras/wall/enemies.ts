import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, COLORS } from '../../core/screen';
import { flash, pop } from '../../core/juice';
import { rampT, lerp } from './ramp';

export interface Enemy {
  shape: Phaser.GameObjects.Arc;
  hp: number;
  speed: number;
  radius: number;
  color: number;
  gateDamage: number;
}

/** Spawns enemy circles at the top, walks them down, reports gate hits. */
export class Enemies {
  readonly list: Enemy[] = [];
  private untilSpawn = 0.6; // short grace before the first one

  constructor(private scene: Phaser.Scene, private onGateHit: (dmg: number) => void) {}

  update(dt: number, progress: number): void {
    this.untilSpawn -= dt;
    if (this.untilSpawn <= 0) {
      const t = rampT(progress);
      this.spawn(progress);
      if (Math.random() < lerp(0, TUNING.doubleSpawnChanceEnd, t)) this.spawn(progress);
      this.untilSpawn = lerp(TUNING.spawnIntervalStart, TUNING.spawnIntervalEnd, t);
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      e.shape.y += e.speed * dt;
      if (e.shape.y + e.radius >= TUNING.gateY) {
        this.onGateHit(e.gateDamage);
        pop(this.scene, e.shape.x, TUNING.gateY - e.radius, e.radius, e.color);
        this.remove(i);
      }
    }
  }

  /** Apply damage. Returns true if the enemy died. */
  damage(e: Enemy, amount: number): boolean {
    e.hp -= amount;
    if (e.hp > 0) {
      flash(this.scene, e.shape, e.color, TUNING.hitFlashMs);
      e.shape.y -= 6; // tiny knockback so hits feel solid
      return false;
    }
    pop(this.scene, e.shape.x, e.shape.y, e.radius, e.color);
    this.remove(this.list.indexOf(e));
    return true;
  }

  private spawn(progress: number): void {
    const t = rampT(progress);
    const bruteChance = progress < TUNING.bruteFirstAt ? 0 : lerp(TUNING.bruteChanceStart, TUNING.bruteChanceEnd, t);
    const brute = Math.random() < bruteChance;
    const radius = brute ? TUNING.bruteRadius : TUNING.gruntRadius;
    const color = brute ? COLORS.brute : COLORS.grunt;
    const x = Phaser.Math.Between(radius + 12, WIDTH - radius - 12);
    const shape = this.scene.add.circle(x, -radius, radius, color);
    this.list.push({
      shape,
      radius,
      color,
      hp: brute ? TUNING.bruteHp : TUNING.gruntHp,
      speed: brute ? TUNING.bruteSpeed : lerp(TUNING.gruntSpeedStart, TUNING.gruntSpeedEnd, t) * Phaser.Math.FloatBetween(0.9, 1.1),
      gateDamage: brute ? TUNING.bruteGateDamage : TUNING.gruntGateDamage,
    });
  }

  private remove(i: number): void {
    if (i < 0) return;
    this.list[i].shape.destroy();
    this.list.splice(i, 1);
  }
}
