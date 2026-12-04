import Phaser from 'phaser';
import { TUNING, type DefenseKind } from '../../tuning';
import { COLORS } from '../../core/screen';
import type { Enemies, Enemy, HitResult } from './enemies';
import type { Projectiles } from './projectiles';
import type { Built, Owner } from './run';
import { makeDefenseLook, makeEmptySlot } from './defenseLooks';

interface Post {
  kind: DefenseKind;
  level: number;
  x: number;
  y: number;
  head?: Phaser.GameObjects.Shape;
  cooldown: number;
  target: Enemy | null;
  aimLeft: number;
}

/** The AI defenders on the wall slots: archers, spikes, bolt towers. */
export class Defenses {
  private posts: Post[] = [];
  private looks: Phaser.GameObjects.GameObject[] = [];
  private lines: Phaser.GameObjects.Graphics;
  private prick = new Map<Enemy, number>(); // spike tick timers per enemy

  constructor(
    private scene: Phaser.Scene,
    private enemies: Enemies,
    private shots: Projectiles,
    private onHit: (e: Enemy, r: HitResult, owner: Owner) => void,
    private rateAt: (x: number) => number = () => 1, // reload multiplier at a slot (Champion's Banner)
  ) {
    this.lines = scene.add.graphics().setDepth(5);
  }

  setVisible(visible: boolean): void {
    this.lines.setVisible(visible);
    this.looks.forEach((l) => (l as unknown as Phaser.GameObjects.Components.Visible).setVisible(visible));
  }

  /** (Re)draw every slot from the run's build list. */
  build(slots: (Built | null)[]): void {
    this.looks.forEach((l) => l.destroy());
    this.looks = [];
    this.posts = [];
    slots.forEach((b, i) => {
      const x = TUNING.slotsX[i];
      if (!b) return void this.looks.push(makeEmptySlot(this.scene, x));
      const look = makeDefenseLook(this.scene, b.kind, x, b.level);
      this.looks.push(look.root);
      this.posts.push({ kind: b.kind, level: b.level, x, y: TUNING.slotY - 14, head: look.head, cooldown: 0.5, target: null, aimLeft: 0 });
    });
  }

  update(dt: number): void {
    this.lines.clear();
    for (const p of this.posts) {
      if (p.kind === 'spikes') this.spikes(p, dt);
      else this.shooter(p, dt);
    }
  }

  private spikes(p: Post, dt: number): void {
    const s = TUNING.spikes;
    for (const e of [...this.enemies.list]) {
      const inside = Math.abs(e.root.x - p.x) <= TUNING.laneHalf && e.root.y >= s.top && e.root.y <= s.bottom;
      if (!inside) continue;
      e.slow = Math.min(e.slow, s.slow[p.level]);
      const t = (this.prick.get(e) ?? s.tick[p.level] * 0.5) - dt / this.rateAt(p.x);
      if (t > 0) {
        this.prick.set(e, t);
        continue;
      }
      this.prick.set(e, s.tick[p.level]);
      this.onHit(e, this.enemies.damage(e, 1, false, true), 'defense');
    }
  }

  /** Archer and bolt: pick a target, show an aim line for a beat, then fire with a little lead. */
  private shooter(p: Post, dt: number): void {
    const bolt = p.kind === 'bolt';
    const cfg = bolt ? TUNING.bolt : TUNING.archer;
    p.cooldown -= dt;
    if (p.target && !this.enemies.list.includes(p.target)) p.target = null;
    if (!p.target) {
      if (p.cooldown > 0) return;
      p.target = this.pick(p, bolt);
      p.aimLeft = cfg.aimSec;
      if (!p.target) return;
    }
    const e = p.target;
    const speed = bolt ? TUNING.bolt.speed : TUNING.archer.speed;
    const flight = Phaser.Math.Distance.Between(p.x, p.y, e.root.x, e.root.y) / speed;
    const tx = e.root.x;
    const ty = e.root.y + e.speed * e.slow * (flight + Math.max(0, p.aimLeft));
    this.lines.lineStyle(bolt ? 2 : 1, bolt ? COLORS.hpBad : 0xffffff, bolt ? 0.7 : 0.35);
    this.lines.lineBetween(p.x, p.y, tx, ty);
    p.aimLeft -= dt;
    if (p.aimLeft > 0) return;
    const angle = Math.atan2(ty - p.y, tx - p.x);
    this.shots.fire({
      x: p.x,
      y: p.y,
      angle,
      speed,
      range: 1200,
      pierce: bolt ? 1 : 0,
      damage: bolt ? TUNING.bolt.damage[p.level] : TUNING.archer.damage,
      strong: bolt,
      owner: 'defense',
      color: bolt ? 0xff9a6b : 0xc9d6e3,
      len: bolt ? 26 : 14,
      width: bolt ? 6 : 2,
    });
    p.cooldown = cfg.interval[p.level] * this.rateAt(p.x);
    p.target = null;
    this.flash(p, bolt);
  }

  /** Archers: closest-to-gate unshielded enemy in range. Bolts: shields and brutes first. */
  private pick(p: Post, bolt: boolean): Enemy | null {
    let best: Enemy | null = null;
    let bestScore = -Infinity;
    for (const e of this.enemies.list) {
      if (e.root.y < 60) continue;
      if (!bolt) {
        if (e.bar) continue;
        if (Phaser.Math.Distance.Between(p.x, p.y, e.root.x, e.root.y) > TUNING.archer.range) continue;
      }
      const heavy = bolt && (e.bar || e.kind === 'brute' || e.kind === 'captain') ? 1000 : 0;
      const score = heavy + e.root.y;
      if (score > bestScore) [best, bestScore] = [e, score];
    }
    return best;
  }

  /** Muzzle flash + recoil: the little bit of personality. */
  private flash(p: Post, bolt: boolean): void {
    const f = this.scene.add.circle(p.x, p.y - 6, bolt ? 12 : 7, 0xffffff, 0.9).setDepth(6);
    this.scene.tweens.add({ targets: f, scale: 1.8, alpha: 0, duration: 120, onComplete: () => f.destroy() });
    if (p.head) {
      p.head.y = 4;
      this.scene.tweens.add({ targets: p.head, y: 0, duration: bolt ? 220 : 110 });
    }
    if (bolt) this.scene.cameras.main.shake(70, 0.003);
  }
}
