import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { COLORS, FONT } from '../../core/screen';
import { floatText, punch } from '../../core/juice';
import type { HeroStats } from './perks';

const TOP = -Math.PI / 2; // ring starts at 12 o'clock and sweeps clockwise

/**
 * Arrows in the quiver + active reload, drawn where your eyes are: a ring around the pointer
 * (or your last tap on touch). Tap while the sweep is in the gold arc = instant reload and a HOT
 * quiver; tap outside = short jam. Ticks by the hero show the count too.
 */
export class Quiver {
  ammo: number;
  hot = false;
  reloading = false;
  private jammed = false;
  private t = 0; // reload progress 0..1, or jam time left
  private px = 225;
  private py = 400;
  private ticks: Phaser.GameObjects.Rectangle[] = [];
  private ring: Phaser.GameObjects.Graphics;
  private count: Phaser.GameObjects.Text;

  constructor(private scene: Phaser.Scene, x: number, y: number, private stats: HeroStats) {
    this.ammo = stats.quiverSize;
    for (let i = 0; i < stats.quiverSize; i++) {
      this.ticks.push(scene.add.rectangle(x + 34 + i * 8, y, 4, 22, COLORS.arrow).setOrigin(0, 1));
    }
    this.ring = scene.add.graphics().setDepth(40);
    this.count = scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: '13px', color: '#e6e6e6', fontStyle: 'bold' }).setDepth(40).setAlpha(0.6);
    this.render();
  }

  /** Where the ring and count follow (pointer hover on desktop, last touch on phones). */
  setPointer(x: number, y: number): void {
    this.px = x;
    this.py = y;
  }

  take(): boolean {
    if (this.reloading || this.ammo <= 0) return false;
    this.ammo--;
    if (this.ammo === 0) this.startReload();
    this.render();
    return true;
  }

  startReload(): void {
    if (this.reloading || this.ammo === this.stats.quiverSize) return;
    this.reloading = true;
    this.jammed = false;
    this.t = 0;
    this.hot = false;
    this.render();
  }

  attempt(): 'perfect' | 'jam' | 'ignored' {
    if (!this.reloading || this.jammed) return 'ignored';
    if (this.t >= this.stats.sweetStart && this.t <= this.stats.sweetEnd) {
      this.finish(true);
      return 'perfect';
    }
    this.jammed = true;
    this.t = TUNING.jamSec;
    return 'jam';
  }

  update(dt: number): void {
    if (this.reloading) {
      if (this.jammed) {
        this.t -= dt;
        if (this.t <= 0) this.finish(false);
      } else {
        this.t += dt / TUNING.reloadSec;
        if (this.t >= 1) this.finish(false);
      }
    }
    this.drawRing();
  }

  /** Reload marker 0..1 (-1 while jammed), for the test bot. */
  get position(): number {
    return this.jammed ? -1 : this.t;
  }

  private drawRing(): void {
    const g = this.ring;
    const R = TUNING.reloadRingRadius;
    g.clear();
    this.count.setPosition(this.px + 16, this.py + 12);
    if (!this.reloading) return;
    const arc = (from: number, to: number, w: number, color: number, a: number) => {
      g.lineStyle(w, color, a);
      g.beginPath();
      g.arc(this.px, this.py, R, TOP + from * Math.PI * 2, TOP + to * Math.PI * 2, false);
      g.strokePath();
    };
    if (this.jammed) {
      arc(0, this.t / TUNING.jamSec, 5, COLORS.hpBad, 0.8);
      return;
    }
    arc(0, 1, 5, 0x000000, 0.45);
    arc(this.stats.sweetStart, this.stats.sweetEnd, 7, COLORS.full, 0.95);
    arc(0, this.t, 3, COLORS.white, 0.7);
    const a = TOP + this.t * Math.PI * 2;
    g.fillStyle(COLORS.white, 1);
    g.fillCircle(this.px + Math.cos(a) * R, this.py + Math.sin(a) * R, 5);
  }

  private finish(perfect: boolean): void {
    this.reloading = false;
    this.jammed = false;
    this.ammo = this.stats.quiverSize;
    this.hot = perfect;
    if (perfect) floatText(this.scene, this.px, this.py - 44, 'PERFECT! hot arrows', '#ffa53a', 18);
    this.render();
    this.ticks.forEach((t) => punch(this.scene, t, 1.4));
  }

  render(): void {
    this.ticks.forEach((t, i) => {
      t.setVisible(i < this.ammo);
      t.setFillStyle(this.hot ? COLORS.hot : COLORS.arrow);
    });
    this.count.setText(this.reloading ? '' : String(this.ammo));
    this.count.setColor(this.hot ? '#ffa53a' : this.ammo <= 2 ? '#ff6b5e' : '#e6e6e6');
  }
}
