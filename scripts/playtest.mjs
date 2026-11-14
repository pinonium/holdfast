// Headless bot playtest. Usage: npm run preview -- --port 4173 (in another shell), then npm run playtest
// Bots: spam (click as fast as possible), sloppy (quick taps, bad reload timing), decent (full draws, leads, good reloads).
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:4173/';
const CHROME = process.env.CHROME ?? '/usr/bin/google-chrome';
const RUNS = (process.env.RUNS ?? 'spam,spam,sloppy,sloppy,decent,decent,decent').split(',');
mkdirSync('shots', { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 2 };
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

// Where an enemy will be after `t` seconds (straight down; runners are a guess).
const lead = (e, t) => ({ x: e.x, y: e.y + (e.phase === 'sprint' ? 240 : e.speed) * t });
const lowest = (es) => es.filter((e) => e.y > 40).sort((a, b) => b.y - a.y)[0];

const SKILL = {
  spam: { react: 70, hold: 0, aim: 15, reload: 'mash', leadT: 0 },
  sloppy: { react: 330, hold: 120, aim: 22, reload: 'random', leadT: 0 },
  decent: { react: 160, hold: 'full', aim: 8, reload: 'good', leadT: 0.45 },
};

async function tryReload(b, s, k) {
  if (k.reload === 'mash') return b.tap(225, 400);
  if (k.reload === 'random') {
    await sleep(200 + Math.random() * 1100);
    return b.tap(225, 400);
  }
  if (s.reloadPos >= 0.58 && s.reloadPos <= 0.66 && Math.random() < 0.85) return b.tap(225, 400);
}

/** Plays until the run ends. `hooks.onState` can take screenshots. */
async function play(b, kind, hooks = {}) {
  const k = SKILL[kind];
  let shots = 0;
  while (true) {
    let s = await b.state();
    if (hooks.onState) await hooks.onState(s);
    if (s.phase === 'over') return { ...s, shots };
    if (s.phase === 'card' || s.phase === 'paused') {
      if (hooks.onCard && (await hooks.onCard(s))) return { ...s, shots };
      await sleep(600);
      await b.touchTap(225, 400);
      continue;
    }
    if (s.reloading) { await tryReload(b, s, k); await sleep(k.reload === 'good' ? 15 : k.react); continue; }
    const t = lowest(s.enemies);
    if (!t) {
      if (kind === 'decent' && s.ammo < 4) await b.tap(225, 760); // reload during a breather
      await sleep(100);
      continue;
    }
    // Decent bot picks the right shot: quick taps for close soft targets, full draws for shields, brutes, far ones.
    const quick = kind === 'decent' && !t.shield && t.kind !== 'brute' && t.y > 430;
    if (quick) {
      const p = lead(t, 0.25);
      await b.down(p.x + noise(k.aim), p.y + noise(k.aim));
      await sleep(60);
      await b.up();
    } else if (k.hold === 'full') {
      let p = lead(t, k.leadT);
      await b.down(p.x + noise(k.aim), p.y + noise(k.aim));
      for (let i = 0; i < 20; i++) {
        await sleep(40);
        s = await b.state();
        const cur = s.enemies.find((e) => Math.abs(e.x - t.x) < 40 && Math.abs(e.y - t.y) < 90) ?? t;
        p = lead(cur, k.leadT + (1 - s.charge) * 0.5);
        await b.move(p.x + noise(k.aim), p.y + noise(k.aim));
        if (s.charge >= 1 || s.phase !== 'night') break;
      }
      await b.up();
    } else {
      const p = lead(t, k.leadT);
      await b.down(p.x + noise(k.aim), p.y + noise(k.aim));
      if (k.hold) await sleep(k.hold);
      await b.up();
    }
    shots++;
    await sleep(k.react * (0.7 + Math.random() * 0.6));
  }
}

const shot = (b, name) => b.page.screenshot({ path: `shots/${name}.png` });
const results = [];
// Pause check: blur the window mid-night, confirm the game stops and waits for a tap.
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
    const hpLog = [];
    let tookMid = false, tookReload = false, tookCard = false;
    const s = await play(b, kind, {
      onState: async (st) => {
        if (st.phase === 'night') fps.push(st.fps);
        if (i === 4 && !tookMid && st.wave >= 1 && st.ammo >= 3 && !st.reloading && st.enemies.length >= 5) { tookMid = true; await shot(b, 'mid-night'); }
        if (i === 2 && !tookReload && st.reloading && st.reloadPos > 0.25 && st.reloadPos < 0.5) { tookReload = true; await shot(b, 'active-reload'); }
      },
      onCard: async (st) => {
        if (st.night > 1 && hpLog.length < st.night - 1) hpLog.push(Math.round(st.hp));
        if (i === 4 && !tookCard && st.night === 2) { tookCard = true; await sleep(700); await shot(b, 'between-nights'); }
        return false;
      },
    });
    await sleep(800);
    await shot(b, `run-over-${kind}-${i}`);
    if (i === 0) {
      // Retry and die idle, so the run-over card shows the earlier record.
      await b.touchTap(225, 400);
      await b.page.waitForFunction(() => window.holdfast.state().phase === 'over', null, { timeout: 120000 });
      await sleep(800);
      await shot(b, 'run-over-with-best');
    }
    const avgFps = Math.round(fps.reduce((a, c) => a + c, 0) / Math.max(1, fps.length));
    console.error(JSON.stringify({ bot: kind, fellOnNight: s.night, score: s.score }));
    results.push({ bot: kind, fellOnNight: s.night, nightsHeld: s.night - 1, gateAfterEachNight: hpLog, score: s.score, shots: s.shots, avgFps, errors: b.errors });
  }),
);

console.log(JSON.stringify(results, null, 1));
await browser.close();
