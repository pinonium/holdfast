import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, COLORS, FONT } from '../../core/screen';
import type { Run } from './run';
import type { DaySummary } from './dayScreen';
import {
  BUILD_LABELS,
  type CampBuilding,
  type CampPlot,
  buildOnPlot,
  campDawnIncome,
  canAfford,
  ensureCamp,
  plotCost,
  raisePalisade,
  refreshCampUnlocks,
} from './campState';
import { paintCampMapBack, drawCampBuilding, drawEmptyPlot, drawPalisade } from './campLooks';

export class CampDayScreen {
  doneY = 720;
  private ui: Phaser.GameObjects.Container;
  private mapLayer: Phaser.GameObjects.Container;
  private picker: Phaser.GameObjects.Container | null = null;
  private armed = false;
  private selectedPlot: number | null = null;
  private plotHits: Phaser.GameObjects.Rectangle[] = [];
  private gateHit: Phaser.GameObjects.Rectangle | null = null;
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
    run.gold += inc.gold;
    run.timber += inc.timber;
    if (inc.gold || inc.timber) this.incomeMsg = `Dawn harvest — +${inc.gold}g` + (inc.timber ? ` · +${inc.timber} timber` : '');

    paintCampMapBack(scene);
    this.mapLayer = scene.add.container(0, 0).setDepth(8);
  this.drawWorld();
    this.ui = scene.add.container(0, 0).setDepth(20);
    scene.time.delayedCall(TUNING.tapDelayMs, () => (this.armed = true));
    this.refreshHud();
  }

  destroy(): void {
    this.ui.destroy();
    this.mapLayer.destroy();
    this.picker?.destroy();
    this.plotHits.forEach((h) => h.destroy());
    this.gateHit?.destroy();
  }

  private tap(fn: () => void): () => void {
    return () => {
      if (this.armed) fn();
    };
  }

  private drawWorld(): void {
    const camp = this.run.camp!;
    this.plotHits.forEach((h) => h.destroy());
    this.plotHits = [];
    this.mapLayer.removeAll(true);
    if (camp.palisade) drawPalisade(this.scene, this.mapLayer);
    for (const p of camp.plots) {
      if (p.building) this.mapLayer.add(drawCampBuilding(this.scene, p.building, p.level, p.x, p.y));
      else this.mapLayer.add(drawEmptyPlot(this.scene, p));
      const hit = this.scene.add.rectangle(p.x, p.y, 78, 58, 0, 0).setDepth(15).setInteractive();
      hit.on('pointerup', this.tap(() => this.openPlot(p)));
      this.plotHits.push(hit);
    }
    const gx = WIDTH / 2;
    const gy = TUNING.gateY - 40;
    this.gateHit = this.scene.add.rectangle(gx, gy, 120, 70, 0, 0).setDepth(15).setInteractive();
    this.gateHit.on('pointerup', this.tap(() => this.repairGate()));
    if (this.run.champ && !this.run.champ.wounded) {
      const ch = this.scene.add.circle(WIDTH / 2 - 70, TUNING.gateY - 70, 10, 0xd8dbe2).setDepth(9);
      this.mapLayer.add(ch);
    }
  }

  /** Playtest hook: open the build picker on a plot id. */
  selectPlot(plotId: number): boolean {
    const p = this.run.camp?.plots.find((pl) => pl.id === plotId);
    if (!p) return false;
    this.openPlot(p);
    return true;
  }

  tryBuild(kind: CampBuilding): boolean {
    const camp = this.run.camp!;
    if (this.selectedPlot == null) return false;
    const cost = plotCost(kind, this.levelFor(kind));
    if (!canAfford(this.run.gold, this.run.timber, cost)) return false;
    if (!buildOnPlot(camp, this.selectedPlot, kind, this.run.gold, this.run.timber)) return false;
    this.run.gold -= cost.gold;
    this.run.timber -= cost.timber;
    this.closePicker();
    this.drawWorld();
    this.refreshHud();
    return true;
  }

  tryPalisade(): boolean {
    const camp = this.run.camp!;
    const c = TUNING.camp;
    if (!raisePalisade(camp, this.run.gold, this.run.timber)) return false;
    this.run.gold -= c.palisadeGold;
    this.run.timber -= c.palisadeTimber;
    this.drawWorld();
    this.refreshHud();
    return true;
  }

  repairGate(): boolean {
    if (this.run.hp >= TUNING.gateHp) return false;
    const need = Math.ceil(TUNING.gateHp - this.run.hp);
    const cost = need * TUNING.camp.gateRepairGold;
    if (this.run.gold < cost) {
      const affordable = Math.floor(this.run.gold / TUNING.camp.gateRepairGold);
      if (affordable <= 0) return false;
      this.run.gold -= affordable * TUNING.camp.gateRepairGold;
      this.run.hp = Math.min(TUNING.gateHp, this.run.hp + affordable);
    } else {
      this.run.gold -= cost;
      this.run.hp = TUNING.gateHp;
    }
    this.refreshHud();
    return true;
  }

  done(): void {
    this.run.persist();
    this.destroy();
    this.onDone();
  }

  private levelFor(kind: CampBuilding): number {
    const p = this.run.camp!.plots.find((pl) => pl.id === this.selectedPlot);
    if (!p || p.building !== kind) return 0;
    return p.level;
  }

  private openPlot(p: CampPlot): void {
    this.selectedPlot = p.id;
    this.showPicker(p);
  }

  private closePicker(): void {
    this.picker?.destroy();
    this.picker = null;
    this.selectedPlot = null;
  }

  private showPicker(p: CampPlot): void {
    this.picker?.destroy();
    const s = this.scene;
    this.picker = s.add.container(0, 0).setDepth(30);
    const shade = s.add.rectangle(0, 0, WIDTH, 800, 0x000000, 0.45).setOrigin(0).setInteractive();
    shade.on('pointerup', this.tap(() => this.closePicker()));
    this.picker.add(shade);
    const panelY = Math.min(520, p.y + 90);
    const panel = s.add.rectangle(WIDTH / 2, panelY, WIDTH - 24, p.building ? 160 : 220, 0x1a1e24, 0.96).setStrokeStyle(2, COLORS.full);
    this.picker.add(panel);
    const kinds: CampBuilding[] = ['shelter', 'lumber', 'tower'];
    const title = s.add
      .text(WIDTH / 2, panelY - (p.building ? 58 : 88), p.building ? `Upgrade ${BUILD_LABELS[p.building].name}` : 'Raise on this plot', {
        fontFamily: FONT,
        fontSize: '16px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.picker.add(title);
    if (p.building) {
      const k = p.building;
      const cost = plotCost(k, p.level);
      this.pickerBtn(panelY - 10, BUILD_LABELS[k].name, `Lv ${p.level} → ${p.level + 1}`, cost, () => this.tryBuild(k));
    } else {
      kinds.forEach((k, i) => {
        const cost = plotCost(k, 0);
        this.pickerBtn(panelY - 55 + i * 58, BUILD_LABELS[k].name, BUILD_LABELS[k].detail, cost, () => this.tryBuild(k));
      });
    }
  }

  private pickerBtn(y: number, name: string, body: string, cost: { gold: number; timber: number }, fn: () => void): void {
    const s = this.scene;
    const can = canAfford(this.run.gold, this.run.timber, cost);
    const label = `${cost.gold}g` + (cost.timber ? ` · ${cost.timber} wood` : '');
    const r = s.add.rectangle(WIDTH / 2, y, WIDTH - 52, 50, 0x2a3238).setStrokeStyle(2, can ? 0x6fbf73 : 0x444a55);
    const row = [
      r,
      s.add.text(32, y - 10, name, { fontFamily: FONT, fontSize: '15px', color: '#fff', fontStyle: 'bold' }).setOrigin(0, 0.5),
      s.add.text(32, y + 12, body, { fontFamily: FONT, fontSize: '11px', color: '#aeb6c4' }).setOrigin(0, 0.5),
      s.add.text(WIDTH - 32, y, label, { fontFamily: FONT, fontSize: '12px', color: can ? '#ffe066' : '#777', fontStyle: 'bold' }).setOrigin(1, 0.5),
    ];
    row.forEach((o) => this.picker!.add(o));
    if (can) r.setInteractive().on('pointerup', this.tap(fn));
  }

  private refreshHud(): void {
    const s = this.scene;
    this.ui.removeAll(true);
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => (this.ui.add(o), o);
    const sm = this.summary;
    const bar = add(s.add.rectangle(WIDTH / 2, 0, WIDTH, 108, 0x0d0e11, 0.92).setOrigin(0.5, 0));
    add(s.add.text(WIDTH / 2, 14, `DAWN — after Night ${sm.heldNight}`, { fontFamily: FONT, fontSize: '20px', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5, 0));
    const fiction =
      sm.heldNight === TUNING.eraClearNight
        ? 'The Captain fell. The clearing is yours — build before the raids return.'
        : 'Grow the hamlet. Timber feeds towers; towers hold the night.';
    add(s.add.text(WIDTH / 2, 40, fiction, { fontFamily: FONT, fontSize: '11px', color: '#9ab89a', wordWrap: { width: WIDTH - 36 }, align: 'center' }).setOrigin(0.5, 0));
    add(
      s.add
        .text(WIDTH / 2, 62, `${this.run.gold} gold  ·  ${this.run.timber} timber  ·  gate ${Math.round(this.run.hp)} HP`, {
          fontFamily: FONT,
          fontSize: '14px',
          color: '#ffe066',
          fontStyle: 'bold',
        })
        .setOrigin(0.5, 0),
    );
    if (this.incomeMsg) add(s.add.text(WIDTH / 2, 82, this.incomeMsg, { fontFamily: FONT, fontSize: '11px', color: '#9fd0a0' }).setOrigin(0.5, 0));
    bar.setDepth(0);

    const camp = this.run.camp!;
    if (!camp.palisade && camp.plots.some((p) => p.building) && camp.plots.filter((p) => p.building).length >= TUNING.camp.phase2Builds) {
      const can = this.run.gold >= TUNING.camp.palisadeGold && this.run.timber >= TUNING.camp.palisadeTimber;
      const palBtn = add(s.add.rectangle(WIDTH - 80, 140, 130, 36, 0x3a4a38).setStrokeStyle(2, can ? 0x6fbf73 : 0x555));
      add(s.add.text(WIDTH - 80, 140, `Palisade ${TUNING.camp.palisadeGold}g/${TUNING.camp.palisadeTimber}w`, { fontFamily: FONT, fontSize: '10px', color: '#cfe0c8', align: 'center', wordWrap: { width: 120 } }).setOrigin(0.5));
      if (can) palBtn.setInteractive().on('pointerup', this.tap(() => this.tryPalisade()));
    }

    this.doneY = 748;
    const doneBtn = add(s.add.rectangle(WIDTH / 2, this.doneY, 300, 48, COLORS.hpGood).setInteractive());
    add(s.add.text(WIDTH / 2, this.doneY, `HOLD THE NIGHT — ${this.run.night}`, { fontFamily: FONT, fontSize: '16px', color: '#0d0e11', fontStyle: 'bold' }).setOrigin(0.5));
    doneBtn.on('pointerup', this.tap(() => this.done()));
  }
}