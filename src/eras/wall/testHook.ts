import type { DefenseKind } from '../../tuning';
import type { WallScene } from './WallScene';

/**
 * Read-only snapshot + Day-screen actions on window.holdfast, for the headless bot playtest.
 * The Day actions do exactly what tapping the Day screen buttons does.
 */
export function exposeForTests(s: WallScene): void {
  (window as unknown as { holdfast: unknown }).holdfast = {
    state: () => ({
      phase: s.phase,
      night: s.run.night,
      hp: s.run.hp,
      score: s.run.score,
      gold: s.run.gold,
      mult: s.run.mult,
      ammo: s.quiver.ammo,
      reloading: s.quiver.reloading,
      reloadPos: s.quiver.position,
      sweet: [s.run.hero.sweetStart, s.run.hero.sweetEnd],
      hot: s.quiver.hot,
      charge: s.bow.charge,
      wave: s.spawner.currentWave,
      kills: { ...s.run.kills },
      nightKills: { ...s.run.nightKills },
      perks: { ...s.run.perks },
      slots: s.run.slots.map((b) => (b ? `${b.kind}${b.level + 1}` : null)),
      fps: Math.round(s.game.loop.actualFps),
      enemies: s.enemies.list.map((e) => ({ x: e.root.x, y: e.root.y, r: e.radius, kind: e.kind, shield: !!e.bar, phase: e.phase, speed: e.speed })),
    }),
    day: {
      offers: () => s.day?.offers ?? [],
      cardCost: () => s.day?.cardCost() ?? 0,
      pick: (i: number) => s.day?.pick(i) ?? false,
      build: (slot: number, kind?: DefenseKind) => s.day?.build(slot, kind) ?? false,
      select: (slot: number) => s.day?.select(slot),
      done: () => s.day?.done(),
    },
  };
}
