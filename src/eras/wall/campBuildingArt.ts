import Phaser from 'phaser';
import type { CampBuilding } from './campState';

/** Draw a camp structure; scale ~1.1 on map, ~2+ on the night field. */
export function paintBuilding(g: Phaser.GameObjects.Graphics, kind: CampBuilding, level: number): void {
  if (kind === 'shelter') paintShelter(g, level);
  else if (kind === 'lumber') paintLumber(g, level);
  else paintTower(g, level);
}

function paintShelter(g: Phaser.GameObjects.Graphics, level: number): void {
  g.fillStyle(0x4a3828, 1);
  g.fillRect(-38, 8, 76, 34);
  g.fillStyle(0x6a5030, 1);
  g.fillTriangle(-40, 8, 0, -36 - (level > 1 ? 10 : 0), 40, 8);
  g.fillStyle(0x3a3028, 1);
  g.fillRect(-14, 18, 28, 24);
  g.fillStyle(0xffc866, 0.55);
  g.fillRect(-10, 22, 10, 10);
  g.fillRect(4, 22, 10, 10);
  g.fillStyle(0x8a9a7a, 0.5);
  g.fillEllipse(28, 36, 10, 6);
  g.fillEllipse(-30, 38, 8, 5);
  if (level > 1) {
    g.fillStyle(0x6a5030, 1);
    g.fillRect(32, 10, 34, 30);
    g.fillTriangle(32, 10, 49, -18, 66, 10);
    g.fillStyle(0xffc866, 0.45);
    g.fillRect(42, 18, 8, 8);
  }
  g.fillStyle(0x9aa0aa, 0.35);
  g.fillRect(-2, -44, 4, 14);
}

function paintLumber(g: Phaser.GameObjects.Graphics, level: number): void {
  g.fillStyle(0x3a3028, 1);
  g.fillEllipse(0, 38, 72, 18);
  g.fillStyle(0x5a4838, 1);
  g.fillRect(-48, 14, 96, 8);
  for (let i = -3; i <= 3; i++) {
    g.fillStyle(0x6a5030, 1);
    g.fillRect(i * 14 - 5, -6, 10, 28);
    g.fillStyle(0xc8a060, 0.9);
    g.fillCircle(i * 14, -10, 5);
  }
  g.fillStyle(0x5a4030, 1);
  g.fillRect(22, -22, 26, 12);
  g.fillStyle(0x888, 1);
  g.fillRect(34, -30, 4, 16);
  g.lineStyle(3, 0x9aa0aa, 0.7);
  g.lineBetween(36, -28, 48, -18);
  if (level > 1) {
    g.fillStyle(0xc8a060, 1);
    g.fillRect(-52, 2, 30, 12);
    g.fillRect(-46, -8, 18, 10);
  }
}

function paintTower(g: Phaser.GameObjects.Graphics, level: number): void {
  g.fillStyle(0x383d48, 1);
  g.fillRect(-18, 10, 36, 44);
  g.fillStyle(0x4a5058, 1);
  g.fillRect(-14, -8, 28, 22);
  g.fillStyle(0x2a2e36, 1);
  g.fillRect(-22, 48, 44, 10);
  g.fillStyle(0x6a5030, 1);
  for (let i = -1; i <= 1; i++) g.fillRect(i * 10 - 3, 48, 6, 14);
  g.fillStyle(level > 1 ? 0xffb060 : 0xffe066, 1);
  g.fillRect(-10, -24, 20, 18);
  g.lineStyle(3, 0x9aa0aa, 0.8);
  g.lineBetween(-8, -20, -20, -36);
  g.lineBetween(8, -20, 20, -36);
  g.fillStyle(0x2a2e36, 1);
  g.fillRect(-4, -50, 8, 12);
  g.fillTriangle(-10, -50, 0, -64, 10, -50);
}

export function buildingContainer(
  scene: Phaser.Scene,
  kind: CampBuilding,
  level: number,
  scale: number,
): Phaser.GameObjects.Container {
  const c = scene.add.container(0, 0);
  const g = scene.add.graphics();
  paintBuilding(g, kind, level);
  c.add(g);
  c.setScale(scale);
  return c;
}