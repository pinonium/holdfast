import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, COLORS, FONT } from '../../core/screen';
import { buildingContainer } from './campBuildingArt';
import {
  BUILD_LABELS,
  type CampBuilding,
  type CampPlot,
  canAfford,
  plotCost,
  type CampData,
} from './campState';

const TRAY_Y = 658;
const KINDS: CampBuilding[] = ['shelter', 'lumber', 'tower'];

export class CampBuildTray {
  private root: Phaser.GameObjects.Container;
  private hint: Phaser.GameObjects.Text;
  private slotObjs: Phaser.GameObjects.GameObject[] = [];

  constructor(
    private scene: Phaser.Scene,
    private getGold: () => number,
    private getTimber: () => number,
    private onPick: (kind: CampBuilding) => void,
    private onPalisade: () => void,
    private canTap: () => boolean,
  ) {
    this.root = scene.add.container(0, 0).setDepth(25);
    this.hint = scene.add
      .text(WIDTH / 2, TRAY_Y - 28, 'Tap a marked plot, then tap a building', {
        fontFamily: FONT,
        fontSize: '12px',
        color: '#c8d4c0',
        align: 'center',
      })
      .setOrigin(0.5);
    this.root.add(this.hint);
    const trayBg = scene.add.rectangle(WIDTH / 2, TRAY_Y + 36, WIDTH - 16, 118, 0x12161c, 0.94).setStrokeStyle(2, 0x4a5a48);
    this.root.add(trayBg);
  }

  destroy(): void {
    this.root.destroy();
  }

  refresh(camp: CampData, plot: CampPlot | null): void {
    this.slotObjs.forEach((o) => o.destroy());
    this.slotObjs = [];
    if (!plot) {
      this.hint.setText('Tap a + marker in the clearing to choose a site');
      return;
    }
    if (plot.building) {
      const k = plot.building;
      const cost = plotCost(k, plot.level);
      const can = plot.level < 2 && canAfford(this.getGold(), this.getTimber(), cost);
      this.hint.setText(can ? `Upgrade ${BUILD_LABELS[k].name} on this plot` : `${BUILD_LABELS[k].name} — maxed or need resources`);
      if (plot.level < 2) this.slot(WIDTH / 2, k, cost, can, () => this.onPick(k), `Lv${plot.level}→${plot.level + 1}`);
      return;
    }
    this.hint.setText('Tap a building to raise it here');
    KINDS.forEach((k, i) => {
      const cost = plotCost(k, 0);
      const can = canAfford(this.getGold(), this.getTimber(), cost);
      this.slot(72 + i * 153, k, cost, can, () => this.onPick(k));
    });
    const built = camp.plots.filter((p) => p.building).length;
    if (!camp.palisade && built >= TUNING.camp.palisadeMinBuilds) {
      const c = TUNING.camp;
      const can = this.getGold() >= c.palisadeGold && this.getTimber() >= c.palisadeTimber;
      this.palisadeSlot(WIDTH / 2, { gold: c.palisadeGold, timber: c.palisadeTimber }, can);
    }
  }

  private palisadeSlot(x: number, cost: { gold: number; timber: number }, can: boolean): void {
    const y = TRAY_Y + 28;
    const hit = this.scene.add.rectangle(x, y, 200, 88, 0x2a3238, 1).setStrokeStyle(2, can ? COLORS.full : 0x444a55);
    this.track(hit);
    this.track(this.scene.add.text(x, y - 18, 'Palisade', { fontFamily: FONT, fontSize: '13px', color: '#cfe0c8', fontStyle: 'bold' }).setOrigin(0.5));
    const label = `${cost.gold}g · ${cost.timber}w`;
    this.track(this.scene.add.text(x, y + 10, label, { fontFamily: FONT, fontSize: '11px', color: can ? '#ffe066' : '#777', fontStyle: 'bold' }).setOrigin(0.5));
    if (can && this.canTap()) hit.setInteractive().on('pointerup', () => this.onPalisade());
  }

  private track(o: Phaser.GameObjects.GameObject): void {
    this.root.add(o);
    this.slotObjs.push(o);
  }

  private slot(
    x: number,
    kind: CampBuilding,
    cost: { gold: number; timber: number },
    can: boolean,
    fn: () => void,
    sub?: string,
  ): void {
    const s = this.scene;
    const y = TRAY_Y + 28;
    const hit = s.add.rectangle(x, y, 132, 88, 0x2a3238, 1).setStrokeStyle(2, can ? COLORS.full : 0x444a55);
    this.track(hit);
    const icon = buildingContainer(s, kind, 1, 0.55);
    icon.setPosition(x - 36, y - 6);
    this.track(icon);
    const name = BUILD_LABELS[kind].name.split(' ')[0];
    this.track(s.add.text(x + 8, y - 22, name, { fontFamily: FONT, fontSize: '13px', color: '#fff', fontStyle: 'bold' }).setOrigin(0, 0.5));
    this.track(s.add.text(x + 8, y + 2, sub ?? BUILD_LABELS[kind].tag, { fontFamily: FONT, fontSize: '10px', color: '#aeb6c4' }).setOrigin(0, 0.5));
    const label = `${cost.gold}g` + (cost.timber ? ` · ${cost.timber}w` : '');
    this.track(s.add.text(x, y + 26, label, { fontFamily: FONT, fontSize: '11px', color: can ? '#ffe066' : '#777', fontStyle: 'bold' }).setOrigin(0.5));
    if (can && this.canTap()) hit.setInteractive().on('pointerup', () => fn());
  }
}