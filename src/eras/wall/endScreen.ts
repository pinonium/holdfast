import Phaser from 'phaser';
import { WIDTH, HEIGHT } from '../../core/screen';
import { TUNING } from '../../tuning';

/** Win/loss overlay. Tap anywhere (after a short delay) to retry. */
export function showEndScreen(scene: Phaser.Scene, won: boolean, lines: string[], onRetry: () => void): void {
  const style = { fontFamily: 'system-ui, sans-serif', color: '#ffffff', align: 'center' };
  scene.add.rectangle(0, 0, WIDTH, HEIGHT, won ? 0x10301a : 0x3a1010, 0.82).setOrigin(0).setDepth(100);
  const title = scene.add
    .text(WIDTH / 2, HEIGHT * 0.36, won ? 'HELD' : 'BROKEN', { ...style, fontSize: '72px', fontStyle: 'bold' })
    .setOrigin(0.5)
    .setDepth(101)
    .setScale(0.4);
  scene.tweens.add({ targets: title, scale: 1, duration: 260, ease: 'Back.easeOut' });
  scene.add
    .text(WIDTH / 2, HEIGHT * 0.5, lines.join('\n'), { ...style, fontSize: '24px', lineSpacing: 8 })
    .setOrigin(0.5)
    .setDepth(101);
  const prompt = scene.add
    .text(WIDTH / 2, HEIGHT * 0.68, 'tap to go again', { ...style, fontSize: '26px', color: '#cccccc' })
    .setOrigin(0.5)
    .setDepth(101)
    .setAlpha(0);
  scene.time.delayedCall(TUNING.retryDelayMs, () => {
    scene.tweens.add({ targets: prompt, alpha: 1, duration: 200, yoyo: true, hold: 600, repeat: -1 });
    scene.input.once('pointerdown', onRetry);
  });
}
