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
  await sleep(600);
}
async function tapStory(b, times = 4) {
  for (let i = 0; i < times; i++) {
    await b.tap(225, 400);
    await sleep(500);
  }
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

// Dawn after Night 10: graduation + first day (camp revealed, before assault)
{
  const b = await open('?night=10&champ=3&gold=200&hp=400');
  await startNight(b);
  await b.page.evaluate(() => window.holdfast.debug.skipNight());
  await sleep(400);
  for (let i = 0; i < 8 && (await b.state()).phase !== 'day'; i++) {
    await b.tap(225, 400);
    await sleep(550);
  }
  const s = await b.state();
  check('era cleared after night 10', s.eraCleared);
  await b.shot('story-camp-reveal-era2');
  await tapStory(b, 2);
  await sleep(400);
  await b.shot('camp-reveal-day');
  check('camp push offered on first Era II day', s.campPushReady);
}

// Outpost assault visual
{
  const b = await open('?night=11&era=1&champ=3&gold=200');
  await startNight(b);
  await toDay(b);
  const pushed = await b.page.evaluate(() => window.holdfast.day.pushCamp());
  check('camp assault succeeds', pushed);
  await sleep(500);
  await b.shot('story-outpost-secured');
  await b.tap(225, 400);
  await sleep(500);
  await b.shot('outward-push');
  check('outpost secured', (await b.state()).outpostSecured);
}

// Champion idle
{
  const b = await open('?night=8&champ=4&gold=0');
  await startNight(b);
  await sleep(4000);
  const s0 = await b.state();
  await b.page.evaluate(() => window.holdfast.debug.skipSpawns());
  let minY = s0.champion?.y ?? 999, maxDelta = 0, lastY = s0.champion?.y ?? null;
  const t0 = Date.now();
  while (Date.now() - t0 < 6000) {
    const s = await b.state();
    if (s.phase !== 'night' || !s.champion?.y) break;
    minY = Math.min(minY, s.champion.y);
    if (lastY !== null) maxDelta = Math.max(maxDelta, Math.abs(s.champion.y - lastY));
    lastY = s.champion.y;
    await sleep(120);
  }
  check('champion holds forward of gate when idle', minY < GATE - 120, `min y ${minY}`);
  check('champion does not pace gate', maxDelta < 90, `delta ${maxDelta}`);
  await b.shot('champion-outward');
}

// Tail boost
{
  const b = await open('?night=5&champ=2');
  await startNight(b);
  await b.page.evaluate(() => {
    window.holdfast.debug.skipSpawns();
    window.holdfast.debug.advanceTail(8);
  });
  check('tail boost rises after spawn queue empty', (await b.state()).tailBoost > 1.35);
}

// Spikes removed from shop
{
  const b = await open('?night=4&gold=500');
  await startNight(b);
  await toDay(b);
  const ok = await b.page.evaluate(() => {
    const d = window.holdfast.day;
    return d.build(0, 'archer') && d.build(1, 'bolt') && !d.build(2, 'spikes');
  });
  check('spikes rejected on day build', ok);
}

// Gate damage / repair
{
  const b = await open('?night=6&hp=35&champ=2');
  await startNight(b);
  await sleep(800);
  await b.shot('gate-damage-night');
  check('gate hp low while damaged', (await b.state()).hp <= 40);
}
{
  const b = await open('?night=3&gold=50');
  await startNight(b);
  await toDay(b);
  await b.shot('gate-repaired-day');
}

// Champion hire story (opaque overlay)
{
  const b = await open('?night=4&gold=300');
  await startNight(b);
  await toDay(b);
  await b.page.evaluate(() => window.holdfast.day.hire(0));
  await sleep(500);
  await b.shot('story-champion-arrives');
  await b.tap(225, 400);
}

const failed = checks.filter((c) => !c.ok);
console.log(JSON.stringify({ passed: checks.length - failed.length, failed: failed.length, checks }, null, 1));
await browser.close();
process.exit(failed.length ? 1 : 0);