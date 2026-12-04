import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { FONT } from '../../core/screen';
import { floatText, punch } from '../../core/juice';
import { champStats, xpNeed, type ChampData, type ChampStats } from './championStats';

const C = TUNING.champion;
export const CHAMP_COLOR = 0x9b6bff; // the shipped Champion's purple, kept as the cape and banner
const STEEL = 0xc3c9d3;
const GOLD = 0xffe066;

/**
 * The hired Champion as a body in the field (restored from the shipped wall Champion:
 * same purple, crown, level badge and XP bar). A gray-box knight - helm, crown, purple cape,
 * shield and sword - with an HP bar, who walks, swings, falls and gets back up at dawn.
 * The brain that moves and fights is in championAI.ts.
 */
export class Champion {
  readonly root: Phaser.GameObjects.Container;
  stats: ChampStats;
  hp: number;
  down = false;
  private figure: Phaser.GameObjects.Container;
  private sword: Phaser.GameObjects.Rectangle;
  private torso: Phaser.GameObjects.Rectangle;
  private hpBar: Phaser.GameObjects.Rectangle;
  private xpBar: Phaser.GameObjects.Rectangle;
  private badge: Phaser.GameObjects.Text;
  private aura: Phaser.GameObjects.Graphics;
  private bob = 0;

  constructor(
    private scene: Phaser.Scene,
    readonly data: ChampData,
  ) {
    this.stats = champStats(data);
    this.hp = this.stats.maxHp;
    this.aura = scene.add.graphics().setDepth(3);
    this.root = scene.add.container(C.idleX, C.idleY).setDepth(9);
    const shadow = scene.add.ellipse(0, 15, 30, 9, 0x000000, 0.4);
    this.figure = scene.add.container(0, 0).setScale(1.2);
    const cape = scene.add.triangle(0, 4, -12, -10, 12, -10, 0, 16, CHAMP_COLOR).setStrokeStyle(1, 0x000000, 0.4);
    this.torso = scene.add.rectangle(0, 2, 16, 18, STEEL).setStrokeStyle(2, 0x2a2e36);
    const head = scene.add.circle(0, -13, 7, STEEL).setStrokeStyle(2, 0x2a2e36);
    const visor = scene.add.rectangle(0, -13, 8, 2, 0x2a2e36);
    const crown = scene.add.triangle(0, -23, -6, 4, -3, -3, 0, 2, GOLD).setOrigin(0.5);
    const crown2 = scene.add.triangle(0, -23, 0, 2, 3, -3, 6, 4, GOLD).setOrigin(0.5);
    const shield = scene.add.rectangle(-11, 4, 9, 14, CHAMP_COLOR).setStrokeStyle(2, GOLD);
    this.sword = scene.add.rectangle(10, 0, 3, 24, 0xf2f2f2).setOrigin(0.5, 1).setStrokeStyle(1, 0x555555);
    const hilt = scene.add.rectangle(10, 0, 9, 3, GOLD);
    this.figure.add([cape, this.torso, head, visor, crown, crown2, shield, this.sword, hilt]);
    const hpBack = scene.add.rectangle(-18, -34, 36, 5, 0x000000, 0.7).setOrigin(0, 0.5);
    this.hpBar = scene.add.rectangle(-18, -34, 36, 5, 0x6fbf73).setOrigin(0, 0.5);
    this.xpBar = scene.add.rectangle(-18, -30, 0, 2, 0xd6b3ff).setOrigin(0, 0.5);
    this.badge = scene.add
      .text(0, -46, '', { fontFamily: FONT, fontSize: '11px', color: '#ffffff', fontStyle: 'bold', backgroundColor: '#5a3d99' })
      .setOrigin(0.5)
      .setPadding(4, 1, 4, 1);
    this.root.add([shadow, this.figure, hpBack, this.hpBar, this.xpBar, this.badge]);
    this.refresh();
  }

  get x(): number {
    return this.root.x;
  }
  get y(): number {
    return this.root.y;
  }

  destroy(): void {
    this.root.destroy();
    this.aura.destroy();
  }

  /** Wall-defense reload multiplier at slot x (Banner: defenders near the Champion fire faster). */
  rateAt(x: number): number {
    if (!this.stats.banner || this.down || Math.abs(x - this.x) > C.bannerRange) return 1;
    return C.bannerMult[this.stats.banner - 1];
  }

  /** Badge, HP and XP bars from the Run's data. */
  refresh(): void {
    const d = this.data;
    this.badge.setText(`${d.name} · Lv ${d.level}${d.pending ? ' ▲' : ''}`);
    const f = Math.max(0, this.hp / this.stats.maxHp);
    this.hpBar.width = 36 * f;
    this.hpBar.setFillStyle(f > 0.35 ? 0x6fbf73 : 0xd9534f);
    this.xpBar.width = d.level >= C.maxLevel ? 36 : 36 * Math.min(1, d.xp / xpNeed(d.level));
  }

  levelUp(): void {
    floatText(this.scene, this.x, this.y - 64, 'LEVEL UP!', '#d6b3ff', 18);
    punch(this.scene, this.badge, 1.6);
    const ring = this.scene.add.circle(this.x, this.y, 20, CHAMP_COLOR, 0).setStrokeStyle(3, 0xd6b3ff).setDepth(7);
    this.scene.tweens.add({ targets: ring, scale: 3, alpha: 0, duration: 400, onComplete: () => ring.destroy() });
    this.refresh();
  }

  /** Walk animation + facing; call each frame with how far it moved. */
  walk(dx: number, dist: number, dt: number): void {
    if (Math.abs(dx) > 0.3) this.figure.scaleX = dx < 0 ? -1.2 : 1.2;
    this.bob = dist > 0.2 ? this.bob + dt * 14 : 0;
    this.figure.y = -Math.abs(Math.sin(this.bob)) * 3;
    this.drawAura();
  }

  /** Sword swing toward (tx, ty). `big` = a Rally slam. */
  swing(tx: number, big = false): void {
    this.figure.scaleX = tx < this.x ? -1.2 : 1.2;
    this.scene.tweens.killTweensOf(this.sword);
    this.sword.angle = -70;
    this.scene.tweens.add({ targets: this.sword, angle: 110, duration: big ? 150 : 110, yoyo: true, ease: 'Quad.easeOut' });
    if (big) {
      const ring = this.scene.add.circle(this.x, this.y, C.rallySlamR, GOLD, 0.18).setStrokeStyle(3, GOLD).setDepth(7);
      this.scene.tweens.add({ targets: ring, scale: { from: 0.3, to: 1 }, alpha: 0, duration: 240, onComplete: () => ring.destroy() });
    }
  }

  /** Take a blow. Returns true if this blow felled the Champion. */
  hurt(n: number): boolean {
    if (this.down) return false;
    this.hp -= n * this.stats.hurt;
    this.torso.setFillStyle(0xffffff);
    this.scene.time.delayedCall(70, () => this.torso.active && this.torso.setFillStyle(STEEL));
    this.refresh();
    if (this.hp > 0) return false;
    this.fall();
    return true;
  }

  /** Fallen: lies where they fell until dawn. */
  private fall(): void {
    this.hp = 0;
    this.down = true;
    this.figure.y = 4;
    this.scene.tweens.add({ targets: this.figure, angle: 90, duration: 260, ease: 'Bounce.easeOut' });
    this.figure.setAlpha(0.6);
    this.sword.angle = 0;
    this.aura.clear();
    this.badge.setText(`${this.data.name} · DOWN`).setBackgroundColor('#6a2020');
    floatText(this.scene, this.x, this.y - 60, `${this.data.name.toUpperCase()} FALLS!`, '#ff8a8a', 20);
    this.scene.cameras.main.shake(160, 0.006);
  }

  private drawAura(): void {
    this.aura.clear();
    if (!this.stats.banner || this.down) return;
    this.aura.fillStyle(CHAMP_COLOR, 0.07).fillRect(this.x - C.bannerRange, TUNING.gateY - 4, C.bannerRange * 2, 60);
    this.aura.lineStyle(1, CHAMP_COLOR, 0.45).strokeRect(this.x - C.bannerRange, TUNING.gateY - 4, C.bannerRange * 2, 60);
  }

  setVisible(visible: boolean): void {
    this.root.setVisible(visible);
    this.aura.setVisible(visible);
  }
}
