// Headless bot playtest. Usage: npm run preview -- --port 4173 (in another shell), then npm run playtest
// Bots: spam (click as fast as possible), sloppy (quick taps, bad reload timing), decent (full draws, leads, good reloads).
// Shop strategies (same decent aim): hero = spends all gold on hero cards; builder = builds and upgrades defenses.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:4173/';
const CHROME = process.env.CHROME ?? '/usr/bin/google-chrome';
const RUNS = (process.env.RUNS ?? 'builder,builder,builder,hero,hero,hero').split(',');
mkdirSync('shots', { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 2 };
const MAX_NIGHT = Number(process.env.MAX_NIGHT ?? 12); // stop a run that gets this far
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
SKILL.hero = SKILL.builder = SKILL.decent;

const CARD_PREF = ['quick', 'pierce', 'quiver', 'crit', 'steady', 'mason'];
// Builder: two archers flanking the hero, a bolt tower, then upgrades, then spikes.
// Each step = [slot, kind, target level 1-3]; steps are tried in order every Day until gold runs out.
const BUILD_PLAN = [[1, 'archer', 1], [2, 'archer', 1], [0, 'bolt', 1], [1, 'archer', 2], [2, 'archer', 2], [3, 'spikes', 1], [0, 'bolt', 2], [1, 'archer', 3], [2, 'archer', 3], [3, 'spikes', 2], [0, 'bolt', 3], [3, 'spikes', 3]];

/** Day screen: pick a card (and maybe buy defenses), then press the real Done button. */
async function shop(b, strategy) {
  const p = b.page;
  await p.evaluate(({ strategy, CARD_PREF, BUILD_PLAN }) => {
    const d = window.holdfast.day;
    const s = window.holdfast.state();
    const best = () => {
      const o = d.offers();
      if (s.hp < 55 && o.includes('mason')) return o.indexOf('mason');
      return o.map((id, i) => [CARD_PREF.indexOf(id), i]).sort((a, b) => a[0] - b[0])[0][1];
    };
    d.pick(best());
    if (strategy === 'hero') {
      for (let i = 0; i < 3; i++) d.pick(i);
    } else if (strategy === 'builder') {
      for (const [slot, kind, level] of BUILD_PLAN) {
        const cur = window.holdfast.state().slots[slot];
        const have = cur ? Number(cur.slice(-1)) : 0;
        if (have >= level) continue;
        if (!d.build(slot, kind)) break;
      }
    }
  }, { strategy, CARD_PREF, BUILD_PLAN });
}

async function tryReload(b, s, k) {
  if (k.reload === 'mash') return b.tap(225, 400);
  if (k.reload === 'random') {
    await sleep(200 + Math.random() * 1100);
    return b.tap(225, 400);
  }
  const mid = (s.sweet[0] + s.sweet[1]) / 2;
  if (Math.abs(s.reloadPos - mid) < 0.03 && Math.random() < 0.85) return b.tap(225, 400);
}

/** Plays until the run ends. `hooks.onState` can take screenshots. */
async function play(b, kind, hooks = {}) {
  const k = SKILL[kind];
  let shots = 0;
  while (true) {
    let s = await b.state();
    if (hooks.onState) await hooks.onState(s);
    if (s.phase === 'over' || s.night > MAX_NIGHT) return { ...s, shots };
    if (s.phase === 'day') {
      if (hooks.onDay) await hooks.onDay(s);
      await shop(b, kind);
      if (hooks.afterShop) await hooks.afterShop(s);
      await sleep(300);
      await b.touchTap(225, 560); // the real Done button
      await sleep(400);
      continue;
    }
    if (s.phase === 'card' || s.phase === 'paused') {
      if (hooks.onCard && (await hooks.onCard(s))) return { ...s, shots };
      await sleep(600);
      await b.touchTap(225, 400);
      continue;
    }
    if (s.reloading) { await tryReload(b, s, k); await sleep(k.reload === 'good' ? 15 : k.react); continue; }
    // Shields and brutes first once they're close-ish, otherwise whatever is nearest the gate.
    const heavy = s.enemies.filter((e) => (e.shield || e.kind === 'brute') && e.y > 250);
    const t = kind === 'hero' || kind === 'builder' ? lowest(heavy.length ? heavy : s.enemies) : lowest(s.enemies);
    if (!t) {
      if (SKILL[kind] === SKILL.decent && s.ammo < 4) await b.tap(225, 760); // reload during a breather
      await sleep(100);
      continue;
    }
    // Decent bot picks the right shot: quick taps for close soft targets, full draws for shields, brutes, far ones.
    const quick = SKILL[kind] === SKILL.decent && !t.shield && t.kind !== 'brute' && t.y > 430;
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
    const perNight = []; // kill split per night: [hero, defense]
    let tookRing = false, tookDay = false, tookLate = false;
    const s = await play(b, kind, {
      onState: async (st) => {
        if (st.phase === 'night') fps.push(st.fps);
        if (i === 3 && !tookRing && st.reloading && st.reloadPos > 0.2 && st.reloadPos < 0.45) {
          tookRing = true;
          await shot(b, 'reload-ring');
        }
        if (i === 0 && !tookLate && st.night >= 5 && st.enemies.length >= 8 && st.slots.filter(Boolean).length >= 3) {
          tookLate = true;
          await shot(b, 'late-night-defenses');
        }
      },
      onDay: async (st) => {
        if (perNight.length < st.night - 1) perNight.push(`${st.nightKills.hero}/${st.nightKills.defense}`);
        console.error(`  [${kind}-${i}] day ${st.night - 1}: gate ${Math.round(st.hp)} gold ${st.gold} slots ${st.slots.join(',')}`);
      },
      afterShop: async (st) => {
        if (i === 0 && !tookDay && st.night >= 3) {
          tookDay = true;
          await sleep(200);
          await shot(b, 'day-screen');
        }
      },
    });
    await sleep(800);
    await shot(b, `run-over-${kind}-${i}`);
    const avgFps = Math.round(fps.reduce((a, c) => a + c, 0) / Math.max(1, fps.length));
    const total = s.kills.hero + s.kills.defense;
    const r = { bot: kind, fellOnNight: s.night, score: s.score, defenseKillShare: Math.round((100 * s.kills.defense) / Math.max(1, total)) + '%', heroSlashDefenseKillsPerNight: perNight.join(' '), slots: s.slots.join(','), perks: JSON.stringify(s.perks), avgFps, errors: b.errors };
    console.error(JSON.stringify(r));
    results.push(r);
  }),
);

console.log(JSON.stringify(results, null, 1));
await browser.close();
