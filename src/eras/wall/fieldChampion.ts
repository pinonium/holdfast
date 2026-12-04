import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { FONT } from '../../core/screen';
import { floatText } from '../../core/juice';
import type { Enemies, Enemy, HitResult } from './enemies';
import type { Run } from './run';
import { Champion } from './champion';
import { ChampionAI } from './championAI';
import { RallyButton } from './rallyButton';
import { xpNeed } from './championStats';

/**
 * Wires the hired Champion into a night: the body on the field, its brain, and the RALLY button.
 * If the Champion is wounded and untended it rests in the keep tonight (no body, button says RESTING).
 */
export class FieldChampion {
  readonly unit: Champion | null = null;
  readonly ai: ChampionAI | null = null;
  private button: RallyButton;
  private restLabel: Phaser.GameObjects.Text | null = null;

  constructor(
    private scene: Phaser.Scene,
    private run: Run,
    enemies: Enemies,
    onHit: (e: Enemy, r: HitResult) => void,
  ) {
    const data = run.champ!;
    if (run.champFights) {
      this.unit = new Champion(scene, data);
      this.ai = new ChampionAI(this.unit, enemies, onHit, () => this.fell(), run.eraCleared || run.outpostSecured);
    } else {
      this.restLabel = scene.add
        .text(TUNING.champion.rallyBtn.x, TUNING.gateY - 66, `${data.name} rests\nin the keep`, { fontFamily: FONT, fontSize: '11px', color: '#d6b3ff', align: 'center' })
        .setOrigin(0.5)
        .setDepth(9)
        .setAlpha(0.8);
    }
    this.button = new RallyButton(scene, data.name, () => this.rally());
    this.updateButton();
  }

  /** Hide field champion + rally UI during camp dawns. */
  setVisible(visible: boolean): void {
    this.button.setVisible(visible);
    this.restLabel?.setVisible(visible);
    this.unit?.setVisible(visible);
  }

  rally(): boolean {
    return this.ai?.rally() ?? false;
  }

  /** Wound the Champion directly (test hook). */
  hurt(n: number): boolean {
    if (!this.unit?.hurt(n)) return false;
    this.fell();
    return true;
  }

  update(dt: number): void {
    this.ai?.update(dt);
    this.updateButton();
  }

  /** Banner: wall defenders near the Champion fire faster. */
  rateAt(x: number): number {
    return this.unit?.rateAt(x) ?? 1;
  }

  refresh(levelsGained: number): void {
    if (!this.unit) return;
    if (levelsGained) this.unit.levelUp();
    else this.unit.refresh();
  }

  /** For window.holdfast.state(). */
  state() {
    const c = this.run.champ!;
    const u = this.unit;
    return {
      name: c.name,
      level: c.level,
      xp: Math.round(c.xp * 10) / 10,
      xpNeed: xpNeed(c.level),
      pending: c.pending,
      kills: c.kills,
      falls: c.falls,
      skills: { ...c.skills },
      wounded: c.wounded,
      resting: !u,
      hp: u ? Math.max(0, Math.round(u.hp)) : 0,
      maxHp: u?.stats.maxHp ?? 0,
      down: u?.down ?? false,
      engaged: this.ai?.engaged ?? 0,
      mode: this.ai?.mode ?? 'rest',
      x: u ? Math.round(u.x) : null,
      y: u ? Math.round(u.y) : null,
      rallyCd: Math.round((this.ai?.rallyCd ?? 0) * 10) / 10,
      rallyReady: this.ai?.rallyReady ?? false,
      rallying: (this.ai?.rallyLeft ?? 0) > 0,
    };
  }

  private fell(): void {
    this.run.champFellTonight = true;
    if (this.run.champ!.falls === 0) floatText(this.scene, 225, 300, 'Your Champion has fallen!', '#ff8a8a', 22);
  }

  private updateButton(): void {
    const ai = this.ai;
    if (!ai) return this.button.update(0, 1, 'rest');
    const state = this.unit!.down ? 'down' : ai.rallyLeft > 0 ? 'busy' : 'ok';
    this.button.update(ai.rallyCd, this.unit!.stats.rallyCd, state);
  }
}
