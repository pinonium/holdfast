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

const UI = TUNING.camp.ui;
const KINDS: CampBuilding[] = ['shelter', 'lumber', 'tower'];
const CARD_W = 108;
const CARD_X = [76, 225, 374];

export class CampBuildTray {
  private root: Phaser.GameObjects.Container;
  private hint: Phaser.GameObjects.Text;
  private slotObjs: Phaser.GameObjects.GameObject[] = [];
  private trayBg: Phaser.GameObjects.Rectangle | null = null;

  constructor(
    private scene: Phaser.Scene,
    private getGold: () => number,
    private getTimber: () => number,
    private onPick: (kind: CampBuilding) => void,
    private onPalisade: () => void,
    private canTap: () => boolean,
  ) {
    this.root = scene.add.container(0, 0).setDepth(24);
    this.hint = scene.add
      .text(WIDTH / 2, UI.nightBtnY - 36, 'Tap a + marker in the clearing', {
        fontFamily: FONT,
        fontSize: '12px',
        color: '#c8d4c0',
        align: 'center',
        wordWrap: { width: WIDTH - 40 },
      })
      .setOrigin(0.5);
    this.root.add(this.hint);
  }

  destroy(): void {
    this.root.destroy();
  }

  refresh(camp: CampData, plot: CampPlot | null): void {
    this.slotObjs.forEach((o) => o.destroy());
    this.slotObjs = [];
    this.trayBg?.destroy();
    this.trayBg = null;

    if (!plot) {
      this.hint.setVisible(true);
      this.hint.setPosition(WIDTH / 2, UI.nightBtnY - 36);
      this.hint.setText('Tap a + marker · HOLD THE NIGHT when ready');
      return;
    }

    const built = camp.plots.filter((p) => p.building).length;
    const showPalisade = !camp.palisade && built >= TUNING.camp.palisadeMinBuilds;
    const panelH = showPalisade ? UI.trayPanelH + 52 : UI.trayPanelH;
    const panelCenter = showPalisade ? (UI.trayRowY + UI.palisadeRowY) / 2 + 8 : UI.trayRowY + 6;

    this.hint.setVisible(true);
    this.hint.setPosition(WIDTH / 2, UI.trayHintY);
    this.trayBg = this.scene.add
      .rectangle(WIDTH / 2, panelCenter, WIDTH - 12, panelH, 0x12161c, 0.92)
      .setStrokeStyle(2, 0x4a5a48);
    this.root.add(this.trayBg);
    this.slotObjs.push(this.trayBg);

    if (plot.building) {
      const k = plot.building;
      const cost = plotCost(k, plot.level);
      const can = plot.level < 2 && canAfford(this.getGold(), this.getTimber(), cost);
      this.hint.setText(can ? `Upgrade ${BUILD_LABELS[k].name}` : `${BUILD_LABELS[k].name} — maxed or need resources`);
      if (plot.level < 2) this.slot(CARD_X[1], k, cost, can, () => this.onPick(k), `Lv${plot.level}→${plot.level + 1}`);
    } else {
      this.hint.setText('Choose a building for this plot');
      KINDS.forEach((k, i) => {
        const cost = plotCost(k, 0);
        const can = canAfford(this.getGold(), this.getTimber(), cost);
        this.slot(CARD_X[i], k, cost, can, () => this.onPick(k));
      });
    }
    if (showPalisade) {
      const c = TUNING.camp;
      const can = this.getGold() >= c.palisadeGold && this.getTimber() >= c.palisadeTimber;
      this.palisadeRow(can);
    }
  }

  private palisadeRow(can: boolean): void {
    const y = UI.palisadeRowY;
    const hit = this.scene.add.rectangle(WIDTH / 2, y, WIDTH - 36, 32, 0x3a4a38, 1).setStrokeStyle(2, can ? COLORS.full : 0x555);
    this.track(hit);
    const c = TUNING.camp;
    this.track(
      this.scene.add
        .text(WIDTH / 2, y, `Raise palisade ring — ${c.palisadeGold}g · ${c.palisadeTimber}w`, {
          fontFamily: FONT,
          fontSize: '11px',
          color: can ? '#cfe0c8' : '#888',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    );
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
    const y = UI.trayRowY;
    const hit = s.add.rectangle(x, y, CARD_W, 80, 0x2a3238, 1).setStrokeStyle(2, can ? COLORS.full : 0x444a55);
    this.track(hit);
    const icon = buildingContainer(s, kind, 1, 0.44);
    icon.setPosition(x - 28, y - 2);
    this.track(icon);
    const short = kind === 'tower' ? 'Tower' : kind === 'lumber' ? 'Lumber' : 'Shelter';
    this.track(s.add.text(x + 4, y - 18, short, { fontFamily: FONT, fontSize: '12px', color: '#fff', fontStyle: 'bold' }).setOrigin(0, 0.5));
    this.track(s.add.text(x + 4, y + 4, sub ?? BUILD_LABELS[kind].tag, { fontFamily: FONT, fontSize: '9px', color: '#aeb6c4' }).setOrigin(0, 0.5));
    const label = `${cost.gold}g` + (cost.timber ? `/${cost.timber}w` : '');
    this.track(s.add.text(x, y + 24, label, { fontFamily: FONT, fontSize: '10px', color: can ? '#ffe066' : '#777', fontStyle: 'bold' }).setOrigin(0.5));
    if (can && this.canTap()) hit.setInteractive().on('pointerup', () => fn());
  }
}