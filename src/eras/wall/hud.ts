import Phaser from 'phaser';
import { WIDTH, COLORS } from '../../core/screen';

const BAR_W = WIDTH - 40;

/** Gate HP bar and night timer. */
export class Hud {
  private bar: Phaser.GameObjects.Rectangle;
  private timer: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, y: number) {
    scene.add.rectangle(20, y, BAR_W, 14, 0x000000, 0.5).setOrigin(0, 0.5);
    this.bar = scene.add.rectangle(20, y, BAR_W, 14, COLORS.hpGood).setOrigin(0, 0.5);
    this.timer = scene.add
      .text(WIDTH / 2, 36, '', { fontFamily: 'system-ui, sans-serif', fontSize: '40px', color: '#e6e6e6', fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(10);
  }

  setHp(frac: number): void {
    const f = Math.max(0, frac);
    this.bar.width = BAR_W * f;
    this.bar.setFillStyle(f > 0.35 ? COLORS.hpGood : COLORS.hpBad);
  }

  setTimeLeft(seconds: number): void {
    const s = Math.max(0, Math.ceil(seconds));
    this.timer.setText(String(s));
    this.timer.setColor(s <= 10 ? '#ff6b5e' : '#e6e6e6');
    this.timer.setScale(s <= 10 && seconds % 1 > 0.8 ? 1.15 : 1); // heartbeat in the last 10s
  }
}
