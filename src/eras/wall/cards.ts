import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH, HEIGHT, FONT } from '../../core/screen';

/**
 * Full-screen card that waits for a tap. Nothing in the night runs while it's up.
 * Used for: start, between nights, paused, and run over.
 */
export function showCard(
  scene: Phaser.Scene,
  opts: { title: string; lines: string[]; prompt: string; tint: number },
  onTap: () => void,
): Phaser.GameObjects.Container {
  const style = { fontFamily: FONT, color: '#ffffff', align: 'center' };
  const c = scene.add.container(0, 0).setDepth(100);
  const bg = scene.add.rectangle(0, 0, WIDTH, HEIGHT, opts.tint, 0.88).setOrigin(0).setInteractive();
  const title = scene.add
    .text(WIDTH / 2, HEIGHT * 0.3, opts.title, { ...style, fontSize: '60px', fontStyle: 'bold' })
    .setOrigin(0.5)
    .setScale(0.4);
  const body = scene.add
    .text(WIDTH / 2, HEIGHT * 0.47, opts.lines.join('\n'), { ...style, fontSize: '21px', lineSpacing: 8, wordWrap: { width: WIDTH - 36 } })
    .setOrigin(0.5);
  const prompt = scene.add
    .text(WIDTH / 2, HEIGHT * 0.7, opts.prompt, { ...style, fontSize: '26px', color: '#dddddd', fontStyle: 'bold' })
    .setOrigin(0.5)
    .setAlpha(0);
  c.add([bg, title, body, prompt]);
  scene.tweens.add({ targets: title, scale: 1, duration: 260, ease: 'Back.easeOut' });
  scene.time.delayedCall(TUNING.tapDelayMs, () => {
    prompt.setAlpha(1);
    scene.tweens.add({ targets: prompt, alpha: 0.35, duration: 500, yoyo: true, repeat: -1 });
    bg.once('pointerup', () => {
      c.destroy();
      onTap();
    });
  });
  return c;
}
