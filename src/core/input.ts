import Phaser from 'phaser';

/**
 * Tap/click anywhere. Calls back with the point in game coordinates.
 * Works the same for mouse and touch (Phaser unifies both as pointers).
 */
export function onTap(scene: Phaser.Scene, cb: (x: number, y: number) => void): void {
  scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => cb(p.worldX, p.worldY));
}
