import Phaser from 'phaser';
import { COLORS, FONT } from './screen';

/** Briefly flash a shape white, then restore its color. */
export function flash(scene: Phaser.Scene, shape: Phaser.GameObjects.Shape, color: number, ms: number): void {
  shape.setFillStyle(COLORS.white);
  scene.time.delayedCall(ms, () => {
    if (shape.active) shape.setFillStyle(color);
  });
}

/** Quick death pop: an expanding ring plus a few flying bits. */
export function pop(scene: Phaser.Scene, x: number, y: number, radius: number, color: number): void {
  const ring = scene.add.circle(x, y, radius, color, 0).setStrokeStyle(3, COLORS.white);
  scene.tweens.add({ targets: ring, scale: 1.9, alpha: 0, duration: 180, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5 + Math.random() * 0.6;
    const bit = scene.add.rectangle(x, y, 5, 5, color);
    const dist = radius + 16 + Math.random() * 14;
    scene.tweens.add({
      targets: bit,
      x: x + Math.cos(a) * dist,
      y: y + Math.sin(a) * dist,
      alpha: 0,
      angle: 180,
      duration: 260,
      ease: 'Quad.easeOut',
      onComplete: () => bit.destroy(),
    });
  }
}

/** Small camera shake. */
export function shake(scene: Phaser.Scene, strength: number, ms: number): void {
  scene.cameras.main.shake(ms, strength);
}

/** Floating text that rises and fades (score pops, "PIERCE x3", "BLOCKED"). */
export function floatText(scene: Phaser.Scene, x: number, y: number, text: string, color = '#ffffff', size = 18): void {
  const t = scene.add
    .text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: 'bold' })
    .setOrigin(0.5)
    .setDepth(50);
  scene.tweens.add({ targets: t, y: y - 36, alpha: 0, duration: 650, ease: 'Quad.easeOut', onComplete: () => t.destroy() });
}

/** Scale punch (e.g. multiplier text bump). */
export function punch(scene: Phaser.Scene, target: Phaser.GameObjects.Components.Transform, amount = 1.3): void {
  scene.tweens.killTweensOf(target);
  target.setScale(amount);
  scene.tweens.add({ targets: target, scale: 1, duration: 140, ease: 'Quad.easeOut' });
}
