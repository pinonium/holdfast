import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { COLORS } from '../../core/screen';
import type { Enemies, Enemy, HitResult } from './enemies';
import type { Projectiles } from './projectiles';
import type { Owner } from './run';
import type { CampData } from './campState';
import { activeTowers } from './campState';

interface Tower {
  x: number;
  y: number;
  level: number;
  cooldown: number;
  target: Enemy | null;
  aimLeft: number;
}

/** Watchtowers placed in the camp fire during the night. */
export class CampTurrets {
  private towers: Tower[] = [];
  private lines: Phaser.GameObjects.Graphics;

  constructor(
    private scene: Phaser.Scene,
    private enemies: Enemies,
    private shots: Projectiles,
    _onHit: (e: Enemy, r: HitResult, owner: Owner) => void,
  ) {
    this.lines = scene.add.graphics().setDepth(5);
  }

  sync(camp: CampData | null): void {
    this.towers = activeTowers(camp ?? { dawns: 0, palisade: false, plots: [] }).map((t) => ({
      ...t,
      cooldown: 0.3,
      target: null,
      aimLeft: 0,
    }));
  }

  /** True while a tower is drawing an aim line (playtest screenshots). */
  aiming(): boolean {
    return this.towers.some((t) => t.target && t.aimLeft > 0);
  }

  update(dt: number): void {
    this.lines.clear();
    const cfg = TUNING.camp.tower;
    for (const t of this.towers) {
      t.cooldown -= dt;
      if (t.target && !this.enemies.list.includes(t.target)) t.target = null;
      if (!t.target) {
        if (t.cooldown > 0) continue;
        t.target = this.pick(t);
        t.aimLeft = cfg.aimSec;
        if (!t.target) continue;
      }
      const e = t.target;
      const flight = Phaser.Math.Distance.Between(t.x, t.y, e.root.x, e.root.y) / cfg.boltSpeed;
      const ty = e.root.y + e.speed * e.slow * (flight + Math.max(0, t.aimLeft));
      this.lines.lineStyle(2, COLORS.hpBad, 0.55);
      this.lines.lineBetween(t.x, t.y - 20, e.root.x, ty);
      t.aimLeft -= dt;
      if (t.aimLeft > 0) continue;
      const angle = Math.atan2(ty - (t.y - 20), e.root.x - t.x);
      const lv = t.level - 1;
      this.shots.fire({
        x: t.x,
        y: t.y - 20,
        angle,
        speed: cfg.boltSpeed,
        range: cfg.range,
        pierce: 0,
        damage: cfg.damage[lv] ?? 2,
        strong: true,
        owner: 'defense',
        color: 0xffb878,
        len: 30,
        width: 7,
      });
      t.cooldown = cfg.interval[lv] ?? 1.4;
      t.target = null;
      const flash = this.scene.add.circle(t.x, t.y - 28, 14, 0xffe066, 0.85).setDepth(8);
      this.scene.tweens.add({ targets: flash, scale: 2.2, alpha: 0, duration: 160, onComplete: () => flash.destroy() });
    }
  }

  private pick(t: Tower): Enemy | null {
    let best: Enemy | null = null;
    let bestY = -Infinity;
    const r = TUNING.camp.tower.range;
    for (const e of this.enemies.list) {
      if (e.root.y < 50) continue;
      const d = Phaser.Math.Distance.Between(t.x, t.y, e.root.x, e.root.y);
      if (d > r) continue;
      if (e.root.y > bestY) {
        best = e;
        bestY = e.root.y;
      }
    }
    return best;
  }
}