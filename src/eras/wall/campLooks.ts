import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, HEIGHT, FONT } from '../../core/screen';
import type { CampData, CampPlot, CampBuilding } from './campState';
import { buildingContainer } from './campBuildingArt';

const MAP_BUILD_SCALE = 1.12;
const NIGHT_BUILD_SCALE = 1.95;

const PALISADE_PTS = [
  { x: 28, y: 465 },
  { x: WIDTH - 28, y: 465 },
  { x: WIDTH - 8, y: 132 },
  { x: WIDTH / 2 + 40, y: 88 },
  { x: WIDTH / 2 - 40, y: 88 },
  { x: 8, y: 132 },
];

/** Rich camp-map backdrop: forest, clearing, path, keep & gate. */
export function paintCampMapBack(scene: Phaser.Scene): void {
  const g = scene.add.graphics().setDepth(0);
  g.fillGradientStyle(0x0a1014, 0x0a1014, 0x142018, 0x1a2830, 1);
  g.fillRect(0, 0, WIDTH, HEIGHT);
  g.fillStyle(0x0d1410, 1);
  for (let x = -20; x < WIDTH + 30; x += 32) {
    const h = 50 + (x % 41);
    g.fillTriangle(x, 96, x + 16, 96 - h, x + 32, 96);
  }
  g.fillStyle(0x142018, 1);
  g.fillRect(0, 88, WIDTH, 36);
  g.fillStyle(0x3d5238, 1);
  g.fillEllipse(WIDTH / 2, 298, WIDTH - 28, 440);
  g.fillStyle(0x4a5c42, 0.5);
  g.fillEllipse(WIDTH / 2, 310, WIDTH - 70, 380);
  g.fillStyle(0x5a4838, 0.9);
  g.fillRect(WIDTH / 2 - 42, 118, 84, TUNING.gateY - 168);
  g.fillStyle(0x6a5848, 0.45);
  g.fillRect(WIDTH / 2 - 22, 118, 44, TUNING.gateY - 168);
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

function stake(g: Phaser.GameObjects.Graphics, x: number, y: number, tall: boolean): void {
  const h = tall ? 32 : 24;
  g.fillStyle(0x5a4838, 1);
  g.fillRect(x - 3, y - h + 8, 6, h);
  g.fillStyle(0x6a5030, 1);
  g.fillTriangle(x - 5, y - h + 8, x, y - h - 6, x + 5, y - h + 8);
}

export function drawPalisade(scene: Phaser.Scene, parent: Phaser.GameObjects.Container, _bold = false): void {
  const g = scene.add.graphics();
  g.fillStyle(0x3a4a36, 0.35);
  g.fillPoints(PALISADE_PTS, true);
  for (let i = 0; i < PALISADE_PTS.length; i++) {
    const a = PALISADE_PTS[i];
    const b = PALISADE_PTS[(i + 1) % PALISADE_PTS.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const steps = Math.max(2, Math.floor(len / 16));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      stake(g, a.x + dx * t, a.y + dy * t, s % 2 === 0);
    }
  }
  g.fillStyle(0x4a3828, 1);
  g.fillRect(WIDTH / 2 - 28, 455, 56, 14);
  parent.add(g);
}

export function drawEmptyPlot(scene: Phaser.Scene, p: CampPlot, selected: boolean): Phaser.GameObjects.Container {
  const c = scene.add.container(p.x, p.y).setDepth(6);
  const pad = scene.add.ellipse(0, 8, 88, 64, 0x354830, selected ? 0.75 : 0.45).setStrokeStyle(3, selected ? 0xffe066 : 0x8a9a7a, selected ? 1 : 0.85);
  const post = scene.add.rectangle(0, -8, 6, 28, 0x6a5030);
  const plus = scene.add.text(0, 10, '+', { fontFamily: FONT, fontSize: '28px', color: '#ffe066', fontStyle: 'bold' }).setOrigin(0.5);
  c.add([pad, post, plus]);
  if (!selected) scene.tweens.add({ targets: plus, alpha: 0.45, duration: 800, yoyo: true, repeat: -1 });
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

/** Night field: continuous ground from gate to camp — no floating oval. */
export function paintCampNight(scene: Phaser.Scene, camp: CampData | null): void {
  if (!camp) return;
  const top = TUNING.treelineY + 20;
  const bottom = TUNING.gateY - 48;
  const g = scene.add.graphics().setDepth(2.42);
  g.fillGradientStyle(0x2a3228, 0x2a3228, 0x22252c, 0x22252c, 1);
  g.fillRect(0, top, WIDTH, bottom - top);
  g.fillStyle(0x3a4534, 0.65);
  g.fillRect(20, top + 10, WIDTH - 40, bottom - top - 20);
  g.fillStyle(0x5a4838, 0.85);
  g.fillRect(WIDTH / 2 - 44, top, 88, bottom - top);
  g.fillStyle(0x6a5848, 0.4);
  g.fillRect(WIDTH / 2 - 24, top, 48, bottom - top);
  const layer = scene.add.container(0, 0).setDepth(2.55);
  layer.add(g);
  if (camp.palisade) drawPalisade(scene, layer, true);
  for (const p of camp.plots) {
    if (!p.building) continue;
    const b = buildingContainer(scene, p.building, p.level, NIGHT_BUILD_SCALE);
    b.setPosition(p.x, p.y);
    layer.add(b);
  }
}