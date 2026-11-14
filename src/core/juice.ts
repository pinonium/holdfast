import Phaser from 'phaser';
import { COLORS } from './screen';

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
  scene.tweens.add({
    targets: ring,
    scale: 1.9,
    alpha: 0,
    duration: 180,
    ease: 'Quad.easeOut',
    onComplete: () => ring.destroy(),
  });
  const bits = 5;
  for (let i = 0; i < bits; i++) {
    const a = (Math.PI * 2 * i) / bits + Math.random() * 0.6;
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

/** Tiny squash on an object (e.g. the player recoiling when firing). */
export function kick(scene: Phaser.Scene, target: Phaser.GameObjects.Components.Transform, amount = 0.85): void {
  scene.tweens.killTweensOf(target);
  target.scaleY = amount;
  scene.tweens.add({ targets: target, scaleY: 1, duration: 90, ease: 'Quad.easeOut' });
}
