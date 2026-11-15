import Phaser from 'phaser';
import { TUNING, type DefenseKind } from '../../tuning';
import { WIDTH, COLORS, FONT } from '../../core/screen';
import { PERKS, rollOffers, type PerkId } from './perks';
import { DEF_INFO, DEF_COLOR } from './defenseLooks';
import type { Run } from './run';

const KINDS: DefenseKind[] = ['archer', 'spikes', 'bolt'];
const MAX_LEVEL = 2; // 0-based: lv1..lv3

/**
 * Between nights: no timer. Pick one free hero card (more cost gold), build or upgrade
 * defenses on the wall slots, then Done. Nothing ticks while this is up.
 */
export class DayScreen {
  readonly offers: PerkId[];
  private taken: boolean[] = [false, false, false];
  private bought = 0; // cards taken this Day
  private slot = 0; // selected wall slot
  private armed = false; // ignore taps for a moment so a last shot of the night can't press a button
  private ui: Phaser.GameObjects.Container;
  private marker: Phaser.GameObjects.Rectangle;

  constructor(
    private scene: Phaser.Scene,
    private run: Run,
    private header: string[],
    private onChange: () => void, // redraw defenses on the wall
    private onDone: () => void,
  ) {
    this.offers = rollOffers(run.hp < TUNING.gateHp);
    this.marker = scene.add.rectangle(0, TUNING.slotY, 44, 44).setStrokeStyle(3, COLORS.full).setDepth(60);
    this.ui = scene.add.container(0, 0).setDepth(60);
    // Tapping a wall slot selects it.
    TUNING.slotsX.forEach((x, i) => {
      const hit = scene.add.rectangle(x, TUNING.slotY, 70, 70, 0, 0).setDepth(61).setInteractive();
      hit.on('pointerup', this.tap(() => this.select(i)));
    });
    this.select(this.firstEmpty());
    scene.time.delayedCall(TUNING.tapDelayMs, () => (this.armed = true));
  }

  /** Wrap a button handler so it only works once the screen is armed. */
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
    if (this.taken[i] || this.run.gold < cost) return false;
    this.run.gold -= cost;
    this.taken[i] = true;
    this.bought++;
    this.run.addPerk(this.offers[i]);
    this.draw();
    return true;
  }

  /** Build on an empty slot, or upgrade what's there. */
  build(slot: number, kind?: DefenseKind): boolean {
    const b = this.run.slots[slot];
    const k = b ? b.kind : kind;
    if (!k) return false;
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

  done(): void {
    this.ui.destroy();
    this.marker.destroy();
    this.onDone();
  }

  select(i: number): void {
    this.slot = i;
    this.marker.x = TUNING.slotsX[i];
    this.draw();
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
    text(WIDTH / 2, 34, `DAY ${this.run.night - 1}`, 34, '#ffffff', true);
    text(WIDTH / 2, 74, this.header.join('\n'), 14, '#9aa0aa');
    text(WIDTH / 2, 116, `${this.run.gold} gold`, 22, '#ffe066', true);

    const cost = this.cardCost();
    text(WIDTH / 2, 148, cost ? `HERO CARD - ${cost} gold each` : 'HERO CARD - pick 1 free', 15, '#e6e6e6', true);
    this.offers.forEach((id, i) => {
      const x = 18 + i * 142;
      const can = !this.taken[i] && this.run.gold >= cost;
      const card = add(s.add.rectangle(x, 164, 130, 120, this.taken[i] ? 0x24402a : 0x2a2e36).setOrigin(0).setStrokeStyle(2, can ? COLORS.full : 0x444a55));
      text(x + 65, 186, PERKS[id].name, 16, '#ffffff', true);
      text(x + 65, 226, PERKS[id].text, 13);
      text(x + 65, 268, this.taken[i] ? 'TAKEN' : cost ? `${cost}g` : 'FREE', 13, this.taken[i] ? '#6fbf73' : '#ffe066', true);
      if (can) card.setInteractive().on('pointerup', this.tap(() => this.pick(i)));
    });

    text(WIDTH / 2, 316, 'DEFENSES - tap a slot on the wall', 15, '#e6e6e6', true);
    const b = this.run.slots[this.slot];
    if (!b) {
      KINDS.forEach((k, i) => this.button(18 + i * 142, 334, 130, 112, DEF_INFO[k].name, DEF_INFO[k].text, TUNING[k].cost[0], DEF_COLOR[k], () => this.build(this.slot, k)));
    } else if (b.level < MAX_LEVEL) {
      const next = TUNING[b.kind].cost[b.level + 1];
      this.button(90, 334, 270, 112, `Upgrade ${DEF_INFO[b.kind].name}`, `level ${b.level + 1} -> ${b.level + 2}\n${this.upgradeText(b.kind)}`, next, DEF_COLOR[b.kind], () => this.build(this.slot));
    } else {
      text(WIDTH / 2, 390, `${DEF_INFO[b.kind].name} is maxed`, 16, '#9aa0aa');
    }

    const doneBtn = add(s.add.rectangle(WIDTH / 2, 560, 300, 64, COLORS.hpGood).setInteractive());
    text(WIDTH / 2, 560, `DONE - start Night ${this.run.night}`, 20, '#0d0e11', true);
    doneBtn.on('pointerup', this.tap(() => this.done()));
  }

  private upgradeText(k: DefenseKind): string {
    return k === 'archer' ? 'shoots faster' : k === 'spikes' ? 'slower + pricks faster' : 'faster + harder';
  }

  private button(x: number, y: number, w: number, h: number, title: string, body: string, cost: number, color: number, fn: () => void): void {
    const s = this.scene;
    const can = this.run.gold >= cost;
    const r = s.add.rectangle(x, y, w, h, 0x2a2e36).setOrigin(0).setStrokeStyle(2, can ? color : 0x444a55);
    const style = { fontFamily: FONT, align: 'center' };
    this.ui.add([
      r,
      s.add.text(x + w / 2, y + 18, title, { ...style, fontSize: '16px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5),
      s.add.text(x + w / 2, y + 54, body, { ...style, fontSize: '12px', color: '#c8ccd4' }).setOrigin(0.5),
      s.add.text(x + w / 2, y + h - 14, `${cost}g`, { ...style, fontSize: '14px', color: can ? '#ffe066' : '#777', fontStyle: 'bold' }).setOrigin(0.5),
    ]);
    if (can) r.setInteractive().on('pointerup', this.tap(fn));
  }
}
