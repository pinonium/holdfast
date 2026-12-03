import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, HEIGHT, COLORS, FONT } from '../../core/screen';
import { punch } from '../../core/juice';
import { perkLabel } from './perks';
import { loadBest, type Run } from './run';

export const GOLD_POS = { x: 22, y: 98 };

/** Night HUD: night label, gold, best record, and a large gate HP bar (no score/streak). */
export class Hud {
  private gateFill: Phaser.GameObjects.Rectangle;
  private gateLabel: Phaser.GameObjects.Text;
  private gold: Phaser.GameObjects.Text;
  private best: Phaser.GameObjects.Text;
  private readonly barW: number;
  private readonly barY: number;
  private root: Phaser.GameObjects.Container;

  constructor(private scene: Phaser.Scene, run: Run, rallySpace = false) {
    this.barW = rallySpace ? TUNING.champion.rallyBtn.x - TUNING.champion.rallyBtn.w / 2 - 28 : WIDTH - 36;
    this.barY = HEIGHT - 38;
    this.root = scene.add.container(0, 0).setDepth(30);
    const barBg = scene.add.rectangle(18, this.barY, this.barW, 20, 0x000000, 0.65).setOrigin(0, 0.5);
    this.gateFill = scene.add.rectangle(18, this.barY, this.barW, 20, COLORS.hpGood).setOrigin(0, 0.5);
    this.gateLabel = scene.add.text(18 + this.barW / 2, this.barY, '', {
      fontFamily: FONT,
      fontSize: '14px',
      color: '#ffffff',
      fontStyle: 'bold',
      stroke: '#0d0e11',
      strokeThickness: 3,
    }).setOrigin(0.5);
    const style = { fontFamily: FONT, fontSize: '16px', color: '#e6e6e6', fontStyle: 'bold' as const };
    const night = scene.add.text(14, 62, `NIGHT ${run.night}`, style);
    const bestRec = loadBest();
    this.best = scene.add.text(WIDTH - 14, 62, bestRec.night ? `Best Night ${bestRec.night}` : '', { ...style, fontSize: '14px', color: '#9ab89a' }).setOrigin(1, 0);
    const perk = scene.add.text(WIDTH - 14, 112, perkLabel(run.perks), { fontFamily: FONT, fontSize: '11px', color: '#ffe066' }).setOrigin(1, 0).setAlpha(0.85);
    const diamond = scene.add.rectangle(GOLD_POS.x, GOLD_POS.y, 10, 10, COLORS.full).setAngle(45);
    this.gold = scene.add.text(GOLD_POS.x + 12, GOLD_POS.y, '', { ...style, color: '#ffe066' }).setOrigin(0, 0.5);
    this.root.add([barBg, this.gateFill, this.gateLabel, night, this.best, perk, diamond, this.gold]);
    this.refresh(run);
    this.setGold(run.gold);
  }

  setVisible(visible: boolean): void {
    this.root.setVisible(visible);
  }

  refresh(run: Run): void {
    const hp = Math.max(0, run.hp);
    const f = hp / TUNING.gateHp;
    this.gateFill.width = this.barW * f;
    this.gateFill.setFillStyle(f > 0.35 ? COLORS.hpGood : COLORS.hpBad);
    this.gateLabel.setText(`GATE ${Math.round(hp)} / ${TUNING.gateHp}`);
  }

  setGold(n: number): void {
    this.gold.setText(String(n));
  }

  bumpGold(n: number): void {
    this.setGold(n);
    punch(this.scene, this.gold, 1.25);
  }
}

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