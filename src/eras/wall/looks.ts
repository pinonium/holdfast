import Phaser from 'phaser';
import { TUNING, type EnemyKind } from '../../tuning';
import { COLORS } from '../../core/screen';

export const KIND_COLOR: Record<EnemyKind, number> = {
  grunt: COLORS.grunt,
  runner: COLORS.runner,
  shield: COLORS.shield,
  brute: COLORS.brute,
};

/**
 * Gray-box look per enemy kind, so each reads at a glance:
 * grunt = circle, runner = down-pointing triangle, shield = circle behind a bar, brute = big square.
 * Returns the container and the main body shape (for hit flashes).
 */
export function makeLook(scene: Phaser.Scene, kind: EnemyKind, x: number, y: number, scale = 1) {
  const r = TUNING[kind].radius * scale;
  const color = KIND_COLOR[kind];
  const root = scene.add.container(x, y);
  let body: Phaser.GameObjects.Shape;
  let bar: Phaser.GameObjects.Rectangle | undefined;
  if (kind === 'runner') {
    body = scene.add.triangle(0, 0, 0, 0, r * 2, 0, r, r * 2, color);
  } else if (kind === 'brute') {
    body = scene.add.rectangle(0, 0, r * 2, r * 2, color).setStrokeStyle(3 * scale, 0x000000, 0.35);
  } else {
    body = scene.add.circle(0, 0, r, color);
  }
  root.add(body);
  if (kind === 'shield') {
    bar = scene.add.rectangle(0, r + 3 * scale, r * 2.6, 7 * scale, COLORS.shieldBar);
    root.add(bar);
  }
  return { root, body, bar, radius: r, color };
}
