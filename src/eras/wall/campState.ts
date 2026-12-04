import { TUNING } from '../../tuning';

export type CampBuilding = 'shelter' | 'lumber' | 'tower';

export interface CampPlot {
  id: number;
  x: number;
  y: number;
  building: CampBuilding | null;
  level: number;
}

export interface CampData {
  dawns: number;
  palisade: boolean;
  plots: CampPlot[];
}

const C = TUNING.camp;

function defaultPlots(): CampPlot[] {
  return C.plots.base.map((p, id) => ({ id, x: p.x, y: p.y, building: null, level: 0 }));
}

export function newCamp(): CampData {
  return { dawns: 0, palisade: false, plots: defaultPlots() };
}

/** Playtest / ?campgrown=1 — a hamlet with upgrades, side plots filled, palisade up. */
export function seedMatureHamlet(camp: CampData): void {
  camp.dawns = 4;
  camp.palisade = true;
  camp.plots = [
    { id: 0, x: 115, y: 210, building: 'shelter', level: 2 },
    { id: 1, x: 225, y: 185, building: 'tower', level: 2 },
    { id: 2, x: 335, y: 210, building: 'lumber', level: 2 },
    { id: 3, x: 80, y: 310, building: 'shelter', level: 1 },
    { id: 4, x: 370, y: 310, building: 'lumber', level: 1 },
    { id: 5, x: 155, y: 400, building: 'tower', level: 1 },
    { id: 6, x: 295, y: 400, building: 'shelter', level: 1 },
  ];
}

export function ensureCamp(run: { camp: CampData | null; eraCleared: boolean }): CampData {
  if (!run.camp && run.eraCleared) run.camp = newCamp();
  return run.camp!;
}

function builtCount(plots: CampPlot[]): number {
  return plots.filter((p) => p.building).length;
}

/** Unlock extra plots and palisade offer as the hamlet grows. */
export function refreshCampUnlocks(camp: CampData): void {
  const n = builtCount(camp.plots);
  const have = (x: number, y: number) => camp.plots.some((p) => p.x === x && p.y === y);
  if (n >= C.phase1Builds) {
    for (const p of C.plots.phase1) {
      if (!have(p.x, p.y)) camp.plots.push({ id: camp.plots.length, x: p.x, y: p.y, building: null, level: 0 });
    }
  }
  if (n >= C.phase2Builds) {
    for (const p of C.plots.phase2) {
      if (!have(p.x, p.y)) camp.plots.push({ id: camp.plots.length, x: p.x, y: p.y, building: null, level: 0 });
    }
  }
}

export function plotCost(kind: CampBuilding, level: number): { gold: number; timber: number } {
  const cfg = C[kind];
  const i = Math.min(level, cfg.gold.length - 1);
  return { gold: cfg.gold[i] ?? 0, timber: cfg.timber[i] ?? 0 };
}

export function canAfford(gold: number, timber: number, cost: { gold: number; timber: number }): boolean {
  return gold >= cost.gold && timber >= cost.timber;
}

export function buildOnPlot(camp: CampData, plotId: number, kind: CampBuilding, gold: number, timber: number): boolean {
  const plot = camp.plots.find((p) => p.id === plotId);
  if (!plot) return false;
  const level = plot.building === kind ? plot.level : 0;
  if (plot.building && plot.building !== kind) return false;
  const maxLv = kind === 'tower' ? 2 : 2;
  if (level >= maxLv) return false;
  const cost = plotCost(kind, level);
  if (!canAfford(gold, timber, cost)) return false;
  plot.building = kind;
  plot.level = level + 1;
  refreshCampUnlocks(camp);
  return true;
}

export function raisePalisade(camp: CampData, gold: number, timber: number): boolean {
  if (camp.palisade) return false;
  const n = builtCount(camp.plots);
  if (n < C.palisadeMinBuilds) return false;
  if (gold < C.palisadeGold || timber < C.palisadeTimber) return false;
  camp.palisade = true;
  return true;
}

/** Called at the start of each camp dawn — harvest, then hamlet upkeep. */
export function campDawnIncome(camp: CampData): { netGold: number; timber: number; harvestGold: number; upkeep: number } {
  let harvestGold = 0;
  let timber = 0;
  for (const p of camp.plots) {
    if (!p.building || p.level < 1) continue;
    const lv = p.level - 1;
    if (p.building === 'shelter') harvestGold += C.shelter.goldPerDawn[lv] ?? 0;
    if (p.building === 'lumber') timber += C.lumber.timberPerDawn[lv] ?? 0;
  }
  const upkeep = builtCount(camp.plots) * C.upkeepGold + (camp.palisade ? C.palisadeUpkeep : 0);
  const netGold = harvestGold - upkeep;
  camp.dawns++;
  return { netGold, timber, harvestGold, upkeep };
}

export function activeTowers(camp: CampData): { x: number; y: number; level: number }[] {
  return camp.plots
    .filter((p) => p.building === 'tower' && p.level > 0)
    .map((p) => ({ x: p.x, y: p.y, level: p.level }));
}

export const BUILD_LABELS: Record<CampBuilding, { name: string; tag: string; detail: string }> = {
  shelter: { name: 'Shelter', tag: 'Housing', detail: 'Settlers arrive · gold each dawn' },
  lumber: { name: 'Lumber camp', tag: 'Timber', detail: 'Chops the clearing · timber each dawn' },
  tower: { name: 'Watchtower', tag: 'Defense', detail: 'Bolts at raiders during the night' },
};