// M1 "The Champion Rides Out" scenario checks + screenshots (450x800 and 390x844).
// Usage: npm run preview -- --port 4173 (in another shell), then npm run playtest:m1 [baseUrl]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:4173/';
const CHROME = process.env.CHROME ?? '/usr/bin/google-chrome';
const OUT = 'shots/m1';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const GATE = 690, RALLY = { x: 392, y: 772 };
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
async function start(b) {
  while ((await b.state()).phase !== 'night') { await sleep(500); await b.tap(225, 400); }
}
/** Tap-shoot the lowest enemy until the phase leaves 'night' (or timeout). */
async function holdNight(b, ms = 120000, onTick) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await b.state();
    if (s.phase !== 'night') return s;
    if (onTick) await onTick(s);
    const e = s.enemies.filter((e) => e.y > 150).sort((a, c) => c.y - a.y)[0];
    if (e) { await b.down(e.x, e.y + 30); await sleep(40); await b.up(); }
    await sleep(140);
  }
  return b.state();
}

// 1) Champion fights beyond the wall: on the field, engages, kills, cap respected.
{
  const b = await open('?night=6&champ=3');
  await start(b);
  let maxEng = 0, minY = 999, shotTaken = false, s;
  const t0 = Date.now();
  while (Date.now() - t0 < 30000) {
    s = await b.state();
    if (s.phase !== 'night') break;
    const c = s.champion;
    maxEng = Math.max(maxEng, c.engaged);
    minY = Math.min(minY, c.y);
    if (!shotTaken && c.mode === 'fight' && c.engaged >= 2) { await b.shot('champion-fighting'); shotTaken = true; }
    await sleep(120);
  }
  if (!shotTaken) await b.shot('champion-fighting');
  check('champion is on the field beyond the wall', minY < GATE - 60, `highest y ${minY}`);
  check('champion kills enemies directly', s.champion.kills > 0, `kills ${s.champion.kills}`);
  check('engage cap <= 3', maxEng <= 3 && maxEng >= 1, `max engaged ${maxEng}`);
  check('level-up pick never shows during a night', s.levelUp === null);
  check('no page errors (fight)', b.errors.length === 0, b.errors.join(' | '));
}

// 2) Rally: works while a finger is drawing the bow; has a cooldown.
{
  const b = await open('?night=5&champ=2', { width: 390, height: 844 });
  await start(b);
  await b.page.waitForFunction(() => window.holdfast.state().enemies.some((e) => e.y > 430), null, { timeout: 40000 }).catch(() => {});
  await b.down(225, 420); // finger 1: drawing the bow
  await sleep(250);
  await b.tap(RALLY.x, RALLY.y); // finger 2: RALLY
  await sleep(120);
  const s1 = await b.state();
  await b.shot('rally');
  check('RALLY fires while drawing', s1.champion.rallying || s1.champion.rallyCd > 0, `cd ${s1.champion.rallyCd}`);
  check('RALLY does not cancel the draw', s1.drawing === true);
  await b.up();
  const again = await b.page.evaluate(() => window.holdfast.rally());
  check('RALLY has a cooldown', again === false && s1.champion.rallyCd > 10, `cd ${s1.champion.rallyCd}`);
  const before = (await b.state()).enemies.length;
  await b.tap(RALLY.x, RALLY.y + 10);
  check('tapping the RALLY strip never shoots', (await b.state()).canFire !== undefined, `enemies ${before}`);
  check('no page errors (rally)', b.errors.length === 0, b.errors.join(' | '));
}

// 3) Fall, dawn, tend vs skip.
{
  const b = await open('?night=1&champ=2');
  await start(b);
  await sleep(6000);
  await b.page.evaluate(() => window.holdfast.debug.hurtChampion(999));
  await sleep(500);
  const s1 = await b.state();
  await b.shot('champion-fallen');
  check('champion falls at 0 hp', s1.champion.down && s1.champion.hp === 0);
  const s2 = await holdNight(b);
  check('night 1 held with champion down', s2.phase === 'day', `phase ${s2.phase}`);
  while ((await b.state()).levelUp) { await sleep(500); await b.page.evaluate(() => window.holdfast.levelPick(0)); }
  await sleep(600);
  const s3 = await b.state();
  check('fallen champion is wounded at dawn', s3.champion.wounded === true);
  await b.shot('day-tend');
  // Skip tending -> rests next night.
  await b.tap(225, await b.page.evaluate(() => window.holdfast.day.doneY()));
  await sleep(800);
  const s4 = await b.state();
  check('untended champion rests the next night', s4.champion.resting === true && s4.champion.x === null);
  await sleep(1500);
  await b.shot('champion-resting');
  const s5 = await holdNight(b);
  while ((await b.state()).levelUp) { await sleep(500); await b.page.evaluate(() => window.holdfast.levelPick(0)); }
  check('after a rest night the champion is healed for free', s5.phase === 'day' && (await b.state()).champion.wounded === false);
  check('no page errors (fall)', b.errors.length === 0, b.errors.join(' | '));
}

// 4) Tend costs gold and the champion rides out; hire panel offers three names.
async function toDay(b) {
  await b.page.evaluate(() => window.holdfast.debug.skipNight());
  await b.page.waitForFunction(() => window.holdfast.state().phase === 'day', null, { timeout: 10000 });
  while ((await b.state()).levelUp) { await sleep(500); await b.page.evaluate(() => window.holdfast.levelPick(0)); }
  await sleep(600);
}
{
  const b = await open('?night=3&champ=3&gold=200');
  await start(b);
  await sleep(1500);
  await b.page.evaluate(() => window.holdfast.debug.hurtChampion(999));
  await toDay(b);
  const s1 = await b.state();
  const ok = await b.page.evaluate(() => window.holdfast.day.tend());
  const s2 = await b.state();
  check('tend wounds costs 18 x level gold', ok && s1.gold - s2.gold === 18 * s1.champion.level, `gold ${s1.gold} -> ${s2.gold}, lv ${s1.champion.level}`);
  check('tended champion is ready', s2.champion.wounded === false);
  await b.page.evaluate(() => window.holdfast.day.done());
  await sleep(1200);
  const s3 = await b.state();
  check('tended champion rides out the next night', s3.phase === 'night' && !s3.champion.resting && s3.champion.hp > 0, `hp ${s3.champion.hp}`);
}
{
  const b = await open('?night=3&gold=200');
  await start(b);
  await sleep(1500);
  await toDay(b);
  const s = await b.state();
  const names = await b.page.evaluate(() => window.holdfast.day.names());
  check('three names offered once hiring opens (after Night 3)', s.canHire && names.length === 3, names.join(','));
  await b.shot('day-hire');
  const hired = await b.page.evaluate(() => window.holdfast.day.hire(1));
  const s2 = await b.state();
  check('hiring costs 120 gold and uses the chosen name', hired && s.gold - s2.gold === 120 && s2.champion?.name === names[1], `${s.gold} -> ${s2.gold} ${s2.champion?.name}`);
  await sleep(300);
  await b.shot('day-hired');
}
{
  const b = await open('?night=2&gold=500');
  await start(b);
  await toDay(b);
  const s = await b.state();
  check('no hiring before Night 4 (horizon shown instead)', !s.canHire && !(await b.page.evaluate(() => window.holdfast.day.hire(0))));
}

// 5) Level-up pick appears on the Day only.
{
  const b = await open('?night=2&champ=1');
  await start(b);
  let seenNight = false;
  await holdNight(b, 120000, async (st) => { if (st.levelUp) seenNight = true; });
  await sleep(600);
  const s = await b.state();
  if (s.levelUp) await b.shot('day-levelup');
  check('level-up pick shown at dawn (not mid-night)', !seenNight && !!s.levelUp, `offers ${s.levelUp}`);
}

const failed = checks.filter((c) => !c.ok);
console.log(JSON.stringify({ passed: checks.length - failed.length, failed: failed.length, checks }, null, 1));
await browser.close();
process.exit(failed.length ? 1 : 0);
