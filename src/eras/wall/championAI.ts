import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH } from '../../core/screen';
import { floatText } from '../../core/juice';
import type { Enemies, Enemy, HitResult } from './enemies';
import type { Champion } from './champion';

const C = TUNING.champion;
export type ChampMode = 'idle' | 'chase' | 'fight' | 'rally' | 'down';

/**
 * Champion brain: holds a forward line, hunts stragglers, pushes toward the treeline — not the gate.
 */
export class ChampionAI {
  mode: ChampMode = 'idle';
  engaged = 0;
  rallyLeft = 0;
  rallyCd = 0;
  private target: Enemy | null = null;
  private swingLeft = 0.3;
  private slamsLeft = 0;
  private strikes = new Map<Enemy, number>();

  constructor(
    private champ: Champion,
    private enemies: Enemies,
    private onHit: (e: Enemy, r: HitResult) => void,
    private onFall: () => void,
    private pushOut = false,
  ) {}

  get rallyReady(): boolean {
    return !this.champ.down && this.rallyCd <= 0;
  }

  rally(): boolean {
    if (!this.rallyReady) return false;
    const t = this.strongest(C.leash + C.rallyReachPlus);
    if (!t) {
      floatText(this.champ.root.scene, this.champ.x, this.champ.y - 60, 'no foe in reach', '#c8ccd4', 13);
      return false;
    }
    this.target = t;
    this.rallyLeft = C.rallyPulse;
    this.slamsLeft = C.rallySlams;
    this.rallyCd = this.champ.stats.rallyCd;
    this.mode = 'rally';
    floatText(this.champ.root.scene, this.champ.x, this.champ.y - 60, 'RALLY!', '#ffe066', 20);
    return true;
  }

  update(dt: number): void {
    this.rallyCd = Math.max(0, this.rallyCd - dt);
    if (this.champ.down) {
      this.mode = 'down';
      this.engaged = 0;
      return;
    }
    if (this.target && !this.enemies.list.includes(this.target)) this.target = null;
    if (this.rallyLeft > 0) this.rallyStep(dt);
    else this.fightStep(dt);
    this.takeBlows(dt);
  }

  private fightStep(dt: number): void {
    const near = this.nearestInLeash(C.leash);
    if (!this.target || !this.inLeash(this.target, C.leash + 20)) this.target = this.pickTarget();
    const t = this.target ?? near;
    if (!t) {
      this.mode = 'idle';
      const aimY = this.pushOut ? C.patrolY : C.idleY;
      const aimX = C.idleX;
      const dx = aimX - this.champ.x;
      const dy = aimY - this.champ.y;
      if (Math.hypot(dx, dy) > 14) this.moveTo(aimX, aimY, C.moveSpeed * 0.35, dt);
      else this.champ.walk(0, 0, dt);
      return;
    }
    this.target = t;
    if (this.touching(t)) {
      this.mode = 'fight';
      this.champ.walk(0, 0, dt);
      this.swingLeft -= dt;
      if (this.swingLeft <= 0) this.strike(t, this.champ.stats.damage, t.kind === 'captain');
    } else {
      this.mode = 'chase';
      const chaseY = Math.min(t.root.y + t.radius + C.bodyR, C.idleY + 40);
      this.moveTo(t.root.x, chaseY, C.moveSpeed, dt);
    }
  }

  private rallyStep(dt: number): void {
    this.mode = 'rally';
    this.rallyLeft -= dt;
    if (!this.target) this.target = this.strongest(C.leash + C.rallyReachPlus);
    const t = this.target;
    if (!t) return void (this.rallyLeft = 0);
    if (!this.touching(t)) {
      this.moveTo(t.root.x, t.root.y + t.radius + C.bodyR, C.moveSpeed * C.rallySpeedMult, dt, C.rallyReachPlus);
      return;
    }
    this.champ.walk(0, 0, dt);
    this.swingLeft -= dt;
    if (this.swingLeft > 0) return;
    this.slam();
    this.swingLeft = C.rallySlamGap;
    if (--this.slamsLeft <= 0) this.rallyLeft = 0;
  }

  private slam(): void {
    this.champ.swing(this.target?.root.x ?? this.champ.x, true);
    const dmg = this.champ.stats.damage * C.rallySlamMult;
    for (const e of [...this.enemies.list]) {
      if (Phaser.Math.Distance.Between(this.champ.x, this.champ.y, e.root.x, e.root.y) > C.rallySlamR + e.radius) continue;
      const r = this.enemies.damage(e, dmg, true);
      if (r !== 'killed') e.root.y -= C.rallyKnock;
      this.onHit(e, r);
    }
    this.champ.root.scene.cameras.main.shake(90, 0.005);
  }

  private strike(t: Enemy, dmg: number, big: boolean): void {
    this.champ.swing(t.root.x, big);
    this.swingLeft = this.champ.stats.swing;
    const cleave = this.champ.stats.cleave;
    const near = cleave
      ? this.enemies.list.filter((e) => e !== t && Phaser.Math.Distance.Between(t.root.x, t.root.y, e.root.x, e.root.y) <= C.cleaveR[cleave - 1] + e.radius)
      : [];
    this.onHit(t, this.enemies.damage(t, dmg, true));
    for (const e of near) if (this.enemies.list.includes(e)) this.onHit(e, this.enemies.damage(e, dmg * C.cleaveDmg, true));
  }

  private takeBlows(dt: number): void {
    const close = this.enemies.list
      .map((e) => ({ e, d: Phaser.Math.Distance.Between(this.champ.x, this.champ.y, e.root.x, e.root.y) - e.radius }))
      .filter((o) => o.d <= C.bodyR + C.engagePad)
      .sort((a, b) => a.d - b.d)
      .slice(0, C.engageMax);
    this.engaged = close.length;
    for (const [e] of this.strikes) if (!close.some((o) => o.e === e)) this.strikes.delete(e);
    for (const { e } of close) {
      e.held = true;
      const left = (this.strikes.get(e) ?? C.strikeSec * 0.6) - dt;
      if (left > 0) {
        this.strikes.set(e, left);
        continue;
      }
      this.strikes.set(e, C.strikeSec);
      e.root.y += 4;
      const strike = C.strike[e.kind];
      if (this.champ.hurt(strike)) {
        this.strikes.clear();
        this.engaged = 0;
        this.onFall();
        return;
      }
    }
  }

  private nearestInLeash(leash: number): Enemy | null {
    let best: Enemy | null = null;
    let bestD = Infinity;
    for (const e of this.enemies.list) {
      if (!this.inLeash(e, leash)) continue;
      const d = Phaser.Math.Distance.Between(this.champ.x, this.champ.y, e.root.x, e.root.y);
      if (d < bestD) [best, bestD] = [e, d];
    }
    return best;
  }

  private pickTarget(): Enemy | null {
    let best: Enemy | null = null;
    let bestScore = Infinity;
    for (const e of this.enemies.list) {
      if (!this.inLeash(e, C.leash)) continue;
      const d = Phaser.Math.Distance.Between(this.champ.x, this.champ.y, e.root.x, e.root.y);
      const north = TUNING.gateY - e.root.y;
      const score =
        d -
        (e.kind === 'captain' ? 200 : 0) -
        (e.bar || e.kind === 'brute' ? 120 : 0) -
        north * 0.45;
      if (score < bestScore) [best, bestScore] = [e, score];
    }
    return best;
  }

  private strongest(reach: number): Enemy | null {
    let best: Enemy | null = null;
    let bestScore = -Infinity;
    for (const e of this.enemies.list) {
      if (!this.inLeash(e, reach)) continue;
      const score = e.hp * (e.bar ? 2 : 1) * (e.kind === 'brute' || e.kind === 'captain' ? 2.5 : 1) + e.root.y * 0.01;
      if (score > bestScore) [best, bestScore] = [e, score];
    }
    return best;
  }

  private inLeash(e: Enemy, leash: number): boolean {
    return e.root.y >= TUNING.gateY - leash && e.root.y > TUNING.treelineY + 20;
  }

  private touching(e: Enemy): boolean {
    return Phaser.Math.Distance.Between(this.champ.x, this.champ.y, e.root.x, e.root.y) <= e.radius + C.bodyR + C.reach;
  }

  private moveTo(x: number, y: number, speed: number, dt: number, extra = 0): void {
    const r = this.champ.root;
    const ty = Phaser.Math.Clamp(y, TUNING.gateY - C.leash - extra, TUNING.gateY - 26);
    const tx = Phaser.Math.Clamp(x, C.bodyR + 4, WIDTH - C.bodyR - 4);
    const dx = tx - r.x;
    const dy = ty - r.y;
    const dist = Math.hypot(dx, dy);
    const step = Math.min(dist, speed * dt);
    if (dist > 0.01) {
      r.x += (dx / dist) * step;
      r.y += (dy / dist) * step;
    }
    this.champ.walk(dx, step, dt);
  }
}