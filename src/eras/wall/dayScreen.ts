import Phaser from 'phaser';
import { TUNING, type DefenseKind } from '../../tuning';
import { WIDTH, HEIGHT, COLORS, FONT } from '../../core/screen';
import { PERKS, rollOffers, type PerkId } from './perks';
import { DEF_INFO, DEF_COLOR } from './defenseLooks';
import { campPushReadyText } from './narrative';
import type { Run } from './run';
import { rollNames } from './championStats';
import { drawChampRow } from './dayChampion';
import { GateVisual } from './gateVisual';
import { campAssaultScene, champArrivalScene } from './eraFlow';
import { paintFriendlyOutpost } from './scenery';

const KINDS: DefenseKind[] = ['archer', 'bolt'];
const MAX_LEVEL = 2;

export interface DaySummary {
  heldNight: number;
  bonus: number;
  heroKills: number;
  defenseKills: number;
  champKills?: number;
  champName?: string;
  deed?: string;
}

export class DayScreen {
  readonly offers: PerkId[];
  private taken: boolean[] = [false, false, false];
  private bought = 0;
  private slot = 0;
  private armed = false;
  doneY = 548;
  private ui: Phaser.GameObjects.Container;
  private backdrop: Phaser.GameObjects.Rectangle;
  private marker: Phaser.GameObjects.Rectangle;

  constructor(
    private scene: Phaser.Scene,
    private run: Run,
    private summary: DaySummary,
    private gateBefore: number,
    private gateAfter: number,
    private onChange: () => void,
    private onDone: () => void,
  ) {
    this.offers = rollOffers(run.hp < TUNING.gateHp, run.perks);
    this.backdrop = scene.add.rectangle(0, 0, WIDTH, HEIGHT, 0x0d0e11, 1).setOrigin(0).setDepth(58);
    this.marker = scene.add.rectangle(0, TUNING.slotY, 44, 44).setStrokeStyle(3, COLORS.full).setDepth(60);
    this.ui = scene.add.container(0, 0).setDepth(60);
    TUNING.slotsX.forEach((x, i) => {
      const hit = scene.add.rectangle(x, TUNING.slotY, 70, 70, 0, 0).setDepth(61).setInteractive();
      hit.on('pointerup', this.tap(() => this.select(i)));
    });
    this.select(this.firstEmpty());
    scene.time.delayedCall(TUNING.tapDelayMs, () => (this.armed = true));
  }

  destroy(): void {
    this.ui.destroy();
    this.marker.destroy();
    this.backdrop.destroy();
  }

  private tap(fn: () => void): () => void {
    return () => {
      if (this.armed) fn();
    };
  }

  cardCost(): number {
    return this.bought === 0 ? 0 : TUNING.cardCostBase + TUNING.cardCostStep * (this.bought - 1);
  }

  pick(i: number): boolean {
    const cost = this.cardCost();
    const id = this.offers[i];
    if (this.taken[i] || this.run.gold < cost) return false;
    if (id !== 'mason' && (this.run.perks[id] ?? 0) >= TUNING.perkCap) return false;
    this.run.gold -= cost;
    this.taken[i] = true;
    this.bought++;
    this.run.addPerk(id);
    this.draw();
    return true;
  }

  pushCamp(): boolean {
    if (!this.run.doCampPush()) return false;
    this.onChange();
    this.armed = false;
    this.ui.setVisible(false);
    this.marker.setVisible(false);
    campAssaultScene(this.scene, this.run.champ?.name ?? 'Your Champion', () => {
      this.armed = true;
      this.draw();
    });
    return true;
  }

  build(slot: number, kind?: DefenseKind): boolean {
    const b = this.run.slots[slot];
    const k = b ? b.kind : kind;
    if (!k || k === 'spikes') return false;
    const level = b ? b.level + 1 : 0;
    if (level > MAX_LEVEL) return false;
    const cost = TUNING[k].cost[level];
    if (this.run.gold < cost) return false;
    this.run.gold -= cost;
    this.run.slots[slot] = { kind: k, level };
    this.onChange();
    this.draw();
    return true;
  }

  hire(i: number): boolean {
    const name = this.names[i];
    if (!name || !this.run.hireChamp(name)) return false;
    this.onChange();
    this.draw();
    if (!this.run.champHireSceneSeen) {
      this.run.champHireSceneSeen = true;
      this.armed = false;
      this.ui.setVisible(false);
      this.marker.setVisible(false);
      champArrivalScene(this.scene, name, () => {
        this.armed = true;
        this.draw();
      });
    }
    return true;
  }

  tend(): boolean {
    if (!this.run.tendChamp()) return false;
    this.onChange();
    this.draw();
    return true;
  }

  done(): void {
    this.run.persist();
    this.destroy();
    this.onDone();
  }

  select(i: number): void {
    this.slot = i;
    this.marker.x = TUNING.slotsX[i];
    this.draw();
  }

  get names(): string[] {
    return rollNames();
  }

  private firstEmpty(): number {
    const i = this.run.slots.findIndex((s) => !s);
    return i < 0 ? 0 : i;
  }

  private draw(): void {
    const s = this.scene;
    this.ui.removeAll(true);
    this.ui.setVisible(true);
    this.marker.setVisible(true);
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => (this.ui.add(o), o);
    const text = (x: number, y: number, t: string, size: number, color = '#e6e6e6', bold = false, wrap = WIDTH - 36) =>
      add(s.add.text(x, y, t, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', fontStyle: bold ? 'bold' : '', wordWrap: { width: wrap }, lineSpacing: 3 }).setOrigin(0.5, 0));

    const sm = this.summary;
    text(WIDTH / 2, 18, `DAY — after Night ${sm.heldNight}`, 24, '#ffffff', true);
    text(WIDTH / 2, 48, `Night ${sm.heldNight} held  ·  gate bonus +${sm.bonus}g`, 14, '#c8ccd4', true);
    let y = 72;
    const killLine =
      `Kills — you ${sm.heroKills} · wall ${sm.defenseKills}` + (sm.champName != null ? ` · ${sm.champName} ${sm.champKills ?? 0}` : '');
    text(WIDTH / 2, y, killLine, 13, '#b8c0cc');
    y += 26;
    if (sm.deed) {
      text(WIDTH / 2, y, sm.deed, 12, '#d6b3ff', false, WIDTH - 32);
      y += 34;
    } else y += 8;

    GateVisual.drawRepairBar(s, this.ui, y, this.gateBefore, this.gateAfter);
    y += 78;
    text(WIDTH / 2, y, `${this.run.gold} gold` + (this.run.timber ? ` · ${this.run.timber} timber` : ''), 20, '#ffe066', true);
    y += 28;

    const cost = this.cardCost();
    text(WIDTH / 2, y, cost ? `HERO CARD — ${cost}g each` : 'HERO CARD — first pick free', 14, '#e6e6e6', true);
    y += 22;
    this.offers.forEach((id, i) => {
      const x = 18 + i * 142;
      const atCap = id !== 'mason' && (this.run.perks[id] ?? 0) >= TUNING.perkCap;
      const can = !this.taken[i] && !atCap && this.run.gold >= cost;
      const card = add(s.add.rectangle(x, y, 130, 96, this.taken[i] ? 0x24402a : 0x2a2e36).setOrigin(0).setStrokeStyle(2, can ? COLORS.full : 0x444a55));
      text(x + 65, y + 16, PERKS[id].name, 15, '#ffffff', true);
      text(x + 65, y + 38, PERKS[id].text, 11, '#c8ccd4', false, 120);
      const label = this.taken[i] ? 'TAKEN' : atCap ? 'MAX' : cost ? `${cost}g` : 'FREE';
      text(x + 65, y + 76, label, 12, this.taken[i] ? '#6fbf73' : '#ffe066', true);
      if (can) card.setInteractive().on('pointerup', this.tap(() => this.pick(i)));
    });
    y += 108;

    text(WIDTH / 2, y, 'WALL — tap a slot', 14, '#e6e6e6', true);
    y += 18;
    const b = this.run.slots[this.slot];
    if (!b) {
      KINDS.forEach((k, i) => this.button(55 + i * 172, y, 160, 88, DEF_INFO[k].name, DEF_INFO[k].text, TUNING[k].cost[0], DEF_COLOR[k], () => this.build(this.slot, k)));
      y += 96;
    } else if (b.level < MAX_LEVEL) {
      const next = TUNING[b.kind].cost[b.level + 1];
      this.button(90, y, 270, 88, `Upgrade ${DEF_INFO[b.kind].name}`, `Lv ${b.level + 1} → ${b.level + 2}\n${this.upgradeText(b.kind)}`, next, DEF_COLOR[b.kind], () => this.build(this.slot));
      y += 96;
    } else {
      text(WIDTH / 2, y + 36, `${DEF_INFO[b.kind].name} maxed`, 15, '#9aa0aa');
      y += 56;
    }

    drawChampRow(s, this.ui, this.run, this.names, y + 8, text, this.button.bind(this), (i) => this.tap(() => this.hire(i))(), () => this.tap(() => this.tend())());
    y += 148;

    const champName = this.run.champ?.name;
    if (this.run.outpostSecured) {
      text(WIDTH / 2, y, 'ERA II — OUTPOST HELD', 12, '#9fd0a0', true);
      y += 16;
      const panel = s.add.container(WIDTH / 2, y + 36);
      paintFriendlyOutpost(s, panel);
      panel.setScale(0.85);
      this.ui.add(panel);
      text(WIDTH / 2, y + 78, `Timber ${this.run.timber} · shelter raised beyond the wall`, 12, '#9ab89a');
      y += 92;
    } else if (this.run.canPushCamp()) {
      text(WIDTH / 2, y, 'ERA II — THE CLEARING', 12, '#c9a86a', true);
      y += 14;
      this.button(60, y, 330, 84, 'Assault the Camp', campPushReadyText(champName), TUNING.campPushGold, 0x4a6a50, () => this.pushCamp());
      y += 92;
    } else if (this.run.eraCleared) {
      text(WIDTH / 2, y + 8, 'Save gold to assault the raid camp.', 12, '#9ab89a');
      y += 28;
    }

    this.doneY = y + 36;
    const doneBtn = add(s.add.rectangle(WIDTH / 2, this.doneY, 300, 54, COLORS.hpGood).setInteractive());
    text(WIDTH / 2, this.doneY, `DONE — Night ${this.run.night}`, 18, '#0d0e11', true);
    doneBtn.on('pointerup', this.tap(() => this.done()));
  }

  private upgradeText(k: DefenseKind): string {
    return k === 'archer' ? 'shoots faster' : 'heavier bolts';
  }

  private button(x: number, y: number, w: number, h: number, title: string, body: string, cost: number, color: number, fn: () => void): void {
    const s = this.scene;
    const can = this.run.gold >= cost;
    const r = s.add.rectangle(x, y, w, h, 0x2a2e36).setOrigin(0).setStrokeStyle(2, can ? color : 0x444a55);
    const style = { fontFamily: FONT, align: 'center' as const };
    this.ui.add([
      r,
      s.add.text(x + w / 2, y + 16, title, { ...style, fontSize: '15px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5),
      s.add.text(x + w / 2, y + (h < 90 ? 32 : 48), body, { ...style, fontSize: '11px', color: '#c8ccd4', wordWrap: { width: w - 14 } }).setOrigin(0.5, 0),
      s.add.text(x + w / 2, y + h - 12, `${cost}g`, { ...style, fontSize: '13px', color: can ? '#ffe066' : '#777', fontStyle: 'bold' }).setOrigin(0.5),
    ]);
    if (can) r.setInteractive().on('pointerup', this.tap(fn));
  }
}