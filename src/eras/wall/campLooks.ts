import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, HEIGHT, FONT } from '../../core/screen';
import type { CampData, CampPlot, CampBuilding } from './campState';

/** Zoomed-out camp map backdrop for Era II dawns. */
export function paintCampMapBack(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics().setDepth(0);
  g.fillGradientStyle(0x12161c, 0x12161c, 0x1e2830, 0x243038, 1);
  g.fillRect(0, 0, WIDTH, HEIGHT);
  // clearing
  g.fillStyle(0x3a4a36, 1);
  g.fillEllipse(WIDTH / 2, 320, WIDTH - 40, 520);
  g.fillStyle(0x2d3828, 1);
  g.fillRect(0, TUNING.gateY - 120, WIDTH, 120);
  // path from gate
  g.fillStyle(0x4a4034, 0.85);
  g.fillRect(WIDTH / 2 - 36, 120, 72, TUNING.gateY - 140);
  // keep silhouette at bottom
  const keep = scene.add.graphics().setDepth(3);
  keep.fillStyle(0x2c3038, 1);
  keep.fillRect(0, TUNING.gateY - 88, WIDTH, 50);
  keep.fillStyle(0x383d48, 1);
  for (let x = 10; x < WIDTH; x += 34) keep.fillRect(x, TUNING.gateY - 98, 20, 14);
  keep.fillStyle(0x6a5030, 1);
  keep.fillRect(WIDTH / 2 - 50, TUNING.gateY - 55, 100, 55);
  keep.fillTriangle(WIDTH / 2 - 50, TUNING.gateY - 55, WIDTH / 2, TUNING.gateY - 95, WIDTH / 2 + 50, TUNING.gateY - 55);
  scene.add.text(WIDTH / 2, TUNING.gateY - 108, 'YOUR KEEP', {
    fontFamily: FONT,
    fontSize: '11px',
    color: '#9ab0c0',
    fontStyle: 'bold',
  }).setOrigin(0.5).setDepth(4);
  return g;
}

export function drawPalisade(scene: Phaser.Scene, parent: Phaser.GameObjects.Container): void {
  const g = scene.add.graphics();
  g.lineStyle(4, 0x6a5030, 1);
  const pts = [
    [40, 460], [WIDTH - 40, 460], [WIDTH - 20, 140], [WIDTH / 2 + 30, 90], [WIDTH / 2 - 30, 90], [20, 140], [40, 460],
  ];
  g.strokePoints(pts.map(([x, y]) => ({ x, y })), true);
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    g.fillStyle(0x5a4838, 1);
    g.fillTriangle(x, y, x + 6, y - 18, x + 12, y);
  }
  parent.add(g);
}

export function drawEmptyPlot(scene: Phaser.Scene, p: CampPlot): Phaser.GameObjects.Container {
  const c = scene.add.container(p.x, p.y).setDepth(6);
  const pad = scene.add.rectangle(0, 0, 76, 56, 0x000000, 0).setStrokeStyle(2, 0x6a7a62, 0.7);
  const inner = scene.add.rectangle(0, 4, 64, 44, 0x354030, 0.55);
  c.add([inner, pad]);
  return c;
}

function drawShelter(g: Phaser.GameObjects.Graphics, level: number): void {
  g.fillStyle(0x6a5030, 1);
  g.fillRect(-22, 0, 44, 28);
  g.fillTriangle(-22, 0, 0, level > 1 ? -34 : -26, 22, 0);
  g.fillStyle(0x8a9a7a, 1);
  g.fillRect(-8, 12, 16, 16);
  if (level > 1) {
    g.fillStyle(0x6a5030, 1);
    g.fillRect(18, 6, 20, 22);
    g.fillTriangle(18, 6, 28, -12, 38, 6);
  }
}

function drawLumber(g: Phaser.GameObjects.Graphics, level: number): void {
  g.fillStyle(0x5a4030, 1);
  g.fillRect(-28, 8, 56, 6);
  for (let i = -2; i <= 2; i++) {
    g.fillStyle(0x6a5030, 1);
    g.fillRect(i * 10 - 4, -8, 8, 18);
  }
  g.fillStyle(0xc8a060, 1);
  g.fillRect(20, -4, 22, 10);
  if (level > 1) g.fillRect(-34, -4, 22, 10);
}

function drawTower(g: Phaser.GameObjects.Graphics, level: number): void {
  g.fillStyle(0x4a5058, 1);
  g.fillRect(-10, -8, 20, 36);
  g.fillStyle(0x383d48, 1);
  g.fillRect(-16, 20, 32, 8);
  g.fillStyle(level > 1 ? 0xff9a6b : 0xc9d6e3, 1);
  g.fillRect(-6, -22, 12, 14);
}

export function drawCampBuilding(scene: Phaser.Scene, kind: CampBuilding, level: number, x: number, y: number): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y).setDepth(7);
  const g = scene.add.graphics();
  if (kind === 'shelter') drawShelter(g, level);
  else if (kind === 'lumber') drawLumber(g, level);
  else drawTower(g, level);
  c.add(g);
  return c;
}

/** Night field: draw camp structures beyond the gate. */
export function paintCampNight(scene: Phaser.Scene, camp: CampData | null): void {
  if (!camp) return;
  for (const p of camp.plots) {
    if (!p.building) continue;
    drawCampBuilding(scene, p.building, p.level, p.x, p.y);
  }
  if (camp.palisade) {
    const layer = scene.add.container(0, 0).setDepth(2.6);
    drawPalisade(scene, layer);
  } else {
    scene.add.text(WIDTH / 2, TUNING.treelineY + 28, 'CLEARING', {
      fontFamily: FONT,
      fontSize: '10px',
      color: '#7a8a70',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(2.5).setAlpha(0.7);
  }
}