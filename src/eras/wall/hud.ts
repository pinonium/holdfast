import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, HEIGHT, COLORS, FONT } from '../../core/screen';
import { punch } from '../../core/juice';
import type { Run } from './run';

const BAR_W = WIDTH - 40;

/** Gate HP bar, night label, score, and streak multiplier. */
export class Hud {
  private bar: Phaser.GameObjects.Rectangle;
  private hpText: Phaser.GameObjects.Text;
  private score: Phaser.GameObjects.Text;
  private mult: Phaser.GameObjects.Text;
  private lastMult = 1;

  constructor(private scene: Phaser.Scene, run: Run) {
    const y = HEIGHT - 30;
    scene.add.rectangle(20, y, BAR_W, 14, 0x000000, 0.5).setOrigin(0, 0.5);
    this.bar = scene.add.rectangle(20, y, BAR_W, 14, COLORS.hpGood).setOrigin(0, 0.5);
    this.hpText = scene.add.text(20, y - 22, '', { fontFamily: FONT, fontSize: '13px', color: '#9aa0aa' }).setOrigin(0, 0.5);
    const style = { fontFamily: FONT, fontSize: '16px', color: '#e6e6e6', fontStyle: 'bold' };
    scene.add.text(14, 64, `NIGHT ${run.night}`, style).setDepth(30);
    this.score = scene.add.text(WIDTH - 14, 64, '', style).setOrigin(1, 0).setDepth(30);
    this.mult = scene.add
      .text(WIDTH - 14, 86, '', { ...style, fontSize: '22px', color: '#ffe066' })
      .setOrigin(1, 0)
      .setDepth(30);
    this.refresh(run);
  }

  refresh(run: Run): void {
    const f = Math.max(0, run.hp / TUNING.gateHp);
    this.bar.width = BAR_W * f;
    this.bar.setFillStyle(f > 0.35 ? COLORS.hpGood : COLORS.hpBad);
    this.hpText.setText(`GATE ${Math.max(0, Math.round(run.hp))}`);
    this.score.setText(String(run.score));
    this.mult.setText(run.mult > 1 ? `x${run.mult}` : '');
    if (run.mult > this.lastMult) punch(this.scene, this.mult, 1.6);
    this.lastMult = run.mult;
  }
}
