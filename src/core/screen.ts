// Fixed logical resolution (portrait). Phaser scales it to fit any screen.
export const WIDTH = 450;
export const HEIGHT = 800;

export const COLORS = {
  bg: 0x16181d,
  ground: 0x22252c,
  gate: 0x8a8f99,
  player: 0xd8dbe2,
  arrow: 0xf2f2f2,
  hot: 0xffa53a,
  full: 0xffe066,
  grunt: 0xc0564b,
  runner: 0xe0a03a,
  shield: 0x5b7fa8,
  shieldBar: 0xcfd6e0,
  brute: 0x8e3b56,
  captain: 0x6b2d4a,
  hpGood: 0x6fbf73,
  hpBad: 0xd9534f,
  white: 0xffffff,
};

export const FONT = 'system-ui, sans-serif';

/** Read a numeric URL param, e.g. ?night=3. Returns undefined if missing/invalid. */
export function urlNumber(name: string): number | undefined {
  const raw = new URLSearchParams(window.location.search).get(name);
  if (raw === null) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

/** Truthy when `?flag=1` is present. */
export function urlFlag(name: string): boolean {
  return new URLSearchParams(window.location.search).get(name) === '1';
}
