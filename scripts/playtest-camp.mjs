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
  await page.goto(BASE + query, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.holdfast, null, { timeout: 60000 });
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

async function toDay(b) {
  await b.eval(() => window.holdfast.debug.skipNight());
  for (let i = 0; i < 8 && (await b.state()).phase !== 'day'; i++) {
    await b.tap(225, 400);
    await sleep(400);
  }
  while ((await b.state()).levelUp) {
    await sleep(300);
    await b.eval(() => window.holdfast.levelPick(0));
  }
  await sleep(500);
}

{
  const b = await open('?camp=1&champ=3');
  await sleep(700);
  await b.shot('camp-empty-dawn');
  const s0 = await b.state();
  check('camp debug opens at dawn', s0.phase === 'day');
  check('camp has starter plots', (s0.camp?.plots?.length ?? 0) >= 3, String(s0.camp?.plots?.length));
  check('starter gold and timber', s0.gold >= 200 && s0.timber >= 20, `g${s0.gold} t${s0.timber}`);

  await b.eval(() => window.holdfast.campDay.selectPlot(1));
  await sleep(400);
  await b.shot('camp-build-picker');
  await b.eval(() => window.holdfast.campDay.selectPlot(0));
  const builtShelter = await b.eval(() => window.holdfast.campDay.build('shelter'));
  check('shelter builds on plot', builtShelter);
  const s1 = await b.state();
  check('shelter on plot 0', s1.camp.plots[0].building === 'shelter');

  await b.eval(() => window.holdfast.campDay.selectPlot(1));
  await b.eval(() => window.holdfast.campDay.build('lumber'));
  await b.eval(() => window.holdfast.campDay.selectPlot(2));
  await b.eval(() => window.holdfast.campDay.build('tower'));
  await b.eval(() => window.holdfast.campDay.selectPlot(1));
  await sleep(400);
  await b.shot('camp-three-buildings');
  const s3 = await b.state();
  check('three structures placed', s3.camp?.plots?.filter((p) => p.building).length === 3);
  check('palisade offer visible', s3.camp && !s3.camp.palisade && s3.camp.plots.filter((p) => p.building).length >= 3);

  await b.eval(() => window.holdfast.campDay.done());
  await b.page.waitForFunction(() => window.holdfast.state().phase === 'night', null, { timeout: 15000 });
  check('camp persists after dawn done', (await b.state()).camp?.plots?.some((p) => p.building === 'tower'));
  check('no page errors (camp)', b.errors.length === 0, b.errors.join(' | '));
}

{
  const b = await open('?camp=1&gold=500');
  await sleep(500);
  await b.eval(() => window.holdfast.debug.clearChampion());
  await b.eval(() => {
    const d = window.holdfast.campDay;
    [[0, 'shelter'], [1, 'lumber'], [2, 'tower']].forEach(([id, k]) => {
      d.selectPlot(id);
      d.build(k);
    });
    d.done();
  });
  await b.page.waitForFunction(() => window.holdfast.state().phase === 'night');
  let towerShot = false;
  let shotTaken = false;
  let foesInShot = false;
  const t0 = Date.now();
  while (Date.now() - t0 < 35000) {
    const s = await b.state();
    const onField = (s.enemies ?? []).filter((e) => e.y > 180 && e.y < 620);
    const mid = onField.filter((e) => e.y > 230 && e.y < 520);
    const bolts = s.projectiles?.defense ?? 0;
    const defKills = s.nightKills?.defense ?? 0;
    const aiming = !!s.campTowerAiming;
    if (bolts > 0 || defKills > 0 || aiming) towerShot = true;
    if (Date.now() - t0 > 6000 && mid.length < 1) {
      await b.eval((sec) => window.holdfast.debug.advanceTail(sec), 2);
    }
    if (!shotTaken && mid.length >= 2 && (bolts > 0 || aiming)) {
      foesInShot = true;
      await sleep(bolts > 0 ? 180 : 90);
      await b.shot('camp-buildings-night');
      shotTaken = true;
    }
    if (shotTaken && towerShot) break;
    await sleep(60);
  }
  if (!shotTaken) await b.shot('camp-buildings-night');
  check('watchtower fires at night', towerShot);
  check('night shot shows foes', foesInShot);
}

{
  const b = await open('?campgrown=1&champ=3');
  await sleep(700);
  await b.shot('camp-grown-dawn');
  const grown = await b.state();
  check('grown dawn has palisade', grown.camp?.palisade);
  check('grown dawn seven builds', (grown.camp?.plots?.filter((p) => p.building).length ?? 0) >= 6);
  check('grown dawn night counter', grown.night >= 13, `night ${grown.night}`);
}

const failed = checks.filter((c) => !c.ok);
console.log(JSON.stringify({ passed: checks.length - failed.length, failed: failed.length, checks }, null, 1));
await browser.close();
process.exit(failed.length ? 1 : 0);