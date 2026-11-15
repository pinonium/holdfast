import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, HEIGHT, COLORS, urlNumber } from '../../core/screen';
import { onPress } from '../../core/input';
import { shake, floatText } from '../../core/juice';
import { Enemies, type Enemy, type HitResult } from './enemies';
import { Projectiles, type ShotReport } from './projectiles';
import { Bow } from './bow';
import { Quiver } from './quiver';
import { Defenses } from './defenses';
import { Hud, flyGold } from './hud';
import { Spawner } from './spawner';
import { WaveTrack } from './waveTrack';
import { wavesForNight, nightSpeed, nightHp } from './waves';
import { Run, type Owner } from './run';
import { showCard } from './cards';
import { DayScreen } from './dayScreen';
import { exposeForTests } from './testHook';

type Phase = 'card' | 'night' | 'paused' | 'day' | 'over';

/** One night at the gate. The scene restarts for each night; the Run carries over. */
export class WallScene extends Phaser.Scene {
  run!: Run;
  enemies!: Enemies;
  bow!: Bow;
  quiver!: Quiver;
  spawner!: Spawner;
  defenses!: Defenses;
  day: DayScreen | null = null;
  phase: Phase = 'card';
  private shots!: Projectiles;
  private hud!: Hud;
  private track!: WaveTrack;
  private gate!: Phaser.GameObjects.Rectangle;

  constructor() {
    super('wall');
  }

  create(data: { run?: Run; autostart?: boolean }): void {
    this.run = data.run ?? new Run();
    this.day = null;
    if (!data.run) this.run.night = urlNumber('night') ?? 1; // test shortcut: ?night=3
    this.run.startNight();
    const waves = wavesForNight(this.run.night);

    this.add.rectangle(0, TUNING.gateY, WIDTH, HEIGHT - TUNING.gateY, COLORS.ground).setOrigin(0);
    this.gate = this.add.rectangle(0, TUNING.gateY, WIDTH, 10, COLORS.gate).setOrigin(0, 0.5);
    this.spawner = new Spawner(waves);
    this.enemies = new Enemies(this, nightSpeed(this.run.night), nightHp(this.run.night), (e) => this.gateHit(e));
    const onHit = (e: Enemy, r: HitResult, o: Owner) => this.onHit(e, r, o);
    this.shots = new Projectiles(this, this.enemies, onHit, (r) => this.onShotDone(r));
    this.bow = new Bow(this, this.shots, this.run.hero);
    this.quiver = new Quiver(this, this.bow.player.x, this.bow.player.y, this.run.hero);
    this.defenses = new Defenses(this, this.enemies, this.shots, onHit);
    this.defenses.build(this.run.slots);
    this.hud = new Hud(this, this.run);
    this.track = new WaveTrack(this, waves, this.spawner);
    onPress(this, { down: (x, y) => this.down(x, y), move: (x, y) => this.bow.aim(x, y), up: () => this.up() });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.quiver.setPointer(p.worldX, p.worldY));
    this.watchTab();
    exposeForTests(this);

    if (data.autostart) this.phase = 'night';
    else this.intro();
  }

  update(_t: number, deltaMs: number): void {
    if (this.phase !== 'night') return;
    const dt = Math.min(deltaMs / 1000, 0.05);
    for (const kind of this.spawner.update(dt)) this.enemies.spawn(kind);
    this.defenses.update(dt);
    this.enemies.update(dt);
    this.bow.update(dt);
    this.shots.update(dt);
    this.quiver.update(dt);
    this.track.update(this.spawner);
    if (this.phase === 'night' && this.spawner.done && this.enemies.list.length === 0) this.nightHeld();
  }

  // --- input ---
  private down(x: number, y: number): void {
    if (this.phase !== 'night') return;
    this.quiver.setPointer(x, y);
    if (this.quiver.reloading) {
      if (this.quiver.attempt() === 'jam') floatText(this, x, y - 44, 'JAMMED', '#ff6b5e', 16);
      return;
    }
    if (y > TUNING.gateY) return this.quiver.startReload(); // tap the ground = reload early
    this.bow.startDraw(x, y);
  }

  private up(): void {
    if (this.phase !== 'night' || !this.bow.isDrawing) return this.bow.cancel();
    if (this.quiver.ammo > 0 && this.bow.release(this.quiver.hot)) this.quiver.take();
  }

  // --- scoring & gold ---
  private onHit(e: Enemy, r: HitResult, owner: Owner): void {
    if (owner === 'hero') {
      if (r === 'blocked') this.run.breakStreak();
      else {
        const p = this.run.hit(r === 'killed' ? TUNING[e.kind].points : 0);
        if (p) floatText(this, e.root.x, e.root.y, `+${p}`, '#ffffff', 14);
      }
    } else if (r === 'killed') this.run.defensePoints(TUNING[e.kind].points);
    if (r === 'killed') {
      const g = TUNING[e.kind].gold;
      this.run.kill(owner, g);
      flyGold(this, e.root.x, e.root.y, g, () => this.hud.bumpGold(this.run.gold));
    }
    this.hud.refresh(this.run);
  }

  private onShotDone(r: ShotReport): void {
    if (r.owner !== 'hero') return;
    if (!r.landed) this.run.breakStreak();
    if (r.kills >= 2) {
      const p = this.run.multiKill(r.kills);
      floatText(this, Phaser.Math.Clamp(r.x, 80, WIDTH - 80), Math.max(120, r.y), `PIERCE x${r.kills}! +${p}`, '#ffe066', 26);
      shake(this, 0.006, 90);
    }
    this.hud.refresh(this.run);
  }

  private gateHit(e: Enemy): void {
    this.run.hp -= TUNING[e.kind].gateDamage;
    this.run.breakStreak();
    this.hud.refresh(this.run);
    shake(this, TUNING.gateShake, TUNING.gateShakeMs);
    this.gate.setFillStyle(COLORS.hpBad);
    this.time.delayedCall(90, () => this.gate.setFillStyle(COLORS.gate));
    if (this.run.hp <= 0 && this.phase === 'night') this.runOver();
  }

  // --- flow ---
  private intro(): void {
    this.phase = 'card';
    const lines = [
      'Hold to draw, release to shoot.',
      'Full draw (gold) pierces + breaks shields.',
      'Empty? A ring appears at your finger:',
      'tap when it sweeps the gold.',
      'Kills drop gold. Spend it each Day.',
    ];
    const title = this.run.night === 1 ? 'HOLDFAST' : `NIGHT ${this.run.night}`;
    showCard(this, { title, lines, prompt: `tap to start Night ${this.run.night}`, tint: 0x0d0e11 }, () => (this.phase = 'night'));
  }

  private nightHeld(): void {
    this.phase = 'day';
    this.bow.cancel();
    const k = this.run.nightKills;
    const bonus = this.run.holdNight();
    const header = [`Night ${this.run.night - 1} held  -  gate bonus +${bonus}, repaired +${TUNING.repairBetweenNights}`, `last night: you ${k.hero} kills, defenses ${k.defense}`];
    this.day = new DayScreen(this, this.run, header, () => this.defenses.build(this.run.slots), () => this.scene.restart({ run: this.run, autostart: true }));
  }

  private runOver(): void {
    this.phase = 'over';
    this.bow.cancel();
    const { previous, isNew } = this.run.saveBest();
    const n = this.run.nightsHeld;
    const share = this.run.defenseShare;
    const best = isNew ? `Best: Night ${this.run.night}  - NEW RECORD!` : `Best: Night ${previous.night}  (${previous.score} pts)`;
    const lines = [
      `held ${n} night${n === 1 ? '' : 's'}, fell on Night ${this.run.night}`,
      `score ${this.run.score}`,
      `kills: you ${100 - share}%  -  defenses ${share}%`,
      '',
      best,
    ];
    showCard(this, { title: 'GATE BROKEN', lines, prompt: 'tap to try again', tint: 0x3a1010 }, () => this.scene.restart({ autostart: true }));
  }

  /** Pause when the tab is hidden or loses focus; wait for a tap to resume. */
  private watchTab(): void {
    const pause = () => {
      if (this.phase !== 'night') return;
      this.phase = 'paused';
      this.bow.cancel();
      showCard(this, { title: 'PAUSED', lines: [], prompt: 'tap to resume', tint: 0x0d0e11 }, () => (this.phase = 'night'));
    };
    this.game.events.on(Phaser.Core.Events.HIDDEN, pause);
    this.game.events.on(Phaser.Core.Events.BLUR, pause);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.HIDDEN, pause);
      this.game.events.off(Phaser.Core.Events.BLUR, pause);
    });
  }
}
