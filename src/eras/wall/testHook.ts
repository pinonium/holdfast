import type { WallScene } from './WallScene';

/** Read-only snapshot on window.holdfast for the headless bot playtest. Harmless in normal play. */
export function exposeForTests(s: WallScene): void {
  (window as unknown as { holdfast: unknown }).holdfast = {
    state: () => ({
      phase: s.phase,
      night: s.run.night,
      hp: s.run.hp,
      score: s.run.score,
      mult: s.run.mult,
      streak: s.run.streak,
      ammo: s.quiver.ammo,
      reloading: s.quiver.reloading,
      reloadPos: s.quiver.position,
      hot: s.quiver.hot,
      charge: s.bow.charge,
      wave: s.spawner.currentWave,
      fps: Math.round(s.game.loop.actualFps),
      enemies: s.enemies.list.map((e) => ({
        x: e.root.x,
        y: e.root.y,
        r: e.radius,
        kind: e.kind,
        shield: !!e.bar,
        phase: e.phase,
        speed: e.speed,
      })),
    }),
  };
}
