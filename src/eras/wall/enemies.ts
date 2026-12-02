import Phaser from 'phaser';
import { TUNING, type EnemyKind } from '../../tuning';
import { WIDTH, COLORS } from '../../core/screen';
import { flash, pop, floatText } from '../../core/juice';
import { makeLook } from './looks';

type RunnerPhase = 'walk' | 'windup' | 'sprint';

export interface Enemy {
  kind: EnemyKind;
  root: Phaser.GameObjects.Container;
  body: Phaser.GameObjects.Shape;
  bar?: Phaser.GameObjects.Rectangle; // shield bar; removed once broken
  color: number;
  radius: number;
  hp: number;
  speed: number;
  phase: RunnerPhase;
  phaseLeft: number;
  vx: number;
  slow: number; // speed multiplier this frame (spikes lower it; resets every frame)
  held: boolean; // locked in melee with the Champion this frame: stands and fights (resets every frame)
}

export type HitResult = 'blocked' | 'hit' | 'killed';

/** All enemies on the field: movement, runner sprints, shields, gate hits. */
export class Enemies {
  readonly list: Enemy[] = [];

  constructor(
    private scene: Phaser.Scene,
    private speedMult: number,
    private hpMult: number,
    private onGateHit: (e: Enemy) => void,
  ) {}

  spawn(kind: EnemyKind): void {
    const r = TUNING[kind].radius;
    const x = Phaser.Math.Between(r + 14, WIDTH - r - 14);
    const y = TUNING.treelineY + r * 0.6;
    const look = makeLook(this.scene, kind, x, y);
    this.list.push({
      kind,
      ...look,
      hp: Math.max(1, Math.round(TUNING[kind].hp * this.hpMult)),
      speed: TUNING[kind].speed * this.speedMult * Phaser.Math.FloatBetween(0.92, 1.08),
      phase: 'walk',
      phaseLeft: TUNING.runnerWalkSec * Phaser.Math.FloatBetween(0.5, 1.2),
      vx: 0,
      slow: 1,
      held: false,
    });
  }

  update(dt: number): void {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      if (e.held) e.held = false;
      else if (e.kind === 'runner') this.runner(e, dt * e.slow);
      else e.root.y += e.speed * e.slow * dt;
      e.slow = 1;
      if (e.root.y + e.radius >= TUNING.gateY) {
        this.onGateHit(e);
        pop(this.scene, e.root.x, TUNING.gateY - e.radius, e.radius, e.color);
        this.remove(e);
      }
    }
  }

  /** Runner: walk, freeze and blink (the tell), then sprint at an angle. */
  private runner(e: Enemy, dt: number): void {
    e.phaseLeft -= dt;
    if (e.phase === 'walk') {
      e.root.y += e.speed * dt;
      if (e.phaseLeft <= 0) {
        e.phase = 'windup';
        e.phaseLeft = TUNING.runnerWindup;
      }
    } else if (e.phase === 'windup') {
      e.body.setFillStyle(Math.floor(e.phaseLeft * 14) % 2 ? COLORS.white : e.color);
      e.root.x += Math.sin(e.phaseLeft * 80) * 0.8; // jitter
      if (e.phaseLeft <= 0) {
        e.body.setFillStyle(e.color);
        e.phase = 'sprint';
        e.phaseLeft = TUNING.runnerSprintSec;
        e.vx = Phaser.Math.FloatBetween(-0.45, 0.45) * TUNING.runnerSprintSpeed;
      }
    } else {
      const s = TUNING.runnerSprintSpeed * this.speedMult;
      e.root.y += s * dt;
      e.root.x = Phaser.Math.Clamp(e.root.x + e.vx * dt, e.radius, WIDTH - e.radius);
      if (e.phaseLeft <= 0) {
        e.phase = 'walk';
        e.phaseLeft = TUNING.runnerWalkSec;
      }
    }
  }

  /** Apply a hit. `strong` breaks shields; `underShield` (spikes) skips the shield entirely. */
  damage(e: Enemy, amount: number, strong: boolean, underShield = false): HitResult {
    if (e.bar && !underShield) {
      if (!strong) {
        flash(this.scene, e.bar, COLORS.shieldBar, TUNING.hitFlashMs);
        floatText(this.scene, e.root.x, e.root.y - e.radius - 8, 'BLOCKED', '#cfd6e0', 14);
        return 'blocked';
      }
      e.bar.destroy();
      e.bar = undefined;
    }
    e.hp -= amount;
    if (e.hp > 0) {
      flash(this.scene, e.body, e.color, TUNING.hitFlashMs);
      e.root.y -= 6; // tiny knockback
      return 'hit';
    }
    pop(this.scene, e.root.x, e.root.y, e.radius, e.color);
    this.remove(e);
    return 'killed';
  }

  clear(): void {
    while (this.list.length) this.remove(this.list[0]);
  }

  private remove(e: Enemy): void {
    const i = this.list.indexOf(e);
    if (i < 0) return;
    e.root.destroy();
    this.list.splice(i, 1);
  }
}
