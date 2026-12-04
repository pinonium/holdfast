import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { FONT } from '../../core/screen';
import { punch } from '../../core/juice';
import { CHAMP_COLOR } from './champion';

const B = TUNING.champion.rallyBtn;

/**
 * One-thumb command: the RALLY button in the strip below the gate (touches there never shoot).
 * Fires on press - any finger, so it works while another finger is drawing the bow.
 */
export class RallyButton {
  private box: Phaser.GameObjects.Rectangle;
  private fill: Phaser.GameObjects.Rectangle;
  private label: Phaser.GameObjects.Text;
  private wasReady = false;
  private parts: Phaser.GameObjects.GameObject[];

  constructor(
    private scene: Phaser.Scene,
    name: string,
    onPress: () => void,
  ) {
    const left = B.x - B.w / 2;
    this.box = scene.add.rectangle(B.x, B.y, B.w, B.h, 0x1d1729, 0.95).setStrokeStyle(2, CHAMP_COLOR).setDepth(31);
    this.fill = scene.add.rectangle(left, B.y, 0, B.h, CHAMP_COLOR, 0.55).setOrigin(0, 0.5).setDepth(31);
    this.label = scene.add
      .text(B.x, B.y, '', { fontFamily: FONT, fontSize: '15px', color: '#ffffff', fontStyle: 'bold', align: 'center' })
      .setOrigin(0.5)
      .setDepth(32);
    const nameTag = scene.add
      .text(B.x, B.y - B.h / 2 - 8, name, { fontFamily: FONT, fontSize: '10px', color: '#d6b3ff' })
      .setOrigin(0.5)
      .setDepth(32);
    this.parts = [this.box, this.fill, this.label, nameTag];
    this.box.setInteractive().on('pointerdown', () => onPress());
  }

  setVisible(visible: boolean): void {
    this.parts.forEach((p) => (p as unknown as Phaser.GameObjects.Components.Visible).setVisible(visible));
  }

  /** `cd` seconds left of `cdMax`; `state` overrides the label when the Champion can't answer. */
  update(cd: number, cdMax: number, state: 'ok' | 'down' | 'rest' | 'busy'): void {
    const ready = state === 'ok' && cd <= 0;
    const f = state === 'ok' ? 1 - Math.min(1, cd / cdMax) : 0;
    this.fill.width = B.w * f;
    this.fill.setFillStyle(ready ? 0xffe066 : CHAMP_COLOR, ready ? 0.9 : 0.55);
    const text = state === 'down' ? 'DOWN' : state === 'rest' ? 'RESTING' : state === 'busy' ? 'CHARGE!' : ready ? 'RALLY' : `${Math.ceil(cd)}s`;
    this.label.setText(text).setColor(ready ? '#1a1406' : '#ffffff');
    this.box.setStrokeStyle(2, ready ? 0xffe066 : 0x5a4d7a);
    if (ready && !this.wasReady) punch(this.scene, this.label, 1.4);
    this.wasReady = ready;
  }
}
