import Phaser from 'phaser';
import { TUNING, type DefenseKind } from '../../tuning';
import { WIDTH, COLORS, FONT } from '../../core/screen';
import { PERKS, rollOffers, type PerkId } from './perks';
import { DEF_INFO, DEF_COLOR } from './defenseLooks';
import { campPushReadyText, outpostHeldText } from './narrative';
import type { Run } from './run';
import { rollNames } from './championStats';
import { drawChampRow } from './dayChampion';
import { GateVisual } from './gateVisual';
import { campAssaultScene, champArrivalScene } from './eraFlow';

const KINDS: DefenseKind[] = ['archer', 'bolt'];
const MAX_LEVEL = 2;

export class DayScreen {
  readonly offers: PerkId[];
  private taken: boolean[] = [false, false, false];
  private bought = 0;
  private slot = 0;
  private armed = false;
  private pushNote = '';
  doneY = 548;
  private ui: Phaser.GameObjects.Container;
  private marker: Phaser.GameObjects.Rectangle;

  constructor(
    private scene: Phaser.Scene,
    private run: Run,
    private header: string[],
    private gateBefore: number,
    private gateAfter: number,
    private onChange: () => void,
    private onDone: () => void,
  ) {
    this.offers = rollOffers(run.hp < TUNING.gateHp, run.perks);
    this.marker = scene.add.rectangle(0, TUNING.slotY, 44, 44).setStrokeStyle(3, COLORS.full).setDepth(60);
    this.ui = scene.add.container(0, 0).setDepth(60);
    TUNING.slotsX.forEach((x, i) => {
      const hit = scene.add.rectangle(x, TUNING.slotY, 70, 70, 0, 0).setDepth(61).setInteractive();
      hit.on('pointerup', this.tap(() => this.select(i)));
    });
    this.select(this.firstEmpty());
    scene.time.delayedCall(TUNING.tapDelayMs, () => (this.armed = true));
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
    const msg = this.run.doCampPush();
    if (!msg) return false;
    this.pushNote = msg;
    this.draw();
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
    this.ui.destroy();
    this.marker.destroy();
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
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => (this.ui.add(o), o);
    const text = (x: number, y: number, t: string, size: number, color = '#e6e6e6', bold = false) =>
      add(s.add.text(x, y, t, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', fontStyle: bold ? 'bold' : '' }).setOrigin(0.5));

    add(s.add.rectangle(0, 0, WIDTH, TUNING.gateY - 6, 0x0d0e11, 0.94).setOrigin(0));
    text(WIDTH / 2, 24, `DAY — after Night ${this.run.night - 1}`, 26, '#ffffff', true);
    add(
      s.add
        .text(WIDTH / 2, 44, this.header.join('\n'), { fontFamily: FONT, fontSize: '12px', color: '#b8c0cc', align: 'center', wordWrap: { width: WIDTH - 30 }, lineSpacing: 2 })
        .setOrigin(0.5, 0),
    );
    GateVisual.drawRepairBar(s, this.ui, 118, this.gateBefore, this.gateAfter);
    text(WIDTH / 2, 158, `${this.run.gold} gold` + (this.run.timber ? ` · ${this.run.timber} timber` : ''), 20, '#ffe066', true);

    const cost = this.cardCost();
    text(WIDTH / 2, 178, cost ? `HERO CARD — ${cost}g each` : 'HERO CARD — first pick free', 14, '#e6e6e6', true);
    this.offers.forEach((id, i) => {
      const x = 18 + i * 142;
      const atCap = id !== 'mason' && (this.run.perks[id] ?? 0) >= TUNING.perkCap;
      const can = !this.taken[i] && !atCap && this.run.gold >= cost;
      const card = add(s.add.rectangle(x, 190, 130, 96, this.taken[i] ? 0x24402a : 0x2a2e36).setOrigin(0).setStrokeStyle(2, can ? COLORS.full : 0x444a55));
      text(x + 65, 206, PERKS[id].name, 15, '#ffffff', true);
      text(x + 65, 238, PERKS[id].text, 12);
      const label = this.taken[i] ? 'TAKEN' : atCap ? 'MAX' : cost ? `${cost}g` : 'FREE';
      text(x + 65, 272, label, 12, this.taken[i] ? '#6fbf73' : '#ffe066', true);
      if (can) card.setInteractive().on('pointerup', this.tap(() => this.pick(i)));
    });

    text(WIDTH / 2, 304, 'WALL — tap a slot', 14, '#e6e6e6', true);
    const b = this.run.slots[this.slot];
    if (!b) {
      KINDS.forEach((k, i) => this.button(55 + i * 172, 318, 160, 88, DEF_INFO[k].name, DEF_INFO[k].text, TUNING[k].cost[0], DEF_COLOR[k], () => this.build(this.slot, k)));
    } else if (b.level < MAX_LEVEL) {
      const next = TUNING[b.kind].cost[b.level + 1];
      this.button(90, 318, 270, 88, `Upgrade ${DEF_INFO[b.kind].name}`, `Lv ${b.level + 1} → ${b.level + 2}\n${this.upgradeText(b.kind)}`, next, DEF_COLOR[b.kind], () => this.build(this.slot));
    } else {
      text(WIDTH / 2, 362, `${DEF_INFO[b.kind].name} maxed`, 15, '#9aa0aa');
    }

    drawChampRow(s, this.ui, this.run, this.names, 424, text, this.button.bind(this), (i) => this.tap(() => this.hire(i))(), () => this.tap(() => this.tend())());

    const pushY = 544;
    const champName = this.run.champ?.name;
    if (this.run.canPushCamp()) {
      text(WIDTH / 2, pushY - 12, 'ERA II — THE CLEARING', 12, '#c9a86a', true);
      this.button(60, pushY, 330, 84, 'Assault the Camp', campPushReadyText(champName), TUNING.campPushGold, 0x4a6a50, () => {
        if (!this.pushCamp()) return;
        this.armed = false;
        campAssaultScene(s, champName ?? 'Your Champion', () => {
          this.armed = true;
          this.draw();
        });
      });
    } else if (this.run.outpostSecured) {
      text(WIDTH / 2, pushY + 10, outpostHeldText(this.run.timber), 12, '#9ab89a');
    } else if (this.run.eraCleared) {
      text(WIDTH / 2, pushY + 10, 'Save gold to assault the raid camp.', 12, '#9ab89a');
    }
    if (this.pushNote) {
      const style = { fontFamily: FONT, fontSize: '12px', color: '#ffe066', fontStyle: 'bold', align: 'center', wordWrap: { width: WIDTH - 40 } };
      add(s.add.text(WIDTH / 2, pushY + 40, this.pushNote, style).setOrigin(0.5));
    }

    this.doneY = this.run.canPushCamp() || this.run.outpostSecured || this.run.eraCleared ? 672 : 548;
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
    const style = { fontFamily: FONT, align: 'center' };
    this.ui.add([
      r,
      s.add.text(x + w / 2, y + 16, title, { ...style, fontSize: '15px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5),
      s.add.text(x + w / 2, y + (h < 90 ? 32 : 48), body, { ...style, fontSize: '11px', color: '#c8ccd4', wordWrap: { width: w - 14 } }).setOrigin(0.5, 0),
      s.add.text(x + w / 2, y + h - 12, `${cost}g`, { ...style, fontSize: '13px', color: can ? '#ffe066' : '#777', fontStyle: 'bold' }).setOrigin(0.5),
    ]);
    if (can) r.setInteractive().on('pointerup', this.tap(fn));
  }
}