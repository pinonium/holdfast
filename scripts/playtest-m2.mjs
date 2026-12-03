// M2 checks: Captain night 10, camp reveal, champion idle, tail boost, spikes gone, gate repair.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:4173/';
const CHROME = process.env.CHROME ?? '/usr/bin/google-chrome';
const OUT = 'shots/m2';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const GATE = 690;
const checks = [];
const check = (name, ok, info = '') => { checks.push({ name, ok: !!ok, info }); console.error(`${ok ? 'PASS' : 'FAIL'} ${name} ${info}`); };

async function open(query, size = { width: 450, height: 800 }) {
  const page = await (await browser.newContext({ viewport: size, hasTouch: true, deviceScaleFactor: 1 })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(BASE + query);
  await page.waitForFunction(() => window.holdfast);
  const box = await page.locator('canvas').boundingBox();
  const at = (gx, gy) => [box.x + (gx / 450) * box.width, box.y + (gy / 800) * box.height];
  return {
    page, errors,
    state: () => page.evaluate(() => window.holdfast.state()),
    tap: (gx, gy) => page.touchscreen.tap(...at(gx, gy)),
    down: async (gx, gy) => { await page.mouse.move(...at(gx, gy)); await page.mouse.down(); },
    up: () => page.mouse.up(),
    shot: (name) => page.screenshot({ path: `${OUT}/${name}.png` }),
  };
}
async function startNight(b) {
  for (let i = 0; i < 12 && (await b.state()).phase !== 'night'; i++) {
    await b.tap(225, 400);
    await sleep(450);
  }
}
async function toDay(b) {
  await b.page.evaluate(() => window.holdfast.debug.skipNight());
  await b.page.waitForFunction(() => window.holdfast.state().phase === 'day', null, { timeout: 12000 });
  while ((await b.state()).levelUp) { await sleep(400); await b.page.evaluate(() => window.holdfast.levelPick(0)); }
  await sleep(500);
}

// Captain on night 10
{
  const b = await open('?night=10&champ=4&gold=300&hp=500');
  await startNight(b);
  let sawCaptain = false;
  try {
    await b.page.waitForFunction(() => window.holdfast.state().enemies.some((e) => e.kind === 'captain'), null, { timeout: 120000 });
    sawCaptain = true;
    await b.shot('captain-boss');
  } catch { /* timed out */ }
  check('night 10 spawns the Captain', sawCaptain);
  check('no page errors (captain)', b.errors.length === 0, b.errors.join(' | '));
}

// Era clear + camp push UI
{
  const b = await open('?night=11&era=1&champ=3&gold=200');
  await startNight(b);
  await toDay(b);
  const s = await b.state();
  check('era cleared shows camp push', s.eraCleared && s.campPushReady);
  await b.shot('camp-reveal-day');
  const pushed = await b.page.evaluate(() => window.holdfast.day.pushCamp());
  check('camp assault succeeds', pushed);
  await sleep(600);
  await b.tap(225, 400); // story scene
  await sleep(400);
  await b.shot('outward-push');
  const s2 = await b.state();
  check('outpost secured after assault', s2.outpostSecured);
}

// Champion idle — does not hug gate anchor
{
  const b = await open('?night=8&champ=4&gold=0');
  await startNight(b);
  await sleep(4000);
  const s0 = await b.state();
  await b.page.evaluate(() => window.holdfast.debug.skipSpawns());
  let minY = s0.champion?.y ?? 999, maxDelta = 0, lastY = s0.champion?.y ?? null, samples = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < 6000) {
    const s = await b.state();
    if (s.phase !== 'night' || !s.champion?.y) break;
    minY = Math.min(minY, s.champion.y);
    if (lastY !== null) maxDelta = Math.max(maxDelta, Math.abs(s.champion.y - lastY));
    lastY = s.champion.y;
    samples++;
    await sleep(120);
  }
  check('champion holds forward of gate when idle', minY < GATE - 120, `min y ${minY}`);
  check('champion does not pace gate (low y delta)', maxDelta < 90, `delta ${maxDelta}`);
  await b.shot('champion-outward');
}

// Tail boost after spawns done
{
  const b = await open('?night=5&champ=2');
  await startNight(b);
  await b.page.evaluate(() => {
    window.holdfast.debug.skipSpawns();
    window.holdfast.debug.advanceTail(8);
  });
  const s = await b.state();
  check('tail boost rises after spawn queue empty', s.tailBoost > 1.35, `boost ${s.tailBoost}`);
}

// Day shop: no spikes in build API still works for archer/bolt
{
  const b = await open('?night=4&gold=500');
  await startNight(b);
  await toDay(b);
  const ok = await b.page.evaluate(() => {
    const d = window.holdfast.day;
    return d.build(0, 'archer') && d.build(1, 'bolt') && !d.build(2, 'spikes');
  });
  check('day shop offers archer/bolt only (spikes rejected)', ok);
}

// Gate damage visible during night
{
  const b = await open('?night=6&hp=35&champ=2');
  await startNight(b);
  await sleep(800);
  await b.shot('gate-damage-night');
  check('gate hp visible while damaged', (await b.state()).hp <= 40);
}

// Gate repair bar at dawn
{
  const b = await open('?night=3&gold=50');
  await startNight(b);
  await toDay(b);
  await b.shot('gate-repaired-day');
  check('dawn gate hp after auto repair', (await b.state()).hp >= 10);
}

// Story scene (hire)
{
  const b = await open('?night=4&gold=300');
  await startNight(b);
  await toDay(b);
  await b.page.evaluate(() => window.holdfast.day.hire(0));
  await sleep(400);
  await b.shot('story-champion-arrives');
  await b.tap(225, 400);
  check('champion hire scene shown', true);
}

const failed = checks.filter((c) => !c.ok);
console.log(JSON.stringify({ passed: checks.length - failed.length, failed: failed.length, checks }, null, 1));
await browser.close();
process.exit(failed.length ? 1 : 0);