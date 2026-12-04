import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, COLORS, FONT } from '../../core/screen';
import type { Run } from './run';
import type { DaySummary } from './dayScreen';
import {
  type CampBuilding,
  buildOnPlot,
  campDawnIncome,
  ensureCamp,
  plotCost,
  raisePalisade,
  refreshCampUnlocks,
} from './campState';
import { paintCampMapBack, drawCampBuilding, drawEmptyPlot, drawPalisade, plotHighlight } from './campLooks';
import { CampBuildTray } from './campBuildTray';

const NIGHT_BTN_Y = TUNING.camp.ui.nightBtnY;

export class CampDayScreen {
  doneY = NIGHT_BTN_Y;
  private ui: Phaser.GameObjects.Container;
  private nightUi: Phaser.GameObjects.Container;
  private mapLayer: Phaser.GameObjects.Container;
  private tray: CampBuildTray;
  private armed = false;
  selectedPlot: number | null = null;
  private plotHits: Phaser.GameObjects.Rectangle[] = [];
  private gateHit: Phaser.GameObjects.Rectangle | null = null;
  private plotRing: Phaser.GameObjects.Graphics | null = null;
  private incomeMsg = '';

  constructor(
    private scene: Phaser.Scene,
    private run: Run,
    private summary: DaySummary,
    _gateBefore: number,
    _gateAfter: number,
    private onDone: () => void,
  ) {
    const camp = ensureCamp(run);
    refreshCampUnlocks(camp);
    const inc = campDawnIncome(camp);
    run.gold += inc.netGold;
    run.timber += inc.timber;
    if (inc.harvestGold || inc.timber || inc.upkeep) {
      const bits = [];
      if (inc.harvestGold) bits.push(`+${inc.harvestGold}g harvest`);
      if (inc.upkeep) bits.push(`−${inc.upkeep}g upkeep`);
      if (inc.timber) bits.push(`+${inc.timber} timber`);
      this.incomeMsg = bits.join(' · ');
    }

    paintCampMapBack(scene);
    this.mapLayer = scene.add.container(0, 0).setDepth(8);
    this.drawWorld();
    this.ui = scene.add.container(0, 0).setDepth(20);
    this.nightUi = scene.add.container(0, 0).setDepth(36);
    this.tray = new CampBuildTray(
      scene,
      () => this.run.gold,
      () => this.run.timber,
      (k) => this.tryBuild(k),
      () => this.tryPalisade(),
      () => this.armed,
    );
    scene.time.delayedCall(TUNING.tapDelayMs, () => (this.armed = true));
    this.refreshHud();
    this.refreshNightBtn();
    this.tray.refresh(camp, null);
  }

  destroy(): void {
    this.nightUi.destroy();
    this.ui.destroy();
    this.mapLayer.destroy();
    this.tray.destroy();
    this.plotRing?.destroy();
    this.plotHits.forEach((h) => h.destroy());
    this.gateHit?.destroy();
  }

  private tap(fn: () => void): () => void {
    return () => {
      if (this.armed) fn();
    };
  }

  private currentPlot() {
    return this.run.camp!.plots.find((p) => p.id === this.selectedPlot) ?? null;
  }

  private selectPlotAt(p: { id: number; x: number; y: number }): void {
    this.selectedPlot = p.id;
    this.plotRing?.destroy();
    this.plotRing = plotHighlight(this.scene, p.x, p.y);
    this.drawWorld();
    this.tray.refresh(this.run.camp!, this.currentPlot());
  }

  private drawWorld(): void {
    const camp = this.run.camp!;
    this.plotHits.forEach((h) => h.destroy());
    this.plotHits = [];
    this.mapLayer.removeAll(true);
    if (camp.palisade) drawPalisade(this.scene, this.mapLayer, true);
    for (const p of camp.plots) {
      if (p.building) this.mapLayer.add(drawCampBuilding(this.scene, p.building, p.level, p.x, p.y));
      else this.mapLayer.add(drawEmptyPlot(this.scene, p, p.id === this.selectedPlot));
      const hit = this.scene.add.rectangle(p.x, p.y + 4, 92, 72, 0, 0).setDepth(15).setInteractive();
      hit.on('pointerup', this.tap(() => this.selectPlotAt(p)));
      this.plotHits.push(hit);
    }
    const gx = WIDTH / 2;
    const gy = TUNING.gateY - 52;
    this.gateHit?.destroy();
    this.gateHit = this.scene.add.rectangle(gx, gy, 140, 90, 0, 0).setDepth(15).setInteractive();
    this.gateHit.on('pointerup', this.tap(() => this.repairGate()));
  }

  selectPlot(plotId: number): boolean {
    const p = this.run.camp?.plots.find((pl) => pl.id === plotId);
    if (!p) return false;
    this.selectPlotAt(p);
    return true;
  }

  tryBuild(kind: CampBuilding): boolean {
    const camp = this.run.camp!;
    if (this.selectedPlot == null) return false;
    const plot = camp.plots.find((p) => p.id === this.selectedPlot);
    if (!plot) return false;
    const level = plot.building === kind ? plot.level : 0;
    const cost = plotCost(kind, level);
    if (!buildOnPlot(camp, this.selectedPlot, kind, this.run.gold, this.run.timber)) return false;
    this.run.gold -= cost.gold;
    this.run.timber -= cost.timber;
    this.selectPlotAt(plot);
    this.refreshHud();
    this.refreshNightBtn();
    return true;
  }

  tryPalisade(): boolean {
    const camp = this.run.camp!;
    const c = TUNING.camp;
    if (!raisePalisade(camp, this.run.gold, this.run.timber)) return false;
    this.run.gold -= c.palisadeGold;
    this.run.timber -= c.palisadeTimber;
    this.drawWorld();
    this.tray.refresh(camp, this.currentPlot());
    this.refreshHud();
    this.refreshNightBtn();
    return true;
  }

  repairGate(): boolean {
    if (this.run.hp >= TUNING.gateHp) return false;
    const per = TUNING.camp.gateRepairGold;
    const affordable = Math.min(Math.ceil(TUNING.gateHp - this.run.hp), Math.floor(this.run.gold / per));
    if (affordable <= 0) return false;
    this.run.gold -= affordable * per;
    this.run.hp = Math.min(TUNING.gateHp, this.run.hp + affordable);
    this.refreshHud();
    this.refreshNightBtn();
    return true;
  }

  done(): void {
    this.run.persist();
    this.destroy();
    this.onDone();
  }

  private refreshHud(): void {
    const s = this.scene;
    this.ui.removeAll(true);
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => (this.ui.add(o), o);
    const sm = this.summary;
    add(s.add.rectangle(WIDTH / 2, 0, WIDTH, 118, 0x0d0e11, 0.94).setOrigin(0.5, 0));
    const afterNight = sm.heldNight;
    add(s.add.text(WIDTH / 2, 14, `DAWN — after Night ${afterNight}`, { fontFamily: FONT, fontSize: '22px', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5, 0));
    add(
      s.add
        .text(WIDTH / 2, 34, `Next: hold Night ${this.run.night}`, { fontFamily: FONT, fontSize: '11px', color: '#8aa0b0' })
        .setOrigin(0.5, 0),
    );
    const fiction =
      sm.heldNight === TUNING.eraClearNight
        ? 'The Captain fell. Raise the hamlet in the clearing before night returns.'
        : 'Tap + plots · build from the tray below · timber feeds towers and palisade.';
    add(s.add.text(WIDTH / 2, 50, fiction, { fontFamily: FONT, fontSize: '11px', color: '#9ab89a', wordWrap: { width: WIDTH - 32 }, align: 'center' }).setOrigin(0.5, 0));
    add(
      s.add
        .text(WIDTH / 2, 74, `${this.run.gold} gold  ·  ${this.run.timber} timber  ·  gate ${Math.round(this.run.hp)} HP`, {
          fontFamily: FONT,
          fontSize: '15px',
          color: '#ffe066',
          fontStyle: 'bold',
        })
        .setOrigin(0.5, 0),
    );
    if (this.incomeMsg) add(s.add.text(WIDTH / 2, 98, this.incomeMsg, { fontFamily: FONT, fontSize: '11px', color: '#9fd0a0' }).setOrigin(0.5, 0));
  }

  private refreshNightBtn(): void {
    const s = this.scene;
    this.nightUi.removeAll(true);
    const h = TUNING.camp.ui.nightBtnH;
    const doneBtn = s.add.rectangle(WIDTH / 2, NIGHT_BTN_Y, 320, h, COLORS.hpGood).setInteractive();
    const label = s.add
      .text(WIDTH / 2, NIGHT_BTN_Y, `HOLD THE NIGHT — ${this.run.night}`, {
        fontFamily: FONT,
        fontSize: '16px',
        color: '#0d0e11',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    doneBtn.on('pointerup', this.tap(() => this.done()));
    this.nightUi.add([doneBtn, label]);
  }
}