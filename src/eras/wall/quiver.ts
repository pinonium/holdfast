import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { COLORS, FONT } from '../../core/screen';
import { floatText, punch } from '../../core/juice';

const BAR_W = 150;

/**
 * Arrows in the quiver + active reload.
 * Empty (or tap the ground) = reload starts. A marker sweeps the bar:
 * tap inside the bright sweet spot = instant reload and a HOT quiver; tap outside = jam (slow).
 */
export class Quiver {
  ammo: number = TUNING.quiverSize;
  hot = false; // current quiver came from a perfect reload
  reloading = false;
  private jammed = false;
  private t = 0; // reload progress 0..1 (or jam time left)
  private ticks: Phaser.GameObjects.Rectangle[] = [];
  private barGroup: Phaser.GameObjects.Container;
  private marker: Phaser.GameObjects.Rectangle;
  private barBg: Phaser.GameObjects.Rectangle;
  private label: Phaser.GameObjects.Text;

  constructor(private scene: Phaser.Scene, x: number, y: number) {
    for (let i = 0; i < TUNING.quiverSize; i++) {
      this.ticks.push(scene.add.rectangle(x + 34 + i * 9, y, 5, 22, COLORS.arrow).setOrigin(0, 1));
    }
    this.barGroup = scene.add.container(x, y - 78).setDepth(20).setVisible(false);
    this.barBg = scene.add.rectangle(0, 0, BAR_W, 16, 0x000000, 0.6).setStrokeStyle(2, 0xffffff, 0.5);
    const sweet = scene.add
      .rectangle(-BAR_W / 2 + BAR_W * TUNING.sweetStart, 0, BAR_W * (TUNING.sweetEnd - TUNING.sweetStart), 16, COLORS.full, 0.8)
      .setOrigin(0, 0.5);
    this.marker = scene.add.rectangle(-BAR_W / 2, 0, 4, 26, COLORS.white);
    this.label = scene.add
      .text(0, -22, 'RELOAD - tap in the gold', { fontFamily: FONT, fontSize: '14px', color: '#e6e6e6' })
      .setOrigin(0.5);
    this.barGroup.add([this.barBg, sweet, this.marker, this.label]);
    this.render();
  }

  /** Use one arrow. Returns false if none left. */
  take(): boolean {
    if (this.reloading || this.ammo <= 0) return false;
    this.ammo--;
    if (this.ammo === 0) this.startReload();
    this.render();
    return true;
  }

  startReload(): void {
    if (this.reloading || this.ammo === TUNING.quiverSize) return;
    this.reloading = true;
    this.jammed = false;
    this.t = 0;
    this.hot = false;
    this.barGroup.setVisible(true);
    this.label.setText('RELOAD - tap in the gold');
    this.render();
  }

  /** A tap while reloading. */
  attempt(): 'perfect' | 'jam' | 'ignored' {
    if (!this.reloading || this.jammed) return 'ignored';
    if (this.t >= TUNING.sweetStart && this.t <= TUNING.sweetEnd) {
      this.finish(true);
      return 'perfect';
    }
    this.jammed = true;
    this.t = TUNING.jamSec;
    this.label.setText('JAMMED');
    this.barBg.setFillStyle(COLORS.hpBad, 0.6);
    return 'jam';
  }

  update(dt: number): void {
    if (!this.reloading) return;
    if (this.jammed) {
      this.t -= dt;
      if (this.t <= 0) this.finish(false);
      return;
    }
    this.t += dt / TUNING.reloadSec;
    this.marker.x = -BAR_W / 2 + BAR_W * Math.min(1, this.t);
    if (this.t >= 1) this.finish(false);
  }

  /** Where the marker is (0..1), for the test bot. */
  get position(): number {
    return this.jammed ? -1 : this.t;
  }

  private finish(perfect: boolean): void {
    this.reloading = false;
    this.jammed = false;
    this.ammo = TUNING.quiverSize;
    this.hot = perfect;
    this.barGroup.setVisible(false);
    this.barBg.setFillStyle(0x000000, 0.6);
    if (perfect) {
      const p = this.barGroup;
      floatText(this.scene, p.x, p.y, 'PERFECT! hot arrows', '#ffa53a', 20);
    }
    this.render();
    this.ticks.forEach((t) => punch(this.scene, t, 1.4));
  }

  /** Redraw the arrow ticks (orange = hot). */
  render(): void {
    this.ticks.forEach((t, i) => {
      t.setVisible(i < this.ammo);
      t.setFillStyle(this.hot ? COLORS.hot : COLORS.arrow);
    });
  }
}
