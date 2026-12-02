import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, urlNumber } from '../../core/screen';
import type { Owner } from './run';
import { onPress } from '../../core/input';
import { shake, floatText } from '../../core/juice';
import { Enemies, type Enemy, type HitResult } from './enemies';
import { Projectiles, type ShotReport } from './projectiles';
import { Bow } from './bow';
import { AutoBow } from './autoBow';
import { Defenses } from './defenses';
import { Hud, flyGold } from './hud';
import { Spawner } from './spawner';
import { WaveTrack } from './waveTrack';
import { wavesForNight, nightSpeed, nightHp } from './waves';
import { Run } from './run';
import { showCard } from './cards';
import { DayScreen } from './dayScreen';
import { exposeForTests } from './testHook';
import { paintNightBack } from './scenery';
import { firstPlayIntro, storyBeat, dawnLine, champDeedLine } from './narrative';
import { FieldChampion } from './fieldChampion';
import { LevelUpPick } from './levelUp';
import { newChamp } from './championStats';
import { power } from './difficulty';

type Phase = 'card' | 'night' | 'paused' | 'day' | 'over';

export class WallScene extends Phaser.Scene {
  run!: Run;
  enemies!: Enemies;
  bow!: Bow;
  autoBow!: AutoBow;
  spawner!: Spawner;
  defenses!: Defenses;
  day: DayScreen | null = null;
  levelUp: LevelUpPick | null = null;
  champion: FieldChampion | null = null;
  phase: Phase = 'card';
  private shots!: Projectiles;
  private hud!: Hud;
  private track!: WaveTrack;
  private pointerDown = false;
  private gate!: Phaser.GameObjects.Rectangle;

  constructor() {
    super('wall');
  }

  create(data: { run?: Run; autostart?: boolean }): void {
    this.run = data.run ?? new Run();
    this.day = null;
    this.levelUp = null;
    this.champion = null;
    if (!data.run) {
      this.run.night = urlNumber('night') ?? 1;
      this.run.timber = Run.timberSaved();
      this.testChampion(urlNumber('champ'));
      this.run.gold = urlNumber('gold') ?? 0; // test shortcut: ?gold=200
    }
    this.run.startNight();
    const waves = wavesForNight(this.run.night);

    paintNightBack(this);
    this.gate = this.add.rectangle(0, TUNING.gateY, WIDTH, 10, 0x8a8f99).setOrigin(0, 0.5).setDepth(6);
    this.spawner = new Spawner(waves);
    this.enemies = new Enemies(this, nightSpeed(this.run.night), nightHp(this.run.night), (e) => this.gateHit(e));
    const onHit = (e: Enemy, r: HitResult, o: Owner) => this.onHit(e, r, o);
    this.shots = new Projectiles(this, this.enemies, onHit, (r) => this.onShotDone(r));
    this.bow = new Bow(this, this.shots, this.run.hero);
    this.autoBow = new AutoBow(this.bow);
    this.defenses = new Defenses(this, this.enemies, this.shots, onHit, (x) => this.champion?.rateAt(x) ?? 1);
    this.defenses.build(this.run.slots);
    if (this.run.champ) this.champion = new FieldChampion(this, this.run, this.enemies, (e, r) => onHit(e, r, 'champion'));
    this.hud = new Hud(this, this.run, !!this.run.champ);
    this.track = new WaveTrack(this, waves, this.spawner);
    onPress(this, {
      accept: (_x, y) => y <= TUNING.gateY, // the strip below the gate is for buttons (RALLY), never shots
      down: (x, y) => this.down(x, y),
      move: (x, y) => this.bow.aim(x, y),
      up: (x, y) => this.up(x, y),
    });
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
    this.champion?.update(dt); // before enemies: marks who is locked in melee this frame
    this.enemies.update(dt);
    this.bow.update(dt);
    if (this.run.hero.autoBow > 0 && !this.pointerDown) this.autoBow.update(dt, this.enemies.list);
    this.shots.update(dt);
    this.track.update(this.spawner);
    if (this.phase === 'night' && this.spawner.done && this.enemies.list.length === 0) this.nightHeld();
  }

  private down(x: number, y: number): void {
    if (this.phase !== 'night') return;
    if (y > TUNING.gateY) return;
    this.pointerDown = true;
    this.autoBow.reset();
    if (this.bow.canFire) this.bow.startDraw(x, y);
    else this.bow.aim(x, y);
  }

  private up(x: number, y: number): void {
    this.pointerDown = false;
    if (this.phase !== 'night') return;
    this.bow.aim(x, y);
    if (!this.bow.isDrawing) return;
    this.bow.release();
  }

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
      const levels = this.run.kill(owner, g, TUNING[e.kind].points);
      this.champion?.refresh(levels);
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
    this.gate.setFillStyle(0xd9534f);
    this.time.delayedCall(90, () => this.gate.setFillStyle(0x8a8f99));
    if (this.run.hp <= 0 && this.phase === 'night') this.runOver();
  }

  private intro(): void {
    this.phase = 'card';
    const fresh = this.run.night === 1 && this.run.nightsHeld === 0;
    const lines = fresh
      ? firstPlayIntro()
      : [storyBeat(this.run.night, 0, this.run.champ?.name), 'Tap swarms close. Hold to break shields and reach the treeline.'];
    const title = this.run.night === 1 ? 'HOLDFAST' : `NIGHT ${this.run.night}`;
    showCard(this, { title, lines, prompt: `tap to defend Night ${this.run.night}`, tint: 0x0d0e11 }, () => (this.phase = 'night'));
  }

  private nightHeld(): void {
    this.phase = 'day';
    this.bow.cancel();
    this.autoBow.reset();
    const k = this.run.nightKills;
    const c = this.run.champ;
    const firstFall = !!c && c.falls === 0;
    const bonus = this.run.holdNight();
    const header = [
      dawnLine(this.run.night - 1, c?.name),
      `Night ${this.run.night - 1} held — gate +${bonus}, repaired +${TUNING.repairBetweenNights}`,
      `You ${k.hero} kills · defenses ${k.defense}` + (c ? ` · ${c.name} ${k.champion}` : ''),
    ];
    if (c) header.push(champDeedLine(c.name, k.champion, c.wounded, this.run.champRested, firstFall && c.wounded));
    this.openDay(header);
  }

  /** Dawn: Champion level-up picks first (one per level gained), then the Day screen. */
  private openDay(header: string[]): void {
    const c = this.run.champ;
    if (c && c.pending > 0) {
      this.levelUp = new LevelUpPick(this, c, () => {
        this.levelUp = null;
        this.openDay(header);
      });
      return;
    }
    this.day = new DayScreen(this, this.run, header, () => this.defenses.build(this.run.slots), () =>
      this.scene.restart({ run: this.run, autostart: true }),
    );
  }

  /** Test shortcut: ?champ=N starts with a hired Champion at level N. */
  private testChampion(level: number | undefined): void {
    if (!level) return;
    this.run.champ = newChamp('Aldric');
    this.run.champ.level = Math.min(TUNING.champion.maxLevel, Math.round(level));
  }

  get power(): number {
    return power(this.run);
  }

  private runOver(): void {
    this.phase = 'over';
    this.bow.cancel();
    const { previous, isNew } = this.run.saveBest();
    const n = this.run.nightsHeld;
    const share = this.run.killShare;
    const champ = this.run.champ;
    const best = isNew ? `Best: Night ${this.run.night}  — NEW RECORD!` : `Best: Night ${previous.night}  (${previous.score} pts)`;
    const lines = [
      storyBeat(this.run.night, 0, champ?.name),
      `Held ${n} night${n === 1 ? '' : 's'}, fell on Night ${this.run.night}`,
      `Score ${this.run.score}`,
      `Kills: you ${share.hero}% · wall ${share.defense}%` + (champ ? ` · ${champ.name} ${share.champion}%` : ''),
      champ ? `${champ.name} reached level ${champ.level}, slew ${champ.kills}` : 'No Champion rode out this run',
      '',
      best,
    ];
    showCard(this, { title: 'GATE BROKEN', lines, prompt: 'tap to try again', tint: 0x3a1010 }, () => this.scene.restart({ autostart: true }));
  }

  private watchTab(): void {
    const pause = () => {
      if (this.phase !== 'night') return;
      this.phase = 'paused';
      this.pointerDown = false;
      this.bow.cancel();
      this.autoBow.reset();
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