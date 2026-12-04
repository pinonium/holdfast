// Camp builder: place buildings, timber economy, persistence into night combat.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:4173/';
const CHROME = process.env.CHROME ?? '/usr/bin/google-chrome';
const OUT = 'shots/camp';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const checks = [];
const check = (name, ok, info = '') => {
  checks.push({ name, ok: !!ok, info });
  console.error(`${ok ? 'PASS' : 'FAIL'} ${name} ${info}`);
};

async function open(query) {
  const page = await (await browser.newContext({ viewport: { width: 450, height: 800 }, hasTouch: true, deviceScaleFactor: 1 })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(BASE + query);
  await page.waitForFunction(() => window.holdfast);
  const box = await page.locator('canvas').boundingBox();
  const at = (gx, gy) => [box.x + (gx / 450) * box.width, box.y + (gy / 800) * box.height];
  return {
    page,
    errors,
    state: () => page.evaluate(() => window.holdfast.state()),
    tap: (gx, gy) => page.touchscreen.tap(...at(gx, gy)),
    shot: (name) => page.screenshot({ path: `${OUT}/${name}.png` }),
    eval: (fn, arg) => page.evaluate(fn, arg),
  };
}

{
  const b = await open('?camp=1&champ=3');
  await sleep(700);
  await b.shot('camp-empty-dawn');
  const s0 = await b.state();
  check('camp debug opens at dawn', s0.phase === 'day');
  check('camp has starter plots', (s0.camp?.plots?.length ?? 0) >= 3, String(s0.camp?.plots?.length));
  check('starter gold and timber', s0.gold >= 200 && s0.timber >= 20, `g${s0.gold} t${s0.timber}`);

  await b.eval(() => window.holdfast.campDay.selectPlot(0));
  await sleep(400);
  await b.shot('camp-build-picker');
  const goldBefore = (await b.state()).gold;
  const timberBefore = (await b.state()).timber;
  const builtShelter = await b.eval(() => window.holdfast.campDay.build('shelter'));
  check('shelter builds on plot', builtShelter);
  const s1 = await b.state();
  check('gold spent on shelter', s1.gold < goldBefore);
  check('timber spent on shelter', s1.timber < timberBefore);
  check('shelter on plot 0', s1.camp.plots[0].building === 'shelter');

  await b.eval(() => window.holdfast.campDay.selectPlot(1));
  await sleep(200);
  await b.eval(() => window.holdfast.campDay.build('lumber'));
  await b.eval(() => window.holdfast.campDay.selectPlot(2));
  await sleep(200);
  await b.eval(() => window.holdfast.campDay.build('tower'));
  await sleep(400);
  await b.shot('camp-three-buildings');
  const s2 = await b.state();
  check('three structures placed', s2.camp.plots.filter((p) => p.building).length === 3);

  await b.eval(() => window.holdfast.campDay.done());
  await b.page.waitForFunction(() => window.holdfast.state().phase === 'night', null, { timeout: 15000 });
  await sleep(800);
  await b.eval(() => window.holdfast.debug.skipSpawns());
  await sleep(1200);
  check('camp persists after dawn done', (await b.state()).camp?.plots?.some((p) => p.building === 'tower'));
  check('no page errors (camp)', b.errors.length === 0, b.errors.join(' | '));
}

{
  const b = await open('?camp=1&champ=3');
  await sleep(600);
  await b.eval(() => {
    window.holdfast.campDay.selectPlot(2);
    window.holdfast.campDay.build('tower');
    window.holdfast.campDay.done();
  });
  await b.page.waitForFunction(() => window.holdfast.state().phase === 'night');
  let towerShot = false;
  const t0 = Date.now();
  while (Date.now() - t0 < 35000) {
    const s = await b.state();
    if ((s.nightKills?.defense ?? 0) > 0) {
      towerShot = true;
      break;
    }
    await sleep(250);
  }
  if (!towerShot) {
    await b.eval(() => window.holdfast.debug.skipNight());
    await sleep(400);
    towerShot = (await b.state()).kills?.defense > 0;
  }
  await b.shot('camp-buildings-night');
  check('watchtower fires at night', towerShot);
}

{
  const b = await open('?night=10&champ=3&gold=300&hp=400');
  for (let i = 0; i < 8 && (await b.state()).phase !== 'night'; i++) {
    await b.tap(225, 400);
    await sleep(450);
  }
  await b.eval(() => window.holdfast.debug.skipNight());
  for (let i = 0; i < 6 && (await b.state()).phase !== 'day'; i++) {
    await b.tap(225, 400);
    await sleep(400);
  }
  const s = await b.state();
  check('night 10 dawn is camp map (no assault)', s.phase === 'day' && s.eraCleared && (s.camp?.plots?.length ?? 0) >= 3);
  await b.shot('camp-after-night10');
}

{
  const b = await open('?camp=1&champ=3&gold=800&timber=80');
  await sleep(600);
  for (const step of [
    [0, 'shelter'],
    [1, 'lumber'],
    [2, 'tower'],
    [0, 'shelter'],
  ]) {
    const [id, kind] = step;
    await b.eval(
      ([plotId, k]) => {
        window.holdfast.campDay.selectPlot(plotId);
        window.holdfast.campDay.build(k);
      },
      [id, kind],
    );
    await sleep(150);
  }
  await b.eval(() => window.holdfast.campDay.done());
  await b.page.waitForFunction(() => window.holdfast.state().phase === 'night');
  await b.eval(() => window.holdfast.debug.skipNight());
  for (let i = 0; i < 6 && (await b.state()).phase !== 'day'; i++) {
    await b.tap(225, 400);
    await sleep(400);
  }
  await sleep(500);
  await b.shot('camp-grown-dawn');
  check('second camp dawn (grown)', (await b.state()).camp?.dawns >= 2);
}

const failed = checks.filter((c) => !c.ok);
console.log(JSON.stringify({ passed: checks.length - failed.length, failed: failed.length, checks }, null, 1));
await browser.close();
process.exit(failed.length ? 1 : 0);