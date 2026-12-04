import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, HEIGHT, FONT } from '../../core/screen';
import type { CampData, CampPlot, CampBuilding } from './campState';
import { buildingContainer } from './campBuildingArt';

const MAP_BUILD_SCALE = 1.12;
const NIGHT_BUILD_SCALE = 2.05;

/** Rich camp-map backdrop: forest, clearing, path, keep & gate. */
export function paintCampMapBack(scene: Phaser.Scene): void {
  const g = scene.add.graphics().setDepth(0);
  g.fillGradientStyle(0x0a1014, 0x0a1014, 0x142018, 0x1a2830, 1);
  g.fillRect(0, 0, WIDTH, HEIGHT);
  // forest ring
  g.fillStyle(0x0d1410, 1);
  for (let x = -20; x < WIDTH + 30; x += 32) {
    const h = 50 + (x % 41);
    g.fillTriangle(x, 96, x + 16, 96 - h, x + 32, 96);
  }
  g.fillStyle(0x142018, 1);
  g.fillRect(0, 88, WIDTH, 36);
  // meadow
  g.fillStyle(0x3d5238, 1);
  g.fillEllipse(WIDTH / 2, 340, WIDTH - 24, 500);
  g.fillStyle(0x4a5c42, 0.55);
  g.fillEllipse(WIDTH / 2, 360, WIDTH - 80, 420);
  // wheel tracks / path to gate
  g.fillStyle(0x5a4838, 0.9);
  g.fillRect(WIDTH / 2 - 42, 118, 84, TUNING.gateY - 150);
  g.fillStyle(0x6a5848, 0.45);
  g.fillRect(WIDTH / 2 - 22, 118, 44, TUNING.gateY - 150);
  // keep platform
  g.fillStyle(0x2a2e36, 1);
  g.fillRect(0, TUNING.gateY - 102, WIDTH, 102);
  const keep = scene.add.graphics().setDepth(3);
  keep.fillStyle(0x383d48, 1);
  for (let x = 8; x < WIDTH; x += 36) keep.fillRect(x, TUNING.gateY - 112, 22, 14);
  keep.fillStyle(0x4a5058, 1);
  keep.fillRect(WIDTH / 2 - 68, TUNING.gateY - 78, 136, 62);
  keep.fillTriangle(WIDTH / 2 - 68, TUNING.gateY - 78, WIDTH / 2, TUNING.gateY - 118, WIDTH / 2 + 68, TUNING.gateY - 78);
  keep.fillStyle(0x2a1810, 1);
  keep.fillRect(WIDTH / 2 - 22, TUNING.gateY - 42, 44, 38);
  keep.fillStyle(0x8a8f99, 0.35);
  keep.fillRect(WIDTH / 2 - 18, TUNING.gateY - 38, 36, 30);
  scene.add
    .text(WIDTH / 2, TUNING.gateY - 92, 'KEEP & GATE — tap to repair', {
      fontFamily: FONT,
      fontSize: '11px',
      color: '#b8c8d0',
      fontStyle: 'bold',
    })
    .setOrigin(0.5)
    .setDepth(4);
}

export function drawPalisade(scene: Phaser.Scene, parent: Phaser.GameObjects.Container, bold = false): void {
  const g = scene.add.graphics();
  const w = bold ? 5 : 4;
  g.lineStyle(w, 0x6a5030, 1);
  const pts = [
    { x: 32, y: 480 },
    { x: WIDTH - 32, y: 480 },
    { x: WIDTH - 12, y: 128 },
    { x: WIDTH / 2 + 36, y: 82 },
    { x: WIDTH / 2 - 36, y: 82 },
    { x: 12, y: 128 },
  ];
  g.strokePoints(pts, true);
  for (const p of pts) {
    g.fillStyle(0x5a4838, 1);
    g.fillTriangle(p.x, p.y, p.x + 8, p.y - 26, p.x + 16, p.y);
  }
  parent.add(g);
}

export function drawEmptyPlot(scene: Phaser.Scene, p: CampPlot, selected: boolean): Phaser.GameObjects.Container {
  const c = scene.add.container(p.x, p.y).setDepth(6);
  const pad = scene.add.ellipse(0, 8, 88, 64, 0x354830, selected ? 0.75 : 0.45).setStrokeStyle(3, selected ? 0xffe066 : 0x8a9a7a, selected ? 1 : 0.85);
  const post = scene.add.rectangle(0, -8, 6, 28, 0x6a5030);
  const plus = scene.add.text(0, 10, '+', { fontFamily: FONT, fontSize: '28px', color: '#ffe066', fontStyle: 'bold' }).setOrigin(0.5);
  c.add([pad, post, plus]);
  if (!selected) {
    scene.tweens.add({ targets: plus, alpha: 0.45, duration: 800, yoyo: true, repeat: -1 });
  }
  return c;
}

export function drawCampBuilding(scene: Phaser.Scene, kind: CampBuilding, level: number, x: number, y: number): Phaser.GameObjects.Container {
  const c = buildingContainer(scene, kind, level, MAP_BUILD_SCALE);
  c.setPosition(x, y);
  c.setDepth(7);
  return c;
}

export function plotHighlight(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Graphics {
  const h = scene.add.graphics().setDepth(5);
  h.lineStyle(3, 0xffe066, 0.95);
  h.strokeEllipse(x, y + 6, 96, 72);
  return h;
}

/** Night: hamlet visible beyond the wall at readable size. */
export function paintCampNight(scene: Phaser.Scene, camp: CampData | null): void {
  if (!camp) return;
  const layer = scene.add.container(0, 0).setDepth(2.55);
  const ground = scene.add.graphics();
  ground.fillStyle(0x3a4a36, 0.92);
  ground.fillEllipse(WIDTH / 2, 268, WIDTH - 50, 380);
  ground.fillStyle(0x5a4838, 0.65);
  ground.fillRect(WIDTH / 2 - 40, TUNING.treelineY + 20, 80, 340);
  layer.add(ground);
  if (camp.palisade) drawPalisade(scene, layer, true);
  for (const p of camp.plots) {
    if (!p.building) continue;
    const b = buildingContainer(scene, p.building, p.level, NIGHT_BUILD_SCALE);
    b.setPosition(p.x, p.y);
    layer.add(b);
  }
}