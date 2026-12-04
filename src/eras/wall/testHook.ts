import type { DefenseKind } from '../../tuning';
import type { WallScene } from './WallScene';

export function exposeForTests(s: WallScene): void {
  (window as unknown as { holdfast: unknown }).holdfast = {
    state: () => ({
      phase: s.phase,
      night: s.run.night,
      hp: s.run.hp,
      gold: s.run.gold,
      charge: s.bow.charge,
      drawing: s.bow.isDrawing,
      canFire: s.bow.canFire,
      autoBow: s.run.hero.autoBow,
      wave: s.spawner.currentWave,
      tailBoost: s.spawner.tailBoost,
      kills: { ...s.run.kills },
      nightKills: { ...s.run.nightKills },
      perks: { ...s.run.perks },
      slots: s.run.slots.map((b) => (b ? `${b.kind}${b.level + 1}` : null)),
      timber: s.run.timber,
      eraCleared: s.run.eraCleared,
      outpostSecured: s.run.outpostSecured,
      camp: s.run.camp,
      campPushReady: s.run.canPushCamp(),
      power: s.power,
      champion: s.champion?.state() ?? (s.run.champ ? { name: s.run.champ.name, level: s.run.champ.level, pending: s.run.champ.pending, wounded: s.run.champ.wounded, kills: s.run.champ.kills, falls: s.run.champ.falls } : null),
      canHire: s.run.canHireChamp,
      levelUp: s.levelUp ? s.levelUp.offers : null,
      fps: Math.round(s.game.loop.actualFps),
      projectiles: s.projectileCounts(),
      campTowerAiming: s.campTowerAiming(),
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
    day: {
      offers: () => s.day?.offers ?? [],
      cardCost: () => s.day?.cardCost() ?? 0,
      pick: (i: number) => s.day?.pick(i) ?? false,
      build: (slot: number, kind?: DefenseKind) => s.day?.build(slot, kind) ?? false,
      pushCamp: () => s.day?.pushCamp() ?? false,
      select: (slot: number) => s.day?.select(slot),
      done: () => s.day?.done(),
      doneY: () => s.day?.doneY ?? 0,
      names: () => s.day?.names ?? [],
      hire: (i: number) => s.day?.hire(i) ?? false,
      tend: () => s.day?.tend() ?? false,
    },
    campDay: {
      build: (kind: 'shelter' | 'lumber' | 'tower') => s.campDay?.tryBuild(kind) ?? false,
      selectPlot: (id: number) => s.campDay?.selectPlot(id) ?? false,
      repairGate: () => s.campDay?.repairGate() ?? false,
      palisade: () => s.campDay?.tryPalisade() ?? false,
      done: () => s.campDay?.done(),
      doneY: () => s.campDay?.doneY ?? 0,
    },
    levelPick: (i: number) => s.levelUp?.pick(i) ?? false,
    rally: () => s.champion?.rally() ?? false,
    debug: {
      clearChampion: () => {
        s.run.champ = null;
        if (s.champion) {
          s.champion.setVisible(false);
          s.champion = null;
        }
      },
      hurtChampion: (n: number) => s.champion?.hurt(n) ?? false,
      skipNight: () => {
        s.spawner.skipRest();
        s.enemies.clear();
      },
      skipSpawns: () => s.spawner.skipRest(),
      advanceTail: (sec: number) => s.spawner.advanceTail(sec),
    },
  };
}