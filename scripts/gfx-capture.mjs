// Graphics pass evidence: fixed art views, same camera, one phase folder each.
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const phase = process.argv[2] ?? 'before';
const extra = process.argv[3] ?? '';
const shots = (process.argv[4] ?? 'facade,courtyard,character,lunch-queue').split(',');
const origin = process.env.BUNK_TEST_URL ?? 'http://localhost:5173';
const out = process.env.BUNK_SCREENSHOTS ?? `docs/screenshots/gfx/${phase}`;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-webgl','--enable-unsafe-swiftshader'] });
const report = {};
try {
  const page = await browser.newPage({ viewport: { width: 1152, height: 720 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  for (const shot of shots) {
    const url = new URL(`/?playtest&manual&shot=${shot}${extra}`, origin).href;
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForFunction(() => globalThis.__OHMYGAME_PLAYTEST__?.snapshot().ready, null, { timeout: 120000 });
    if (shot === 'lunch-queue') for (let i = 0; i < 6; i++) {
      const minute = await page.evaluate(() => globalThis.__OHMYGAME_PLAYTEST__.snapshot().run.minute);
      if (minute >= 813) break;
      await page.evaluate(ms => globalThis.__OHMYGAME_PLAYTEST__.step(ms), Math.min(57000, (814 - minute) * 480000 / 410));
    }
    await page.waitForTimeout(1200);
    const info = await page.evaluate(() => {
      const api = globalThis.__OHMYGAME_PLAYTEST__;
      const s = api?.snapshot();
      const engine = globalThis.__OHMYGAME_SCENE__?.getEngine?.();
      return { path: s?.renderPath ?? null, render: globalThis.__OHMYGAME_RENDER__ ?? null, fps: s?.fps ?? null, quality: s?.quality ?? null,
        renderer: engine?.getGlInfo?.().renderer ?? null, scaling: engine?.getHardwareScalingLevel?.() ?? null,
        draws: engine?.getGlInfo?.().drawCalls ?? null };
    });
    await page.screenshot({ path: `${out}/${shot}.png`, timeout: 60000 });
    report[shot] = info;
    console.log(shot, JSON.stringify(info));
  }
  console.log(JSON.stringify({ errors: errors.slice(0, 5) }));
} finally { await browser.close(); }
