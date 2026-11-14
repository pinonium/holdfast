// Headless playtest: node scripts/playtest.mjs [baseUrl]
// Needs a served build (npm run build && npx vite preview --port 4173). Writes screenshots to ./shots.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:4173/';
const CHROME = process.env.CHROME ?? '/usr/bin/google-chrome';
mkdirSync('shots', { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

async function open(query) {
  const page = await (await browser.newContext(phone)).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(BASE + query);
  await page.waitForFunction(() => window.holdfast);
  return { page, errors };
}

// Map game coords (450x800) to page coords using the canvas rect.
async function tapGame(page, gx, gy, touch = true) {
  const r = await page.locator('canvas').boundingBox();
  const x = r.x + (gx / 450) * r.width, y = r.y + (gy / 800) * r.height;
  if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
}
const state = (page) => page.evaluate(() => window.holdfast.state());
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.4;

// A bot "player": every `react` ms, shoot at the enemy closest to the gate, with aim noise and optional lead.
async function play(page, { react, noise, lead, until }) {
  while (true) {
    const s = await state(page);
    if (s.over || (until && s.elapsed >= until)) return s;
    const t = s.enemies.sort((a, b) => b.y - a.y)[0];
    if (t) await tapGame(page, t.x + gauss() * noise, t.y + (lead ? 30 : 0) + gauss() * noise);
    await page.waitForTimeout(react * (0.7 + Math.random() * 0.6));
  }
}

const results = {};
const novice = { react: 420, noise: 22, lead: false };
const decent = { react: 300, noise: 12, lead: true };

// 1) Full nights, run in parallel: two "first-timer" bots and two "few tries in" bots.
const runs = await Promise.all(
  [novice, novice, decent, decent].map(async (skill, i) => {
    const { page, errors } = await open('');
    if (i === 0) {
      await play(page, { ...skill, until: 55 });
      await page.screenshot({ path: 'shots/night-in-progress.png' });
    }
    const s = await play(page, skill);
    await page.waitForTimeout(700);
    if (i === 0 || i === 2) await page.screenshot({ path: `shots/end-${s.hp > 0 ? 'win' : 'loss'}-${i < 2 ? 'novice' : 'decent'}.png` });
    return { bot: i < 2 ? 'novice' : 'decent', won: s.hp > 0, hp: s.hp, elapsed: +s.elapsed.toFixed(1), kills: s.kills, errors };
  }),
);
results.fullNights = runs;

// 2) Short night (?night=6) to reach the win screen fast, then tap to retry with the mouse (desktop path).
{
  const { page, errors } = await open('?night=6');
  const s = await play(page, decent);
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'shots/win-short-night.png' });
  await tapGame(page, 225, 400, false);
  await page.waitForTimeout(400);
  const after = await state(page);
  await tapGame(page, 225, 300, false);
  results.shortNight = { won: s.hp > 0, restarted: !after.over && after.elapsed < 1, errors };
}

// 3) Nobody shooting: gate must fall.
{
  const { page, errors } = await open('');
  await page.waitForFunction(() => window.holdfast.state().over, null, { timeout: 120000 });
  const s = await state(page);
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'shots/loss-idle.png' });
  results.idle = { fellAt: +s.elapsed.toFixed(1), errors };
}

console.log(JSON.stringify(results, null, 2));
await browser.close();
