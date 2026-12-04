// Headless bot playtest. Usage: npm run preview -- --port 4173 (in another shell), then npm run playtest
// Bots: captain (builder + hires the Champion, tends, taps RALLY on heavies), builder (same wall, no Champion),
// mixed (tap close / charge heavy, cards only), hero (cards only). Scenario checks for M1: npm run playtest:m1
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:4173/';
const CHROME = process.env.CHROME ?? '/usr/bin/google-chrome';
const RUNS = (process.env.RUNS ?? 'captain,captain,captain,builder,builder,mixed').split(',');
mkdirSync('shots', { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 2 };
const MAX_NIGHT = Number(process.env.MAX_NIGHT ?? 14);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const noise = (n) => (Math.random() + Math.random() + Math.random() - 1.5) * 1.4 * n;

async function open(query = '') {
  const page = await (await browser.newContext(phone)).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(BASE + query);
  await page.waitForFunction(() => window.holdfast);
  const box = await page.locator('canvas').boundingBox();
  const toPage = (gx, gy) => [box.x + (gx / 450) * box.width, box.y + (gy / 800) * box.height];
  const bot = {
    page, errors,
    state: () => page.evaluate(() => window.holdfast.state()),
    move: (gx, gy) => page.mouse.move(...toPage(gx, gy)),
    down: async (gx, gy) => { await page.mouse.move(...toPage(gx, gy)); await page.mouse.down(); },
    up: () => page.mouse.up(),
    tap: async (gx, gy) => { await page.mouse.move(...toPage(gx, gy)); await page.mouse.down(); await page.mouse.up(); },
    touchTap: (gx, gy) => page.touchscreen.tap(...toPage(gx, gy)),
  };
  return bot;
}

const lead = (e, t) => ({ x: e.x, y: e.y + (e.phase === 'sprint' ? 240 : e.speed) * t });
const lowest = (es) => es.filter((e) => e.y > 80).sort((a, b) => b.y - a.y)[0];

const SKILL = {
  mixed: { react: 150, aim: 10, leadT: 0.42, fullDrawMs: 920 },
  champion: { react: 200, aim: 12, leadT: 0.4, fullDrawMs: 900 },
  hero: { react: 160, aim: 14, leadT: 0.38, fullDrawMs: 880 },
};
SKILL.builder = SKILL.champion;
SKILL.captain = SKILL.champion;

const CARD_PREF = ['autobow', 'quick', 'pierce', 'swift', 'crit', 'mason'];
const SKILL_PREF = ['vigor', 'might', 'bulwark', 'cleave', 'swift', 'banner', 'fury'];
const RALLY = { x: 392, y: 772 };
const BUILD_PLAN = [
  [1, 'archer', 1], [2, 'archer', 1], [0, 'bolt', 1], [3, 'archer', 1],
  [1, 'archer', 2], [2, 'archer', 2], [0, 'bolt', 2], [3, 'archer', 2],
  [1, 'archer', 3], [2, 'archer', 3], [0, 'bolt', 3], [3, 'archer', 3],
];

async function campShop(b) {
  return await b.page.evaluate(() => {
    const st = window.holdfast.state();
    const cd = window.holdfast.campDay;
    if (!st.camp || !cd) return false;
    const plots = st.camp.plots;
    const order = ['lumber', 'tower', 'shelter'];
    for (const kind of order) {
      const plot = plots.find((p) => !p.building || (p.building === kind && p.level < 2));
      if (!plot) continue;
      cd.selectPlot(plot.id);
      if (cd.build(kind)) return true;
    }
    return false;
  });
}

async function shop(b, strategy) {
  await b.page.evaluate(({ strategy, CARD_PREF, BUILD_PLAN }) => {
    const st = window.holdfast.state();
    if (st.camp) return;
    const d = window.holdfast.day;
    if (!d?.offers) return;
    const s = st;
    const best = () => {
      const o = d.offers();
      if (!o?.length) return 0;
      if (s.hp < 55 && o.includes('mason')) return o.indexOf('mason');
      const ranked = o.map((id, i) => [CARD_PREF.indexOf(id), i]).sort((a, b) => a[0] - b[0]);
      return ranked[0]?.[1] ?? 0;
    };
    d.pick(best());
    if (strategy === 'captain') {
      if (window.holdfast.state().canHire) d.hire(0);
      d.tend();
    }
    if (strategy === 'hero') {
      for (let i = 0; i < 3; i++) if (!d.pick(i)) break;
    } else if (strategy === 'champion' || strategy === 'builder' || strategy === 'captain') {
      for (const [slot, kind, level] of BUILD_PLAN) {
        const cur = window.holdfast.state().slots[slot];
        const have = cur ? Number(cur.slice(-1)) : 0;
        if (have >= level) continue;
        if (!d.build(slot, kind)) break;
      }
      if (window.holdfast.state().campPushReady) d.pushCamp();
    }
  }, { strategy, CARD_PREF, BUILD_PLAN });
}

async function fireMixed(b, s, k, t) {
  const quick = !t.shield && t.kind !== 'brute' && t.y > 420;
  const p = lead(t, quick ? 0.2 : k.leadT);
  if (quick) {
    await b.down(p.x + noise(k.aim), p.y + noise(k.aim));
    await sleep(40);
    await b.up();
    return;
  }
  await b.down(p.x + noise(k.aim), p.y + noise(k.aim));
  const steps = Math.ceil(k.fullDrawMs / 45);
  for (let i = 0; i < steps; i++) {
    await sleep(45);
    s = await b.state();
    if (s.phase !== 'night') break;
    const cur = s.enemies.find((e) => Math.abs(e.x - t.x) < 50 && Math.abs(e.y - t.y) < 100) ?? t;
    const q = lead(cur, k.leadT + (1 - s.charge) * 0.35);
    await b.move(q.x + noise(k.aim), q.y + noise(k.aim));
    if (s.charge >= 1) break;
  }
  await b.up();
}

async function play(b, kind, hooks = {}) {
  const k = SKILL[kind] ?? SKILL.mixed;
  let shots = 0;
  while (true) {
    let s = await b.state();
    if (hooks.onState) await hooks.onState(s);
    if (s.phase === 'over' || s.night > MAX_NIGHT) return { ...s, shots };
    if (s.phase === 'day' && s.levelUp) {
      if (hooks.onLevelUp) await hooks.onLevelUp(s);
      await sleep(500);
      const pick = s.levelUp.map((id, i) => [SKILL_PREF.indexOf(id), i]).sort((a, c) => a[0] - c[0])[0][1];
      await b.page.evaluate((i) => window.holdfast.levelPick(i), pick);
      await sleep(200);
      continue;
    }
    if (s.phase === 'day') {
      if (hooks.onDay) await hooks.onDay(s);
      const st0 = await b.state();
      if (!st0.camp) {
        for (let t = 0; t < 8 && !(await b.state()).day?.offers; t++) {
          await b.tap(225, 400);
          await sleep(350);
        }
        await shop(b, kind);
      } else {
        for (let t = 0; t < 6; t++) {
          if (!(await campShop(b))) break;
          await sleep(200);
        }
      }
      if (hooks.afterShop) await hooks.afterShop(s);
      await sleep(550);
      await b.touchTap(
        225,
        await b.page.evaluate(() => (window.holdfast.state().camp ? window.holdfast.campDay.doneY() : window.holdfast.day.doneY())),
      );
      await sleep(400);
      continue;
    }
    if (s.phase === 'card' || s.phase === 'paused') {
      if (hooks.onCard && (await hooks.onCard(s))) return { ...s, shots };
      await sleep(600);
      await b.touchTap(225, 400);
      continue;
    }
    const c = s.champion;
    if (kind === 'captain' && c?.rallyReady && s.enemies.some((e) => (e.kind === 'brute' || e.shield) && e.y > 420 && e.y < 690)) {
      await b.touchTap(RALLY.x, RALLY.y);
      continue;
    }
    if (s.autoBow > 0) {
      await sleep(k.react * 0.5);
      continue;
    }
    const heavy = s.enemies.filter((e) => (e.shield || e.kind === 'brute') && e.y > 200);
    const t = lowest(heavy.length ? heavy : s.enemies);
    if (!t) {
      await sleep(80);
      continue;
    }
    if (kind !== 'spam') await fireMixed(b, s, k, t);
    shots++;
    await sleep(k.react * (0.7 + Math.random() * 0.5));
  }
}

const shot = (b, name) => b.page.screenshot({ path: `shots/${name}.png` });
const results = [];
{
  const b = await open();
  while ((await b.state()).phase !== 'night') { await sleep(500); await b.touchTap(225, 400); }
  await sleep(2500);
  await b.page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await sleep(300);
  const a = await b.state(); await sleep(1500); const c = await b.state();
  await shot(b, 'paused');
  results.push({ pauseCheck: { enemiesOnField: c.enemies.length, phase: c.phase, frozen: JSON.stringify(a.enemies) === JSON.stringify(c.enemies) }, errors: b.errors });
}

await Promise.all(
  RUNS.map(async (kind, i) => {
    const b = await open();
    const fps = [];
    const perNight = [];
    let tookCharge = false, tookDay = false, tookCamp = false, tookLate = false;
    let maxEngaged = 0, pickDuringNight = 0;
    const champLevel = [], fallNights = [], rallies = [];
    let lastRally = false;
    const s = await play(b, kind, {
      onState: async (st) => {
        if (st.phase === 'night') fps.push(st.fps);
        if (st.phase === 'night' && st.levelUp) pickDuringNight++;
        if (st.champion?.engaged) maxEngaged = Math.max(maxEngaged, st.champion.engaged);
        if (st.champion?.rallying && !lastRally) rallies.push(st.night);
        lastRally = !!st.champion?.rallying;
        if (i === 3 && !tookCharge && st.drawing && st.charge > 0.35) {
          tookCharge = true;
          await shot(b, 'charge-meter');
        }
        if (i === 0 && !tookLate && st.night >= 5 && st.enemies.length >= 6) {
          tookLate = true;
          await shot(b, 'night-combat');
        }
      },
      onDay: async (st) => {
        if (perNight.length < st.night - 1) {
          const nk = st.nightKills;
          perNight.push(`${nk.hero}/${nk.defense}/${nk.champion}`);
          if (st.champion) champLevel.push(`${st.night - 1}:${st.champion.level}`);
          if (st.champion?.wounded) fallNights.push(st.night - 1);
        }
        console.error(`  [${kind}-${i}] day ${st.night - 1}: gate ${Math.round(st.hp)} gold ${st.gold} slots ${st.slots.join(',')}`);
      },
      afterShop: async (st) => {
        if (i === 0 && !tookDay && st.night >= 3) {
          tookDay = true;
          await sleep(200);
          await shot(b, 'day-story');
        }
        if (i === 0 && !tookCamp && st.campPushReady) {
          tookCamp = true;
          await sleep(150);
          await shot(b, 'clearing-camp');
        }
      },
    });
    await sleep(800);
    await shot(b, `run-over-${kind}-${i}`);
    const avgFps = Math.round(fps.reduce((a, c) => a + c, 0) / Math.max(1, fps.length));
    const total = s.kills.hero + s.kills.defense + s.kills.champion;
    const pc = (n) => Math.round((100 * n) / Math.max(1, total)) + '%';
    const r = {
      bot: kind, fellOnNight: s.night, score: s.score,
      killShare: `you ${pc(s.kills.hero)} wall ${pc(s.kills.defense)} champion ${pc(s.kills.champion)}`,
      youWallChampKillsPerNight: perNight.join(' '),
      champLevelAtDawn: champLevel.join(' '), champFellOnNights: fallNights.join(','), rallyNights: [...new Set(rallies)].join(','),
      maxEngaged, pickDuringNight,
      slots: s.slots.join(','), perks: JSON.stringify(s.perks), timber: s.timber, avgFps, errors: b.errors,
    };
    console.error(JSON.stringify(r));
    results.push(r);
  }),
);

console.log(JSON.stringify(results, null, 1));
await browser.close();