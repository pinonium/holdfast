import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, HEIGHT, COLORS, FONT } from '../../core/screen';
import { punch } from '../../core/juice';
import { perkLabel } from './perks';
import type { Run } from './run';

export const GOLD_POS = { x: 22, y: 98 }; // where gold flies to

/** Gate HP, night label, gold, score, multiplier, and owned hero cards. */
export class Hud {
  private bar: Phaser.GameObjects.Rectangle;
  private hpText: Phaser.GameObjects.Text;
  private score: Phaser.GameObjects.Text;
  private mult: Phaser.GameObjects.Text;
  private gold: Phaser.GameObjects.Text;
  private lastMult = 1;
  private barW: number;

  /** `rallySpace` shortens the gate bar to leave the bottom-right corner for the RALLY button. */
  constructor(private scene: Phaser.Scene, run: Run, rallySpace = false) {
    const y = HEIGHT - 30;
    const BAR_W = (this.barW = rallySpace ? TUNING.champion.rallyBtn.x - TUNING.champion.rallyBtn.w / 2 - 34 : WIDTH - 40);
    scene.add.rectangle(20, y, BAR_W, 14, 0x000000, 0.5).setOrigin(0, 0.5);
    this.bar = scene.add.rectangle(20, y, BAR_W, 14, COLORS.hpGood).setOrigin(0, 0.5);
    this.hpText = scene.add.text(20 + BAR_W / 2, y, '', { fontFamily: FONT, fontSize: '11px', color: '#0d0e11', fontStyle: 'bold' }).setOrigin(0.5);
    scene.add
      .text(WIDTH - 14, 112, perkLabel(run.perks), { fontFamily: FONT, fontSize: '11px', color: '#ffe066' })
      .setOrigin(1, 0)
      .setDepth(30)
      .setAlpha(0.8);
    const style = { fontFamily: FONT, fontSize: '16px', color: '#e6e6e6', fontStyle: 'bold' };
    scene.add.text(14, 62, `NIGHT ${run.night}`, style).setDepth(30);
    scene.add.rectangle(GOLD_POS.x, GOLD_POS.y, 10, 10, COLORS.full).setAngle(45).setDepth(30);
    this.gold = scene.add.text(GOLD_POS.x + 12, GOLD_POS.y, '', { ...style, color: '#ffe066' }).setOrigin(0, 0.5).setDepth(30);
    this.score = scene.add.text(WIDTH - 14, 62, '', style).setOrigin(1, 0).setDepth(30);
    this.mult = scene.add
      .text(WIDTH - 14, 84, '', { ...style, fontSize: '22px', color: '#ffe066' })
      .setOrigin(1, 0)
      .setDepth(30);
    this.refresh(run);
    this.setGold(run.gold);
  }

  refresh(run: Run): void {
    const f = Math.max(0, run.hp / TUNING.gateHp);
    this.bar.width = this.barW * f;
    this.bar.setFillStyle(f > 0.35 ? COLORS.hpGood : COLORS.hpBad);
    this.hpText.setText(`GATE ${Math.max(0, Math.round(run.hp))}`);
    this.score.setText(String(run.score));
    this.mult.setText(run.mult > 1 ? `x${run.mult}` : '');
    if (run.mult > this.lastMult) punch(this.scene, this.mult, 1.6);
    this.lastMult = run.mult;
  }

  /** Called as flying gold lands, so the counter ticks up with the coins. */
  setGold(n: number): void {
    this.gold.setText(String(n));
  }

  bumpGold(n: number): void {
    this.setGold(n);
    punch(this.scene, this.gold, 1.25);
  }
}

/** A few coins fly from a kill to the gold counter; `onLand` fires when they arrive. */
export function flyGold(scene: Phaser.Scene, x: number, y: number, amount: number, onLand: () => void): void {
  const n = Math.min(4, Math.max(1, Math.ceil(amount / 3)));
  for (let i = 0; i < n; i++) {
    const coin = scene.add.rectangle(x + (i - n / 2) * 6, y, 7, 7, COLORS.full).setAngle(45).setDepth(45);
    scene.tweens.add({
      targets: coin,
      x: GOLD_POS.x,
      y: GOLD_POS.y,
      delay: i * 40,
      duration: 420,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        coin.destroy();
        if (i === n - 1) onLand();
      },
    });
  }
}
