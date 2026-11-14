import Phaser from 'phaser';
import { WIDTH, HEIGHT } from './core/screen';
import { WallScene } from './eras/wall/WallScene';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#16181d',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: WIDTH,
    height: HEIGHT,
  },
  input: { activePointers: 3 },
  scene: [WallScene],
});
