import type { EnemyKind } from '../../tuning';

export const ENEMY_NAMES: Record<EnemyKind, string> = {
  grunt: 'Raider',
  runner: 'Wolf-runner',
  shield: 'Shield-bearer',
  brute: 'Siege brute',
  captain: 'The Captain',
};

export function enemyLabel(kind: EnemyKind, n: number): string {
  const name = ENEMY_NAMES[kind];
  return n === 1 ? name : `${name}s`;
}

export function storyBeat(night: number, held: number, champ?: string): string {
  const beats: Record<number, string> = {
    1: 'Torches along the palisade. Raiders test the gate before the real host arrives.',
    2: 'Wolf-runners howl from the treeline — they rush what your arrows miss.',
    3: 'Shield-bearers lead the charge. Masons raise stone on the wall tonight.',
    4: 'Siege brutes lumber from the dark. The keep will need more than one bow.',
    5: champ
      ? `${champ} rides out past the gate. Tonight the raiders learn a name.`
      : 'The wall holds, but no blade stands beyond it. A Champion would answer the call.',
    6: 'The forest spits gold and teeth. Every bolt bought was earned in blood.',
    7: 'Word spreads: something stirs beyond the trees. Hold till dawn.',
    8: 'The keep hums with watchfires. Raiders smell weakness — show them none.',
    9: 'A second host marches from the north road. The wall must stand alone.',
    10: 'The war-band’s Captain comes with brutes and banners. Break him or break.',
    11: 'The raid camp smolders. Era II — push outward, claim ground, build shelter.',
    12: 'Timber on your backs. Each clearing is a foothold the kingdom can keep.',
  };
  if (beats[night]) return beats[night];
  if (night > 12) return `Night ${night}. Hold the line — build, repair, push.`;
  return held
    ? 'Dawn comes grey and cold. The treeline is quiet — for now.'
    : 'Hold the gate. The kingdom is behind you.';
}

export function firstPlayIntro(): string[] {
  return [
    'Tap — quick arrows for swarms up close.',
    'Hold — draw the bow; release to pierce shields and brutes.',
    'Gold from kills. By day: cards, wall defenders — and later, a Champion.',
    storyBeat(1, 0),
  ];
}

export function campPushReadyText(champ?: string): string {
  return `${champ ?? 'Your Champion'} assaults the raid camp beyond the trees — seize the first outpost.`;
}

export function outpostHeldText(timber: number): string {
  return `Outpost secured. Timber ${timber}. Shelter rises — the base builder’s work begins.`;
}

export function dawnLine(nightJustHeld: number, champ?: string): string {
  return storyBeat(nightJustHeld + 1, 1, champ);
}

export function champDeedLine(name: string, kills: number, fell: boolean, rested: boolean, firstFall: boolean): string {
  if (rested) return `${name} rested in the keep and rides again tonight.`;
  if (fell && firstFall) return `${name} fell holding the line for you. Tend the wounds, or ${name} sits out a night.`;
  if (fell) return `${name} cut down ${kills} before falling. Tend the wounds, or ${name} sits out a night.`;
  if (kills >= 15) return `${name} held the field: ${kills} foes fell to that blade.`;
  return `${name} fought beyond the wall: ${kills} slain.`;
}

export function champHorizon(night: number): string {
  return `A Champion answers the call after Night ${night - 1}.`;
}