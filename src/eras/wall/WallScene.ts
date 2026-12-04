import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, urlFlag, urlNumber } from '../../core/screen';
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
import { DayScreen, type DaySummary } from './dayScreen';
import { CampDayScreen } from './campDayScreen';
import { exposeForTests } from './testHook';
import { paintNightBack } from './scenery';
import { firstPlayIntro, storyBeat, champDeedLine } from './narrative';
import { FieldChampion } from './fieldChampion';
import { LevelUpPick } from './levelUp';
import { newChamp } from './championStats';
import { power } from './difficulty';
import { GateVisual } from './gateVisual';
import { captainNightIntro } from './eraFlow';
import { CampTurrets } from './campTurrets';
import { applyCampDebug, campDebugDaySummary } from './campBoot';

type Phase = 'card' | 'night' | 'paused' | 'day' | 'over';

export class WallScene extends Phaser.Scene {
  run!: Run;
  enemies!: Enemies;
  bow!: Bow;
  autoBow!: AutoBow;
  spawner!: Spawner;
  defenses!: Defenses;
  day: DayScreen | null = null;
  campDay: CampDayScreen | null = null;
  campTurrets!: CampTurrets;
  levelUp: LevelUpPick | null = null;
  champion: FieldChampion | null = null;
  phase: Phase = 'card';
  private shots!: Projectiles;
  private hud!: Hud;
  private track!: WaveTrack;
  private gateVis!: GateVisual;
  private pointerDown = false;
  private pendingDaySummary: DaySummary | null = null;

  constructor() {
    super('wall');
  }

  create(data: { run?: Run; autostart?: boolean }): void {
    this.run = data.run ?? Run.resume() ?? new Run();
    this.day = null;
    this.campDay = null;
    this.levelUp = null;
    this.champion = null;
    this.pendingDaySummary = null;
    if (!data.run) {
      this.run.night = urlNumber('night') ?? this.run.night;
      this.run.timber = Run.timberSaved();
      this.testChampion(urlNumber('champ'));
      const gold = urlNumber('gold');
      if (gold) this.run.gold = gold;
      const hp = urlNumber('hp');
      if (hp) this.run.hp = hp;
      if (urlNumber('era')) this.run.eraCleared = true;
      if (urlNumber('outpost')) {
        this.run.eraCleared = true;
        this.run.outpostSecured = true;
      }
      const timber = urlNumber('timber');
      if (timber) this.run.timber = timber;
      if (applyCampDebug(this.run)) this.testChampion(urlNumber('champ') ?? 3);
    }
    this.run.startNight();
    const waves = wavesForNight(this.run.night);

    paintNightBack(this, this.run.eraCleared, this.run.outpostSecured, this.run.camp);
    this.gateVis = new GateVisual(this);
    this.gateVis.refresh(this.run.hp);
    this.spawner = new Spawner(waves);
    this.enemies = new Enemies(this, nightSpeed(this.run.night), nightHp(this.run.night), (e) => this.gateHit(e));
    const onHit = (e: Enemy, r: HitResult, o: Owner) => this.onHit(e, r, o);
    this.shots = new Projectiles(this, this.enemies, onHit, (r) => this.onShotDone(r));
    this.bow = new Bow(this, this.shots, this.run.hero);
    this.autoBow = new AutoBow(this.bow);
    this.defenses = new Defenses(this, this.enemies, this.shots, onHit, (x) => this.champion?.rateAt(x) ?? 1);
    this.defenses.build(this.run.slots);
    this.campTurrets = new CampTurrets(this, this.enemies, this.shots, onHit);
    this.campTurrets.sync(this.run.camp);
    if (this.run.champ) this.champion = new FieldChampion(this, this.run, this.enemies, (e, r) => onHit(e, r, 'champion'));
    this.hud = new Hud(this, this.run, !!this.run.champ);
    this.track = new WaveTrack(this, waves, this.spawner);
    onPress(this, {
      accept: (_x, y) => y <= TUNING.gateY,
      down: (x, y) => this.down(x, y),
      move: (x, y) => this.bow.aim(x, y),
      up: (x, y) => this.up(x, y),
    });
    this.watchTab();
    exposeForTests(this);

    if ((urlNumber('camp') || urlFlag('campgrown')) && applyCampDebug(this.run) && !data.run) {
      this.phase = 'day';
      this.setCampDawnMode(true);
      this.pendingDaySummary = campDebugDaySummary(this.run);
      this.openDay(this.run.hp, this.run.hp);
    } else if (data.autostart) this.phase = 'night';
    else this.intro();
  }

  update(_t: number, deltaMs: number): void {
    if (this.phase !== 'night') return;
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.enemies.tailMult = this.spawner.tailBoost;
    for (const kind of this.spawner.update(dt)) this.enemies.spawn(kind);
    this.defenses.update(dt);
    this.campTurrets.update(dt);
    this.champion?.update(dt);
    this.enemies.update(dt);
    this.bow.update(dt);
    if (this.run.hero.autoBow > 0 && !this.pointerDown) this.autoBow.update(dt, this.enemies.list);
    this.shots.update(dt);
    this.track.update(this.spawner);
    if (this.spawner.done && this.enemies.list.length === 0) this.nightHeld();
  }

  /** Exposed for camp playtest screenshots. */
  projectileCounts(): { total: number; defense: number } {
    return this.shots.activeCounts();
  }

  campTowerAiming(): boolean {
    return this.campTurrets.aiming();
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
    this.gateVis.refresh(this.run.hp);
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
    this.gateVis.refresh(this.run.hp);
    shake(this, TUNING.gateShake, TUNING.gateShakeMs);
    this.gateVis.flashHit();
    if (this.run.hp <= 0 && this.phase === 'night') this.runOver();
  }

  private intro(): void {
    this.phase = 'card';
    const fresh = this.run.night === 1 && this.run.nightsHeld === 0;
    const goNight = () => {
      if (this.run.night === TUNING.eraClearNight) {
        captainNightIntro(this, () => (this.phase = 'night'));
      } else this.phase = 'night';
    };
    const lines = fresh
      ? firstPlayIntro()
      : [storyBeat(this.run.night, 0, this.run.champ?.name), 'Tap swarms close. Hold to break shields and reach the treeline.'];
    const title = this.run.night === 1 ? 'HOLDFAST' : `NIGHT ${this.run.night}`;
    showCard(this, { title, lines, prompt: `tap to defend Night ${this.run.night}`, tint: 0x0d0e11 }, goNight);
  }

  private nightHeld(): void {
    this.phase = 'day';
    this.bow.cancel();
    this.autoBow.reset();
    const held = this.run.night;
    const k = this.run.nightKills;
    const c = this.run.champ;
    const firstFall = !!c && c.falls === 0;
    const beforeHp = this.run.hp;
    const bonus = this.run.holdNight();
    const afterHp = this.run.hp;
    const deed = c ? champDeedLine(c.name, k.champion, c.wounded, this.run.champRested, firstFall && c.wounded) : undefined;
    this.pendingDaySummary = {
      heldNight: held,
      bonus,
      heroKills: k.hero,
      defenseKills: k.defense,
      champKills: c ? k.champion : undefined,
      champName: c?.name,
      deed: c && (k.champion > 0 || c.wounded || this.run.champRested) ? deed : undefined,
    };
    if (held === TUNING.eraClearNight) {
      this.run.seedCampTimber();
    }
    if (this.run.usesCampDay()) this.setCampDawnMode(true);
    else this.setCombatVisible(false);
    this.openDay(beforeHp, afterHp);
  }

  private setCombatVisible(on: boolean): void {
    [this.hud, this.gateVis, this.track].forEach((o) => o?.setVisible?.(on));
  }

  private setCampDawnMode(on: boolean): void {
    this.setCombatVisible(!on);
    this.defenses.setVisible(!on);
    this.champion?.setVisible(!on);
  }

  private openDay(beforeHp: number, afterHp: number): void {
    const c = this.run.champ;
    if (c && c.pending > 0) {
      this.levelUp = new LevelUpPick(this, c, () => {
        this.levelUp = null;
        this.openDay(beforeHp, afterHp);
      });
      return;
    }
    const summary = this.pendingDaySummary!;
    const next = () => {
      this.campTurrets.sync(this.run.camp);
      this.scene.restart({ run: this.run, autostart: true });
    };
    if (this.run.usesCampDay()) {
      this.campDay = new CampDayScreen(this, this.run, summary, beforeHp, afterHp, next);
    } else {
      this.day = new DayScreen(this, this.run, summary, beforeHp, afterHp, () => this.defenses.build(this.run.slots), next);
    }
  }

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
    Run.clearResume();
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