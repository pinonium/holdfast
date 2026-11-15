import Phaser from 'phaser';
import { TUNING, type DefenseKind } from '../../tuning';

export const DEF_COLOR: Record<DefenseKind, number> = { archer: 0x9fb4c8, spikes: 0x7c8089, bolt: 0xc48a5c };

export const DEF_INFO: Record<DefenseKind, { name: string; text: string }> = {
  archer: { name: 'Archer', text: 'Shoots the closest\nenemy. Skips shields.' },
  spikes: { name: 'Spikes', text: 'Slows + pricks\nanything in its lane.' },
  bolt: { name: 'Bolt', text: 'Slow, heavy. Hunts\nshields + brutes.' },
};

/**
 * Gray-box look of a built defense at a wall slot, with level pips.
 * Archer = small blue-gray post, Bolt = wide orange-brown block, Spikes = a field of tiny teeth in its lane.
 */
export function makeDefenseLook(scene: Phaser.Scene, kind: DefenseKind, x: number, level: number) {
  const y = TUNING.slotY;
  const c = scene.add.container(x, y).setDepth(4);
  const color = DEF_COLOR[kind];
  let head: Phaser.GameObjects.Shape;
  if (kind === 'archer') {
    head = scene.add.rectangle(0, 0, 24, 30, color);
  } else if (kind === 'bolt') {
    head = scene.add.rectangle(0, 0, 38, 24, color).setStrokeStyle(2, 0x000000, 0.4);
  } else {
    head = scene.add.rectangle(0, 0, 30, 10, color);
    const teeth = scene.add.graphics().setDepth(1);
    teeth.fillStyle(color, 0.55);
    const { top, bottom } = TUNING.spikes;
    for (let ty = top; ty <= bottom; ty += 22) {
      for (let tx = x - TUNING.laneHalf + 8; tx < x + TUNING.laneHalf; tx += 16) {
        const ox = (ty / 22) % 2 ? 8 : 0;
        teeth.fillTriangle(tx + ox - 5, ty + 5, tx + ox + 5, ty + 5, tx + ox, ty - 5);
      }
    }
    c.once('destroy', () => teeth.destroy());
  }
  c.add(head);
  for (let i = 0; i <= level; i++) c.add(scene.add.rectangle(-8 + i * 8, 24, 5, 5, 0xffe066));
  return { root: c, head };
}

/** Empty slot marker. */
export function makeEmptySlot(scene: Phaser.Scene, x: number) {
  return scene.add.rectangle(x, TUNING.slotY, 30, 30).setStrokeStyle(2, 0xffffff, 0.18).setDepth(4);
}
