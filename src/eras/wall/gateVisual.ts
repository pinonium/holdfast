import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, COLORS, FONT } from '../../core/screen';

/** Gate wall readout: cracks + HP bar above the battlements (visible during night). */
export class GateVisual {
  private lastHp: number = TUNING.gateHp;
  private fill: Phaser.GameObjects.Rectangle;
  private label: Phaser.GameObjects.Text;
  private cracks: Phaser.GameObjects.Graphics;
  private gate: Phaser.GameObjects.Rectangle;
  private barW = WIDTH - 52;

  constructor(private scene: Phaser.Scene) {
    const y = TUNING.gateY - 18;
    scene.add.rectangle(26, y, this.barW, 10, 0x000000, 0.45).setOrigin(0, 0.5).setDepth(7);
    this.fill = scene.add.rectangle(26, y, this.barW, 10, COLORS.hpGood).setOrigin(0, 0.5).setDepth(8);
    this.label = scene.add
      .text(WIDTH / 2, y, '', { fontFamily: FONT, fontSize: '10px', color: '#0d0e11', fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(9);
    this.cracks = scene.add.graphics().setDepth(8);
    this.gate = scene.add.rectangle(0, TUNING.gateY, WIDTH, 10, COLORS.gate).setOrigin(0, 0.5).setDepth(6);
  }

  refresh(hp: number): void {
    this.lastHp = hp;
    const f = Math.max(0, hp / TUNING.gateHp);
    this.fill.width = this.barW * f;
    this.fill.setFillStyle(f > 0.35 ? COLORS.hpGood : COLORS.hpBad);
    this.label.setText(`GATE ${Math.max(0, Math.round(hp))}/${TUNING.gateHp}`);
    this.gate.setFillStyle(f < 0.25 ? 0xb83a3a : f < 0.55 ? 0x9a6a50 : COLORS.gate);
    this.cracks.clear();
    if (f >= 0.98) return;
    this.cracks.lineStyle(2, 0x3a2020, 0.35 + (1 - f) * 0.45);
    const n = Math.ceil((1 - f) * 6);
    for (let i = 0; i < n; i++) {
      const x = 40 + (i * 73) % (WIDTH - 80);
      this.cracks.lineBetween(x, TUNING.gateY - 8, x + 12, TUNING.gateY + 6);
      if (f < 0.5) this.cracks.lineBetween(x + 6, TUNING.gateY - 2, x - 8, TUNING.gateY + 10);
    }
  }

  flashHit(): void {
    this.gate.setFillStyle(0xd9534f);
    this.scene.time.delayedCall(90, () => this.refresh(this.lastHp));
  }

  /** Day screen: show repair from `before` to `after` (animated). */
  static drawRepairBar(scene: Phaser.Scene, parent: Phaser.GameObjects.Container, y: number, before: number, after: number): void {
    const w = WIDTH - 60;
    const base = scene.add.rectangle(30, y, w, 12, 0x2a2e36).setOrigin(0).setStrokeStyle(1, 0x555b66);
    const oldW = (w * Math.max(0, before)) / TUNING.gateHp;
    const newW = (w * Math.max(0, after)) / TUNING.gateHp;
    const old = scene.add.rectangle(30, y, oldW, 12, COLORS.hpBad).setOrigin(0);
    const neu = scene.add.rectangle(30, y, oldW, 12, COLORS.hpGood).setOrigin(0);
    const cap = scene.add
      .text(WIDTH / 2, y + 18, `Gate ${Math.round(before)} → ${Math.round(after)} (+${TUNING.repairBetweenNights})`, {
        fontFamily: FONT,
        fontSize: '12px',
        color: '#9fd0a0',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0);
    parent.add([base, old, neu, cap]);
    scene.tweens.add({ targets: neu, width: newW, duration: 650, ease: 'Cubic.easeOut' });
  }
}