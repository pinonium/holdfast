import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, COLORS } from '../../core/screen';

/** Wall damage on the battlements (cracks + breach tint). HP bar lives on the HUD. */
export class GateVisual {
  private lastHp: number = TUNING.gateHp;
  private cracks: Phaser.GameObjects.Graphics;
  private gate: Phaser.GameObjects.Rectangle;
  private breach: Phaser.GameObjects.Rectangle;
  private merlons: Phaser.GameObjects.Graphics;

  constructor(private scene: Phaser.Scene) {
    this.cracks = scene.add.graphics().setDepth(8);
    this.merlons = scene.add.graphics().setDepth(7);
    this.breach = scene.add.rectangle(0, TUNING.gateY - 20, WIDTH, 28, 0xd9534f, 0).setOrigin(0, 0).setDepth(7);
    this.gate = scene.add.rectangle(0, TUNING.gateY, WIDTH, 14, COLORS.gate).setOrigin(0, 0.5).setDepth(6);
    this.paintMerlons(1);
  }

  setVisible(visible: boolean): void {
    this.cracks.setVisible(visible);
    this.gate.setVisible(visible);
    this.breach.setVisible(visible);
    this.merlons.setVisible(visible);
  }

  refresh(hp: number): void {
    this.lastHp = hp;
    const f = Math.max(0, hp / TUNING.gateHp);
    this.gate.setFillStyle(f < 0.25 ? 0xb83a3a : f < 0.55 ? 0x9a6a50 : COLORS.gate);
    this.breach.setAlpha((1 - f) * 0.55);
    this.paintMerlons(f);
    this.cracks.clear();
    if (f >= 0.98) return;
    const weight = 2 + Math.floor((1 - f) * 4);
    this.cracks.lineStyle(weight, 0x2a1818, 0.85);
    const n = Math.ceil((1 - f) * 8) + 2;
    for (let i = 0; i < n; i++) {
      const x = 24 + ((i * 97) % (WIDTH - 48));
      const dip = 6 + (1 - f) * 22;
      this.cracks.lineBetween(x, TUNING.gateY - 38, x + 10, TUNING.gateY - 38 + dip);
      this.cracks.lineBetween(x + 4, TUNING.gateY - 10, x - 6, TUNING.gateY + 4);
      if (f < 0.45) this.cracks.strokeCircle(x + 8, TUNING.gateY - 18, 3 + (1 - f) * 6);
    }
  }

  flashHit(): void {
    this.gate.setFillStyle(0xd9534f);
    this.scene.time.delayedCall(120, () => this.refresh(this.lastHp));
  }

  private paintMerlons(intact: number): void {
    this.merlons.clear();
    this.merlons.fillStyle(0x383d48, 1);
    const slots = Math.floor(WIDTH / 36);
    const broken = Math.floor((1 - intact) * slots);
    for (let i = 0, x = 8; x < WIDTH; x += 36, i++) {
      if (i >= broken) this.merlons.fillRect(x, TUNING.gateY - 52, 22, 12);
    }
  }

  /** Day screen: labeled before → after repair. */
  static drawRepairBar(scene: Phaser.Scene, parent: Phaser.GameObjects.Container, y: number, before: number, after: number): void {
    const w = WIDTH - 48;
    const label = scene.add.text(WIDTH / 2, y, 'GATE REPAIR', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '13px',
      color: '#c8ccd4',
      fontStyle: 'bold',
    }).setOrigin(0.5, 0);
    const base = scene.add.rectangle(24, y + 20, w, 16, 0x2a2e36).setOrigin(0).setStrokeStyle(2, 0x555b66);
    const oldW = (w * Math.max(0, before)) / TUNING.gateHp;
    const newW = (w * Math.max(0, after)) / TUNING.gateHp;
    const old = scene.add.rectangle(24, y + 20, oldW, 16, COLORS.hpBad).setOrigin(0);
    const neu = scene.add.rectangle(24, y + 20, oldW, 16, COLORS.hpGood).setOrigin(0);
    const cap = scene.add.text(WIDTH / 2, y + 42, `${Math.round(before)} HP  →  ${Math.round(after)} HP  (+${TUNING.repairBetweenNights} dawn repair)`, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '14px',
      color: '#9fd0a0',
      fontStyle: 'bold',
      align: 'center',
      wordWrap: { width: WIDTH - 40 },
    }).setOrigin(0.5, 0);
    parent.add([label, base, old, neu, cap]);
    scene.tweens.add({ targets: neu, width: newW, duration: 700, ease: 'Cubic.easeOut' });
  }
}