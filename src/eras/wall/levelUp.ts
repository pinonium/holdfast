import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, HEIGHT, FONT } from '../../core/screen';
import { rollSkills, skillInfo, champStats, type ChampData, type SkillId } from './championStats';
import { CHAMP_COLOR } from './champion';

/**
 * "<Name> reached Lv N - pick one": three cards, tap one. Shown at the start of the Day,
 * once per level gained last night. Never during a night (no mid-fight pause).
 */
export class LevelUpPick {
  readonly offers: SkillId[];
  private ui: Phaser.GameObjects.Container;
  private armed = false;

  constructor(
    private scene: Phaser.Scene,
    private champ: ChampData,
    private onDone: () => void,
  ) {
    this.offers = rollSkills(champ);
    this.ui = scene.add.container(0, 0).setDepth(90);
    this.draw();
    scene.time.delayedCall(TUNING.tapDelayMs, () => (this.armed = true));
  }

  pick(i: number): boolean {
    const id = this.offers[i];
    if (!id) return false;
    this.champ.skills[id] = (this.champ.skills[id] ?? 0) + 1;
    this.champ.pending--;
    this.ui.destroy();
    this.onDone();
    return true;
  }

  private draw(): void {
    const s = this.scene;
    const c = this.champ;
    const text = (x: number, y: number, t: string, size: number, color = '#e6e6e6', bold = false) =>
      this.ui.add(s.add.text(x, y, t, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', fontStyle: bold ? 'bold' : '' }).setOrigin(0.5));
    this.ui.add(s.add.rectangle(0, 0, WIDTH, HEIGHT, 0x120c1f, 0.95).setOrigin(0).setInteractive());
    const level = c.level - c.pending + 1;
    const title = s.add.text(WIDTH / 2, 150, `${c.name.toUpperCase()} — LEVEL ${level}!`, { fontFamily: FONT, fontSize: '28px', color: '#d6b3ff', fontStyle: 'bold' }).setOrigin(0.5);
    this.ui.add(title);
    s.tweens.add({ targets: title, scale: { from: 0.5, to: 1 }, duration: 260, ease: 'Back.easeOut' });
    text(WIDTH / 2, 196, 'earned in the field — pick one', 16, '#c8ccd4');
    this.ui.add(s.add.rectangle(WIDTH / 2, 90, 30, 34, 0xc3c9d3).setStrokeStyle(3, CHAMP_COLOR));
    this.ui.add(s.add.triangle(WIDTH / 2, 66, -8, 6, 0, -6, 8, 6, 0xffe066));

    this.offers.forEach((id, i) => {
      const x = 18 + i * 142;
      const y = 240;
      const info = skillInfo(id, c.skills[id] ?? 0);
      const card = s.add.rectangle(x, y, 130, 190, 0x2a2e36).setOrigin(0).setStrokeStyle(2, CHAMP_COLOR);
      this.ui.add(card);
      text(x + 65, y + 30, info.name, 16, '#ffffff', true);
      text(x + 65, y + 100, info.text, 13);
      text(x + 65, y + 166, 'TAP', 13, '#d6b3ff', true);
      card.setInteractive().on('pointerup', () => this.armed && this.pick(i));
    });

    const st = champStats(c);
    const now = [`dmg ${st.damage.toFixed(1)}`, `${(1 / st.swing).toFixed(1)} swings/s`, `hp ${st.maxHp}`];
    text(WIDTH / 2, 470, `now: ${now.join('  ·  ')}`, 13, '#9aa0aa');
    text(WIDTH / 2, 494, `${c.kills} foes slain`, 13, '#9aa0aa');
    if (c.pending > 1) text(WIDTH / 2, 524, `${c.pending - 1} more pick${c.pending > 2 ? 's' : ''} after this`, 14, '#d6b3ff');
  }
}
