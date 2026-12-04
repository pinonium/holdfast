import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, HEIGHT, COLORS } from '../../core/screen';
import type { CampData } from './campState';
import { paintCampNight } from './campLooks';

/** Sky, treeline, wall — Era II shows your hamlet beyond the gate. */
export function paintNightBack(scene: Phaser.Scene, eraCleared = false, outpostSecured = false, camp: CampData | null = null): void {
  const g = scene.add.graphics().setDepth(0);
  g.fillGradientStyle(0x0a0c14, 0x0a0c14, 0x1a1f2a, 0x1a1f2a, 1);
  g.fillRect(0, 0, WIDTH, TUNING.gateY);
  scene.add.circle(WIDTH - 72, 88, 22, 0xe8e4d0, 0.85).setDepth(1);
  scene.add.circle(WIDTH - 64, 82, 20, 0x1a1f2a, 0.9).setDepth(1);
  const trees = scene.add.graphics().setDepth(2);
  trees.fillStyle(0x0d1410, 1);
  for (let x = -10; x < WIDTH + 20; x += 28) {
    const h = 40 + (x % 37);
    trees.fillTriangle(x, TUNING.treelineY + 8, x + 14, TUNING.treelineY - h, x + 28, TUNING.treelineY + 8);
  }
  trees.fillStyle(0x142018, 1);
  trees.fillRect(0, TUNING.treelineY, WIDTH, 18);
  if (eraCleared && camp) paintCampNight(scene, camp);
  else if (outpostSecured) paintFriendlyOutpost(scene);
  else if (eraCleared) paintEnemyCamp(scene);
  const torch = scene.add.circle(WIDTH / 2 - 50, TUNING.gateY + 10, 48, 0xffa040, 0.12).setDepth(3);
  scene.add.circle(WIDTH / 2 + 50, TUNING.gateY + 10, 48, 0xffa040, 0.12).setDepth(3);
  scene.add.rectangle(WIDTH / 2 - 50, TUNING.gateY + 24, 6, 18, 0x6a5030).setDepth(4);
  scene.add.rectangle(WIDTH / 2 + 50, TUNING.gateY + 24, 6, 18, 0x6a5030).setDepth(4);
  scene.tweens.add({ targets: torch, alpha: 0.08, duration: 900, yoyo: true, repeat: -1 });
  const wall = scene.add.graphics().setDepth(4);
  wall.fillStyle(0x2c3038, 1);
  wall.fillRect(0, TUNING.gateY - 42, WIDTH, 38);
  wall.fillStyle(0x383d48, 1);
  for (let x = 8; x < WIDTH; x += 36) wall.fillRect(x, TUNING.gateY - 52, 22, 12);
  wall.fillStyle(COLORS.ground, 1);
  wall.fillRect(0, TUNING.gateY + 6, WIDTH, HEIGHT - TUNING.gateY - 6);
}

function paintEnemyCamp(scene: Phaser.Scene): void {
  const camp = scene.add.graphics().setDepth(2.5);
  camp.fillStyle(0x3a2820, 1);
  camp.fillRect(WIDTH / 2 - 55, TUNING.treelineY - 8, 110, 38);
  camp.fillStyle(0xc0564b, 0.9);
  camp.fillRect(WIDTH / 2 + 20, TUNING.treelineY + 4, 10, 22);
  camp.fillStyle(0xff8040, 0.55);
  camp.fillCircle(WIDTH / 2 + 25, TUNING.treelineY + 2, 11);
}

export function paintFriendlyOutpost(scene: Phaser.Scene, parent?: Phaser.GameObjects.Container): Phaser.GameObjects.Container {
  const layer = parent ?? scene.add.container(WIDTH / 2, TUNING.treelineY).setDepth(2.5);
  const g = scene.add.graphics();
  const cx = parent ? 0 : WIDTH / 2;
  const ty = parent ? 0 : TUNING.treelineY;
  g.fillStyle(0x4a5a40, 1);
  g.fillRect(cx - 70, ty - 6, 140, 44);
  g.fillStyle(0x6a5030, 1);
  g.fillRect(cx - 42, ty + 6, 36, 28);
  g.fillTriangle(cx - 42, ty + 6, cx - 24, ty - 22, cx - 6, ty + 6);
  g.fillStyle(0x6a5030, 1);
  g.fillRect(cx + 8, ty + 10, 28, 24);
  g.fillTriangle(cx + 8, ty + 10, cx + 22, ty - 12, cx + 36, ty + 10);
  g.fillStyle(0x8a9a7a, 1);
  g.fillRect(cx - 18, ty + 18, 14, 16);
  g.fillStyle(0xffc040, 0.65);
  g.fillCircle(cx + 50, ty + 8, 9);
  const flag = scene.add.text(cx, ty + 38, 'YOUR OUTPOST', {
    fontFamily: 'system-ui, sans-serif',
    fontSize: '11px',
    color: '#9fd0a0',
    fontStyle: 'bold',
  }).setOrigin(0.5);
  if (!parent) layer.add([g, flag]);
  else layer.add([g, flag]);
  return layer;
}