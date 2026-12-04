import Phaser from 'phaser';
import type { EnemyKind } from '../../tuning';
import { TUNING } from '../../tuning';
import { WIDTH, COLORS, FONT } from '../../core/screen';
import { makeLook } from './looks';
import { type Wave, waveDuration } from './waves';
import type { Spawner } from './spawner';

const X0 = 14;
const W = WIDTH - 28;
const Y = 26;

/** Timeline across the top: one segment per wave with icons of what's in it, and a moving marker. */
export class WaveTrack {
  private marker: Phaser.GameObjects.Rectangle;
  private segs: Phaser.GameObjects.Rectangle[] = [];
  private bar: Phaser.GameObjects.Rectangle;
  private decor: Phaser.GameObjects.GameObject[] = [];

  constructor(scene: Phaser.Scene, waves: Wave[], spawner: Spawner) {
    this.bar = scene.add.rectangle(0, 0, WIDTH, 54, 0x0d0e11, 0.85).setOrigin(0).setDepth(30);
    waves.forEach((w, i) => {
      const start = spawner.waveStarts[i] / spawner.totalTime;
      const end = (spawner.waveStarts[i] + Math.max(1.5, waveDuration(w))) / spawner.totalTime;
      const x = X0 + W * start;
      const segW = Math.max(30, W * (Math.min(1, end) - start));
      this.segs.push(scene.add.rectangle(x, Y, segW, 40, 0x2a2e36).setOrigin(0, 0.5).setDepth(30));
      let ix = x + 10;
      for (const [kind, n] of Object.entries(w.mix) as [EnemyKind, number][]) {
        if (!n) continue;
        const icon = makeLook(scene, kind, ix, Y - 5, 0.42).root.setDepth(31);
        this.decor.push(icon);
        this.decor.push(
          scene.add
            .text(ix, Y + 12, String(n), { fontFamily: FONT, fontSize: '10px', color: '#9aa0aa' })
            .setOrigin(0.5)
            .setDepth(31),
        );
        ix += Math.max(14, TUNING[kind].radius * 0.84 + 6);
      }
    });
    this.marker = scene.add.rectangle(X0, Y, 3, 46, COLORS.white).setDepth(32);
  }

  update(spawner: Spawner): void {
    this.marker.x = X0 + W * spawner.progress;
    const cur = spawner.currentWave;
    this.segs.forEach((s, i) => s.setFillStyle(i === cur ? 0x4a505c : i < cur ? 0x1c1f25 : 0x2a2e36));
  }

  setVisible(visible: boolean): void {
    this.bar.setVisible(visible);
    this.marker.setVisible(visible);
    this.segs.forEach((s) => s.setVisible(visible));
    this.decor.forEach((d) => (d as unknown as Phaser.GameObjects.Components.Visible).setVisible(visible));
  }
}