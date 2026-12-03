import Phaser from 'phaser';
import { TUNING, type EnemyKind } from '../../tuning';
import { COLORS, FONT } from '../../core/screen';

export const KIND_COLOR: Record<EnemyKind, number> = {
  grunt: COLORS.grunt,
  runner: COLORS.runner,
  shield: COLORS.shield,
  brute: COLORS.brute,
  captain: COLORS.captain,
};

/**
 * Gray-box look per enemy kind, so each reads at a glance:
 * grunt = circle, runner = triangle, shield = circle + bar, brute = square, captain = banner + crown.
 */
export function makeLook(scene: Phaser.Scene, kind: EnemyKind, x: number, y: number, scale = 1) {
  const r = TUNING[kind].radius * scale;
  const color = KIND_COLOR[kind];
  const root = scene.add.container(x, y);
  let body: Phaser.GameObjects.Shape;
  let bar: Phaser.GameObjects.Rectangle | undefined;
  let label: Phaser.GameObjects.Text | undefined;
  if (kind === 'runner') {
    body = scene.add.triangle(0, 0, 0, 0, r * 2, 0, r, r * 2, color);
  } else if (kind === 'brute') {
    body = scene.add.rectangle(0, 0, r * 2, r * 2, color).setStrokeStyle(3 * scale, 0x000000, 0.35);
  } else if (kind === 'captain') {
    body = scene.add.rectangle(0, 0, r * 1.4, r * 2, color).setStrokeStyle(3, 0xc9a86a, 0.9);
    const banner = scene.add.rectangle(r * 0.9, -r * 0.5, 6, r * 2.2, 0x6a5030);
    const flag = scene.add.rectangle(r * 0.9 + 5, -r * 1.2, 18, 14, 0xc0564b);
    const crown = scene.add.triangle(0, -r - 4, -10, -r + 6, 0, -r - 10, 10, -r + 6, 0xc9a86a);
    label = scene.add.text(0, r + 10, 'Captain', { fontFamily: FONT, fontSize: `${10 * scale}px`, color: '#ffe066', fontStyle: 'bold' }).setOrigin(0.5);
    root.add([body, banner, flag, crown, label]);
    return { root, body, bar, label, radius: r, color };
  } else {
    body = scene.add.circle(0, 0, r, color);
  }
  root.add(body);
  if (kind === 'shield') {
    bar = scene.add.rectangle(0, r + 3 * scale, r * 2.6, 7 * scale, COLORS.shieldBar);
    root.add(bar);
  }
  return { root, body, bar, label, radius: r, color };
}