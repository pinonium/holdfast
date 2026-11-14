import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, HEIGHT, COLORS, urlNumber } from '../../core/screen';
import { onTap } from '../../core/input';
import { shake } from '../../core/juice';
import { Enemies } from './enemies';
import { Bow } from './bow';
import { Hud } from './hud';
import { showEndScreen } from './endScreen';

/** One night at the gate: survive the timer, keep gate HP above zero. */
export class WallScene extends Phaser.Scene {
  private enemies!: Enemies;
  private bow!: Bow;
  private hud!: Hud;
  private gate!: Phaser.GameObjects.Rectangle;
  private hp = 0;
  private elapsed = 0;
  private nightLength = 0;
  private over = false;

  constructor() {
    super('wall');
  }

  create(): void {
    this.hp = TUNING.gateHp;
    this.elapsed = 0;
    this.over = false;
    this.nightLength = urlNumber('night') ?? TUNING.nightSeconds;

    this.add.rectangle(0, TUNING.gateY, WIDTH, HEIGHT - TUNING.gateY, COLORS.ground).setOrigin(0);
    this.gate = this.add.rectangle(0, TUNING.gateY, WIDTH, 10, COLORS.gate).setOrigin(0, 0.5);

    this.enemies = new Enemies(this, (dmg) => this.gateHit(dmg));
    this.bow = new Bow(this, this.enemies);
    this.hud = new Hud(this, HEIGHT - 30);
    this.hud.setHp(1);
    onTap(this, (x, y) => {
      if (!this.over) this.bow.aim(x, y);
    });
    this.exposeForTests();
  }

  update(_time: number, deltaMs: number): void {
    if (this.over) return;
    const dt = Math.min(deltaMs / 1000, 0.05); // clamp so a tab switch can't teleport enemies
    this.elapsed += dt;
    this.enemies.update(dt, this.elapsed / this.nightLength);
    this.bow.update(dt);
    this.hud.setTimeLeft(this.nightLength - this.elapsed);
    if (this.hp <= 0) this.end(false);
    else if (this.elapsed >= this.nightLength) this.end(true);
  }

  private gateHit(dmg: number): void {
    this.hp -= dmg;
    this.hud.setHp(this.hp / TUNING.gateHp);
    shake(this, TUNING.gateShake, TUNING.gateShakeMs);
    this.gate.setFillStyle(COLORS.hpBad);
    this.time.delayedCall(90, () => this.gate.setFillStyle(COLORS.gate));
  }

  private end(won: boolean): void {
    this.over = true;
    const hpPct = Math.max(0, Math.round((this.hp / TUNING.gateHp) * 100));
    const lines = won
      ? [`gate at ${hpPct}%`, `${this.bow.kills} down`]
      : [`fell at ${Math.floor(this.elapsed)}s of ${this.nightLength}s`, `${this.bow.kills} down`];
    showEndScreen(this, won, lines, () => this.scene.restart());
  }

  /** Read-only hook so the headless test can see state. Harmless in normal play. */
  private exposeForTests(): void {
    (window as unknown as { holdfast: unknown }).holdfast = {
      state: () => ({
        hp: this.hp,
        elapsed: this.elapsed,
        over: this.over,
        kills: this.bow.kills,
        enemies: this.enemies.list.map((e) => ({ x: e.shape.x, y: e.shape.y, r: e.radius })),
      }),
    };
  }
}
