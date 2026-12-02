import { TUNING } from '../../tuning';
import type { EnemyKind } from '../../tuning';

/** Display names (medieval siege, not space rocks). */
export const ENEMY_NAMES: Record<EnemyKind, string> = {
  grunt: 'Raider',
  runner: 'Wolf-runner',
  shield: 'Shield-bearer',
  brute: 'Siege brute',
};

export function enemyLabel(kind: EnemyKind, n: number): string {
  const name = ENEMY_NAMES[kind];
  return n === 1 ? name : `${name}s`;
}

/** One line on the night-start card and after each night on the Day screen. */
export function storyBeat(night: number, held: number): string {
  const beats: Record<number, string> = {
    1: 'Torches along the palisade. Raiders test the gate before the real host arrives.',
    2: 'Wolf-runners howl from the treeline — they rush what your arrows miss.',
    3: 'Shield-bearers lead the charge. Masons raise stone on the wall tonight.',
    4: 'Siege brutes lumber from the dark. The keep will need more than one bow.',
    5: 'Your Champion takes the wall. Automata hold while you pick your shots.',
    6: 'The forest spits gold and teeth. Every bolt bought was earned in blood.',
    7: 'Word spreads: something stirs beyond the trees. Hold till dawn.',
    8: 'The keep hums with watchfires. Raiders smell weakness — show them none.',
    9: 'A second host marches from the north road. The wall must stand alone.',
    10: 'The war-band’s captain comes with brutes and banners. Break them or break.',
    11: 'Ash on the wind. Survivors claw at the gate in desperation.',
    12: 'Legends say the forest edge can be cleared. Tonight you merely endure.',
  };
  if (beats[night]) return beats[night];
  if (night > 12) return `Night ${night}. The siege does not sleep; neither may you.`;
  return held
    ? 'Dawn comes grey and cold. The treeline is quiet — for now.'
    : 'Hold the gate. The kingdom is behind you.';
}

export function firstPlayIntro(): string[] {
  return [
    'Tap — quick arrows for swarms up close.',
    'Hold — draw the bow; release to pierce shields and brutes.',
    'Gold from kills. Between nights, cards and wall defenses.',
    storyBeat(1, 0),
  ];
}

export function sortieTeaser(timber: number): string {
  if (timber > 0) return `Timber hoarded: ${timber}. The Clearing waits beyond the wall.`;
  return 'Champion’s sortie carved a path into the forest. Era II — The Clearing — begins.';
}

/** Night transition line appended after a held night. */
export function dawnLine(nightJustHeld: number): string {
  return storyBeat(nightJustHeld + 1, 1);
}

export function sortieReadyText(): string {
  return `Wall manned — ${TUNING.sortieGoldCost}g sends the Champion beyond the trees for timber and a glimpse of what's next.`;
}