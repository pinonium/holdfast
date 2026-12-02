import Phaser from 'phaser';

export interface PressHandlers {
  /** Return false to let this press go (e.g. it landed on a HUD button) without claiming the finger. */
  accept?: (x: number, y: number) => boolean;
  down: (x: number, y: number) => void;
  move: (x: number, y: number) => void;
  up: (x: number, y: number) => void;
}

/**
 * Press / drag / release anywhere, mouse or touch. Only the first finger counts,
 * so a stray second touch can't cancel or double-fire a shot.
 */
export function onPress(scene: Phaser.Scene, h: PressHandlers): void {
  let active: number | null = null;
  scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
    if (active !== null) return;
    if (h.accept && !h.accept(p.worldX, p.worldY)) return;
    active = p.id;
    h.down(p.worldX, p.worldY);
  });
  scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
    if (p.id === active) h.move(p.worldX, p.worldY);
  });
  const release = (p: Phaser.Input.Pointer) => {
    if (p.id !== active) return;
    active = null;
    h.up(p.worldX, p.worldY);
  };
  scene.input.on('pointerup', release);
  scene.input.on('pointerupoutside', release);
}
