import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, HEIGHT, FONT } from '../../core/screen';
import type { CampData, CampPlot, CampBuilding } from './campState';
import { buildingContainer } from './campBuildingArt';

const MAP_BUILD_SCALE = TUNING.camp.mapBuildScale;
const NIGHT_BUILD_SCALE = TUNING.camp.nightBuildScale;

const PALISADE_PTS = [
  { x: 18, y: 478 },
  { x: WIDTH - 18, y: 478 },
  { x: WIDTH - 6, y: 118 },
  { x: WIDTH / 2 + 48, y: 78 },
  { x: WIDTH / 2 - 48, y: 78 },
  { x: 6, y: 118 },
];

/** Rich camp-map backdrop: forest, clearing, path, keep & gate. */
export function paintCampMapBack(scene: Phaser.Scene): void {
  const g = scene.add.graphics().setDepth(0);
  g.fillGradientStyle(0x0a1014, 0x0a1014, 0x142018, 0x1a2830, 1);
  g.fillRect(0, 0, WIDTH, HEIGHT);
  g.fillStyle(0x0a100c, 1);
  g.fillRect(0, 92, 56, TUNING.gateY - 140);
  g.fillRect(WIDTH - 56, 92, 56, TUNING.gateY - 140);
  for (const sx of [4, WIDTH - 52]) {
    g.fillStyle(0x0d1410, 1);
    for (let i = 0; i < 6; i++) {
      const x = sx + i * 22;
      const h = 52 + (i % 3) * 16;
      g.fillTriangle(x, 120, x + 10, 120 - h, x + 20, 120);
    }
  }
  g.fillStyle(0x0d1410, 1);
  for (let x = -20; x < WIDTH + 30; x += 36) {
    const h = 36 + (x % 29);
    g.fillTriangle(x, 94, x + 14, 94 - h, x + 28, 94);
  }
  g.fillStyle(0x142018, 1);
  g.fillRect(0, 86, WIDTH, 40);
  g.fillStyle(0x3d5238, 1);
  g.fillEllipse(WIDTH / 2, 292, WIDTH - 48, 400);
  g.fillStyle(0x445a3e, 0.55);
  g.fillEllipse(WIDTH / 2, 300, WIDTH - 100, 340);
  g.fillStyle(0x2a3824, 0.35);
  g.fillEllipse(120, 250, 90, 50);
  g.fillEllipse(330, 240, 80, 45);
  for (let i = 0; i < 5; i++) {
    g.fillStyle(0x4a3828, 1);
    g.fillRect(70 + i * 78, 330 + (i % 2) * 40, 8, 14);
    g.fillStyle(0x3a5034, 0.4);
    g.fillCircle(74 + i * 78, 348 + (i % 2) * 40, 16);
  }
  g.fillStyle(0x5a4838, 0.9);
  g.fillRect(WIDTH / 2 - 42, 118, 84, TUNING.gateY - 168);
  g.fillStyle(0x6a5848, 0.45);
  g.fillRect(WIDTH / 2 - 22, 118, 44, TUNING.gateY - 168);
  g.fillStyle(0x2a2e36, 1);
  g.fillRect(0, TUNING.gateY - 102, WIDTH, 102);
  const keep = scene.add.graphics().setDepth(3);
  keep.fillStyle(0x383d48, 1);
  for (let x = 8; x < WIDTH; x += 36) keep.fillRect(x, TUNING.gateY - 112, 22, 14);
  keep.fillStyle(0x525864, 1);
  keep.fillRect(WIDTH / 2 - 78, TUNING.gateY - 82, 156, 66);
  keep.fillTriangle(WIDTH / 2 - 78, TUNING.gateY - 82, WIDTH / 2, TUNING.gateY - 124, WIDTH / 2 + 78, TUNING.gateY - 82);
  keep.fillStyle(0x3a4048, 1);
  keep.fillRect(WIDTH / 2 - 84, TUNING.gateY - 86, 12, 70);
  keep.fillRect(WIDTH / 2 + 72, TUNING.gateY - 86, 12, 70);
  keep.fillStyle(0x2a1810, 1);
  keep.fillRect(WIDTH / 2 - 26, TUNING.gateY - 44, 52, 42);
  keep.fillStyle(0x6a5030, 1);
  keep.fillRect(WIDTH / 2 - 30, TUNING.gateY - 48, 8, 46);
  keep.fillRect(WIDTH / 2 + 22, TUNING.gateY - 48, 8, 46);
  keep.fillStyle(0x1a1410, 1);
  keep.fillRect(WIDTH / 2 - 14, TUNING.gateY - 38, 28, 32);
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
  const pad = scene.add.ellipse(0, 8, 72, 56, 0x354830, selected ? 0.75 : 0.45).setStrokeStyle(3, selected ? 0xffe066 : 0x8a9a7a, selected ? 1 : 0.85);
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
  h.strokeEllipse(x, y + 6, 84, 62);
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