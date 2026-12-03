import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, HEIGHT, FONT } from '../../core/screen';

export type SceneIllustration = (scene: Phaser.Scene, layer: Phaser.GameObjects.Container) => void;

/**
 * Short full-screen story beat with a simple illustration panel — tap to skip/advance.
 * Mobile-safe word wrap; no mid-fight pause elsewhere.
 */
export function showStoryScene(
  scene: Phaser.Scene,
  opts: { title: string; lines: string[]; prompt?: string; tint?: number; draw?: SceneIllustration },
  onTap: () => void,
): Phaser.GameObjects.Container {
  const style = { fontFamily: FONT, color: '#ffffff', align: 'center' as const };
  const c = scene.add.container(0, 0).setDepth(200);
  const bg = scene.add.rectangle(0, 0, WIDTH, HEIGHT, opts.tint ?? 0x0a0c12, 1).setOrigin(0).setInteractive();
  const art = scene.add.container(WIDTH / 2, 200).setDepth(111);
  if (opts.draw) opts.draw(scene, art);
  const title = scene.add
    .text(WIDTH / 2, 54, opts.title, { ...style, fontSize: '28px', fontStyle: 'bold', wordWrap: { width: WIDTH - 32 } })
    .setOrigin(0.5, 0);
  const body = scene.add
    .text(WIDTH / 2, 340, opts.lines.join('\n'), {
      ...style,
      fontSize: '17px',
      color: '#d8dde8',
      lineSpacing: 6,
      wordWrap: { width: WIDTH - 40 },
    })
    .setOrigin(0.5, 0);
  const prompt = scene.add
    .text(WIDTH / 2, HEIGHT - 56, opts.prompt ?? 'tap to continue', { ...style, fontSize: '20px', color: '#ffe066', fontStyle: 'bold' })
    .setOrigin(0.5)
    .setAlpha(0);
  c.add([bg, art, title, body, prompt]);
  scene.tweens.add({ targets: art, y: 210, duration: 420, ease: 'Sine.easeOut' });
  scene.time.delayedCall(TUNING.tapDelayMs, () => {
    prompt.setAlpha(1);
    scene.tweens.add({ targets: prompt, alpha: 0.4, duration: 500, yoyo: true, repeat: -1 });
    bg.once('pointerup', () => {
      c.destroy();
      onTap();
    });
  });
  return c;
}

export function drawCaptainIllustration(scene: Phaser.Scene, layer: Phaser.GameObjects.Container): void {
  const g = scene.add.graphics();
  g.fillStyle(0x1a1410, 1);
  g.fillTriangle(-80, 40, 0, -70, 80, 40);
  g.fillStyle(0x8e3b56, 1);
  g.fillRect(-18, -10, 36, 50);
  g.fillStyle(0x5b1a2a, 1);
  g.fillRect(-28, -8, 12, 44);
  g.fillStyle(0xc9a86a, 1);
  g.fillRect(22, -55, 8, 85);
  g.fillRect(18, -58, 28, 14);
  const label = scene.add.text(0, 58, 'THE CAPTAIN', { fontFamily: FONT, fontSize: '13px', color: '#ffe066', fontStyle: 'bold' }).setOrigin(0.5);
  layer.add([g, label]);
}

export function drawCampIllustration(scene: Phaser.Scene, layer: Phaser.GameObjects.Container): void {
  const g = scene.add.graphics();
  g.fillStyle(0x0d1410, 1);
  g.fillTriangle(-100, 50, -40, -30, 20, 50);
  g.fillTriangle(-20, 50, 50, -40, 120, 50);
  g.fillStyle(0x3a2820, 1);
  g.fillRect(-50, 10, 90, 40);
  g.fillStyle(0xc0564b, 0.85);
  g.fillRect(30, 20, 12, 28);
  g.fillStyle(0xff7040, 0.5);
  g.fillCircle(36, 18, 10);
  const label = scene.add.text(0, 72, 'ENEMY CAMP', { fontFamily: FONT, fontSize: '12px', color: '#c9a86a' }).setOrigin(0.5);
  layer.add([g, label]);
}

export function drawOutpostSecuredIllustration(scene: Phaser.Scene, layer: Phaser.GameObjects.Container): void {
  const g = scene.add.graphics();
  g.fillStyle(0x4a5a40, 1);
  g.fillRect(-70, 10, 140, 50);
  g.fillStyle(0x6a5030, 1);
  g.fillRect(-40, 22, 32, 28);
  g.fillTriangle(-40, 22, -24, -6, -8, 22);
  g.fillRect(10, 26, 30, 24);
  g.fillTriangle(10, 26, 25, 2, 40, 26);
  g.fillStyle(0xffc040, 0.7);
  g.fillCircle(48, 18, 10);
  const label = scene.add.text(0, 72, 'OUTPOST + SHELTER', { fontFamily: FONT, fontSize: '12px', color: '#9fd0a0', fontStyle: 'bold' }).setOrigin(0.5);
  layer.add([g, label]);
}

export function drawChampionPushIllustration(scene: Phaser.Scene, layer: Phaser.GameObjects.Container): void {
  const g = scene.add.graphics();
  g.fillStyle(0x4a6080, 1);
  g.fillRect(-14, -8, 28, 36);
  g.fillStyle(0xd4a84a, 1);
  g.fillTriangle(-6, -24, 0, -34, 6, -24);
  g.lineStyle(3, 0xe8e8e8, 1);
  g.lineBetween(14, 0, 40, -20);
  g.fillStyle(0x0d1410, 1);
  g.fillTriangle(50, 30, 110, -20, 170, 30);
  const label = scene.add.text(0, 50, 'OUTWARD', { fontFamily: FONT, fontSize: '12px', color: '#9fd0ff' }).setOrigin(0.5);
  layer.add([g, label]);
}