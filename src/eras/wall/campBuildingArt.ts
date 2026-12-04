import Phaser from 'phaser';
import type { CampBuilding } from './campState';

/** All art fits in ~±34×±38 px before scale — stays inside one plot. */
export function paintBuilding(g: Phaser.GameObjects.Graphics, kind: CampBuilding, level: number): void {
  if (kind === 'shelter') paintShelter(g, level);
  else if (kind === 'lumber') paintLumber(g, level);
  else paintTower(g, level);
}

function paintShelter(g: Phaser.GameObjects.Graphics, level: number): void {
  g.fillStyle(0x4a3828, 1);
  g.fillRect(-26, 6, 52, 26);
  g.fillStyle(0x6a5030, 1);
  g.fillTriangle(-28, 6, 0, level > 1 ? -32 : -26, 28, 6);
  g.fillStyle(0x3a3028, 1);
  g.fillRect(-10, 14, 20, 18);
  g.fillStyle(0xffc866, 0.55);
  g.fillRect(-7, 17, 7, 7);
  g.fillRect(3, 17, 7, 7);
  if (level > 1) {
    g.fillStyle(0xffc866, 0.4);
    g.fillRect(-4, -18, 8, 8);
    g.fillStyle(0x9aa0aa, 0.5);
    g.fillRect(-3, -28, 6, 10);
    g.fillStyle(0x8a9a7a, 0.45);
    g.fillCircle(18, 24, 4);
    g.fillCircle(-18, 26, 3);
  }
}

function paintLumber(g: Phaser.GameObjects.Graphics, level: number): void {
  g.fillStyle(0x3a3028, 1);
  g.fillEllipse(0, 26, 46, 10);
  g.fillStyle(0x5a4838, 1);
  g.fillRect(-26, 8, 52, 5);
  for (let i = -2; i <= 2; i++) {
    g.fillStyle(0x6a5030, 1);
    g.fillRect(i * 9 - 3, -2, 7, 18);
    g.fillStyle(0xc8a060, 0.9);
    g.fillCircle(i * 9, -6, 3);
  }
  g.fillStyle(0x5a4030, 1);
  g.fillRect(10, -14, 12, 7);
  g.lineStyle(2, 0x9aa0aa, 0.65);
  g.lineBetween(16, -12, 22, -8);
  if (level > 1) {
    g.fillStyle(0xc8a060, 1);
    g.fillRect(-22, 4, 14, 7);
    g.fillRect(-18, -2, 10, 7);
  }
}

function paintTower(g: Phaser.GameObjects.Graphics, level: number): void {
  g.fillStyle(0x383d48, 1);
  g.fillRect(-12, 4, 24, 30);
  g.fillStyle(0x4a5058, 1);
  g.fillRect(-10, -6, 20, 14);
  g.fillStyle(0x2a2e36, 1);
  g.fillRect(-16, 30, 32, 6);
  g.fillStyle(level > 1 ? 0xffb060 : 0xffe066, 1);
  g.fillRect(-7, -18, 14, 12);
  if (level > 1) {
    g.fillStyle(0x2a2e36, 1);
    g.fillRect(-3, -34, 6, 10);
    g.fillTriangle(-7, -34, 0, -42, 7, -34);
    g.lineStyle(2, 0x9aa0aa, 0.75);
    g.lineBetween(-5, -16, -12, -26);
    g.lineBetween(5, -16, 12, -26);
  }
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