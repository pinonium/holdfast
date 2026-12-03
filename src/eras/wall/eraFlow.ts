import Phaser from 'phaser';
import { showStoryScene, drawCaptainIllustration, drawCampIllustration, drawChampionPushIllustration, drawOutpostSecuredIllustration } from './storyScene';
import { storyBeat } from './narrative';
import { TUNING } from '../../tuning';

/** Night 10 intro: the Captain is a story moment, not just another wave label. */
export function captainNightIntro(scene: Phaser.Scene, onDone: () => void): void {
  showStoryScene(
    scene,
    {
      title: 'Night 10 — The Captain',
      lines: [
        'Banners in the smoke. Siege brutes flank a war-band captain.',
        'He does not test the gate — he means to break it.',
      ],
      draw: drawCaptainIllustration,
      tint: 0x1a0810,
    },
    onDone,
  );
}

/** After holding Night 10: Era I graduation + first glimpse of the raid camp. */
export function eraGraduation(scene: Phaser.Scene, champName: string | undefined, onDone: () => void): void {
  showStoryScene(
    scene,
    {
      title: 'The Captain Falls',
      lines: [
        'Dawn breaks. The host breaks with it.',
        champName ? `${champName} stands at the treeline — the forest edge is open.` : 'The treeline is open at last.',
        'Beyond the trees: raider fires. The source of the siege.',
      ],
      draw: drawCaptainIllustration,
      tint: 0x141820,
    },
    () =>
      showStoryScene(
        scene,
        {
          title: 'Era II — The Clearing',
          lines: [
            'You held the wall. Now push back the dark.',
            'Assault the enemy camp — seize the first outpost.',
          ],
          draw: drawCampIllustration,
          tint: 0x101814,
        },
        onDone,
      ),
  );
}

/** Day action: Champion-led assault on the visible camp. */
export function campAssaultScene(scene: Phaser.Scene, champName: string, onDone: () => void): void {
  showStoryScene(
    scene,
    {
      title: 'Assault the Camp',
      lines: [
        `${champName} leads the sally beyond the wall.`,
        'Watchfires die. Timber and ground — yours by right of victory.',
        storyBeat(11, 1, champName),
      ],
      draw: drawOutpostSecuredIllustration,
      tint: 0x0c1218,
    },
    onDone,
  );
}

export function champArrivalScene(scene: Phaser.Scene, name: string, onDone: () => void): void {
  showStoryScene(
    scene,
    {
      title: 'A Champion Rides Out',
      lines: [`${name} swears at the gate.`, 'Beyond the wall is your line — push it forward each dawn.'],
      draw: drawChampionPushIllustration,
      tint: 0x12141a,
    },
    onDone,
  );
}

export const ERA_CLEAR_NIGHT = TUNING.eraClearNight;