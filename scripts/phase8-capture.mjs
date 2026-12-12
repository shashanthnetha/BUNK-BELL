// Phase 8 evidence: rain day, inspection day, the wider noticeboard and the
// rebuilt crowd walk. Everything is captured from the dev build via the
// playtest hooks, so the numbers in the report come from the running game.
// Run one stage per process: node scripts/phase8-capture.mjs rain|inspection|jobs|crowd|summary
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const stage = process.argv[2] ?? "rain";
const browser = await chromium.launch({ channel: process.env.BUNK_BROWSER_CHANNEL ?? "chrome",
  args: ["--enable-webgl", "--enable-unsafe-swiftshader"] });
const origin = process.env.BUNK_TEST_URL ?? "http://localhost:5173";
const directory = process.env.BUNK_SCREENSHOTS ?? "/downloads/phase8";
mkdirSync(directory, { recursive: true });
const report = { stage };
const errors = [];
const post = stage === "rain" || stage === "inspection" ? "" : "&nopost";

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on("console", m => { if (m.type() === "error") errors.push(m.text().slice(0, 300)); });
page.on("pageerror", e => errors.push(String(e).slice(0, 300)));

const seedFor = wanted => page.evaluate(name => {
  for (let seed = 1; seed < 400; seed++) {
    const snap = window.__OHMYGAME_PLAYTEST__.setSeed(seed);
    if (snap.run.eventDay === name) return seed;
  }
  return null;
}, wanted);

try {
  await page.goto(new URL("/?playtest&renderer=webgl" + post + "&perf", origin).href, { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.waitForFunction(() => window.__OHMYGAME_PLAYTEST__?.snapshot().ready, { timeout: 95000 });

  if (stage === "rain") {
    report.seed = await seedFor("rain");
    await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.step(1200));
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${directory}/rain-day.png` });
    report.snapshot = await page.evaluate(() => {
      const snap = window.__OHMYGAME_PLAYTEST__.snapshot();
      const chip = document.querySelector("#day-chip");
      const scene = window.__OHMYGAME_SCENE__;
      return {
        seed: snap.run.seed, eventDay: snap.run.eventDay, minute: snap.run.minute,
        chip: chip?.textContent, chipHidden: chip?.hidden, chipTitle: chip?.title,
        rainRate: scene?.particleSystems?.find(p => p.name === "campus rain")?.emitRate ?? null,
        particles: scene?.particleSystems?.find(p => p.name === "campus rain")?.getActiveCount?.() ?? null,
        fps: snap.fps, backend: snap.backend,
      };
    });
    await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.step(2500));
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${directory}/rain-courtyard.png` });
    report.after = await page.evaluate(() => {
      const snap = window.__OHMYGAME_PLAYTEST__.snapshot();
      return { minute: snap.run.minute, fps: snap.fps, heat: Number(snap.run.heat.toFixed(1)) };
    });
  }

  if (stage === "inspection") {
    report.seed = await seedFor("inspection");
    report.before = await page.evaluate(() => {
      const snap = window.__OHMYGAME_PLAYTEST__.jumpTo(720);
      return { minute: snap.run.minute, stage: snap.run.eventStage, chip: document.querySelector("#day-chip")?.textContent };
    });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${directory}/inspection-before.png` });
    report.active = await page.evaluate(() => {
      window.__OHMYGAME_PLAYTEST__.jumpTo(733);
      const snap = window.__OHMYGAME_PLAYTEST__.step(1600);
      return {
        minute: snap.run.minute, stage: snap.run.eventStage, heat: Number(snap.run.heat.toFixed(2)),
        chip: document.querySelector("#day-chip")?.textContent,
        toast: document.querySelector("#toast")?.textContent,
        guards: snap.agents.length,
      };
    });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${directory}/inspection-active.png` });
    report.settled = await page.evaluate(() => {
      window.__OHMYGAME_PLAYTEST__.jumpTo(769);
      const snap = window.__OHMYGAME_PLAYTEST__.step(2500);
      return {
        minute: snap.run.minute, stage: snap.run.eventStage, coins: snap.run.coins, cred: snap.run.cred,
        heat: Number(snap.run.heat.toFixed(1)),
        toast: document.querySelector("#toast")?.textContent,
        chip: document.querySelector("#day-chip")?.textContent,
      };
    });
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${directory}/inspection-settled.png` });
  }

  if (stage === "jobs") {
    report.day = await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.setSeed(6627).run.eventDay);
    await page.waitForTimeout(300);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('#sheet [data-menu="jobs"]')?.click());
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${directory}/jobs-noticeboard.png` });
    report.text = (await page.locator("#sheet").innerText()).replace(/\s+/g, " ");
  }


  if (stage === "rest") {
    report.day = await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.setSeed(6627).run.eventDay);
    await page.waitForTimeout(300);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('#sheet [data-menu="jobs"]')?.click());
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${directory}/jobs-noticeboard.png` });
    report.text = (await page.locator("#sheet").innerText()).replace(/\s+/g, " ");
    await page.evaluate(() => document.querySelector('#sheet [data-menu="close"]')?.click());
    await page.waitForTimeout(200);
    report.walk = await page.evaluate(() => {
      const api = window.__OHMYGAME_PLAYTEST__;
      const samples = [];
      let last = api.snapshot().students ?? [];
      for (let i = 0; i < 20; i++) {
        api.step(150);
        const now = api.snapshot().students ?? [];
        samples.push({
          maxSpeedJump: Math.max(...now.map((s, index) => Math.abs(s.speed - (last[index]?.speed ?? s.speed)))),
          moving: now.filter(s => s.speed > .2).length,
          averageSpeed: Number((now.reduce((sum, s) => sum + s.speed, 0) / Math.max(1, now.length)).toFixed(2)),
          withPath: now.filter(s => s.path > 0).length,
        });
        last = now;
      }
      const snap = api.snapshot();
      return {
        maxSpeedJump: Number(Math.max(...samples.map(s => s.maxSpeedJump)).toFixed(3)),
        averageMoving: Number((samples.reduce((sum, s) => sum + s.moving, 0) / samples.length).toFixed(1)),
        averageSpeed: samples.at(-1).averageSpeed, withPath: samples.at(-1).withPath,
        crowd: snap.crowdLOD, fps: snap.fps,
      };
    });
    await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.step(1500));
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${directory}/crowd-walk.png` });
    report.summary = await page.evaluate(() => {
      const api = window.__OHMYGAME_PLAYTEST__;
      api.jumpTo(959.5);
      for (let i = 0; i < 5; i++) { const snap = api.step(4000); if (snap.panel === "done") break; }
      return { panel: api.snapshot().panel, text: (document.querySelector("#sheet")?.innerText ?? "").replace(/\s+/g, " ") };
    });
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${directory}/summary.png` });
  }

  if (stage === "crowd") {
    await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.setSeed(6627));
    report.walk = await page.evaluate(() => {
      const api = window.__OHMYGAME_PLAYTEST__;
      const samples = [];
      let last = api.snapshot().students ?? [];
      for (let i = 0; i < 20; i++) {
        api.step(150);
        const now = api.snapshot().students ?? [];
        samples.push({
          maxSpeedJump: Math.max(...now.map((s, index) => Math.abs(s.speed - (last[index]?.speed ?? s.speed)))),
          moving: now.filter(s => s.speed > .2).length,
          averageSpeed: Number((now.reduce((sum, s) => sum + s.speed, 0) / Math.max(1, now.length)).toFixed(2)),
          withPath: now.filter(s => s.path > 0).length,
        });
        last = now;
      }
      const snap = api.snapshot();
      return {
        maxSpeedJump: Number(Math.max(...samples.map(s => s.maxSpeedJump)).toFixed(3)),
        averageMoving: Number((samples.reduce((sum, s) => sum + s.moving, 0) / samples.length).toFixed(1)),
        averageSpeed: samples.at(-1).averageSpeed, withPath: samples.at(-1).withPath,
        crowd: snap.crowdLOD, fps: snap.fps,
      };
    });
    await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.step(1500));
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${directory}/crowd-walk.png` });
  }

  if (stage === "summary") {
    await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.setSeed(6627));
    report.summary = await page.evaluate(() => {
      const api = window.__OHMYGAME_PLAYTEST__;
      api.jumpTo(959.5);
      for (let i = 0; i < 5; i++) { const snap = api.step(4000); if (snap.panel === "done") break; }
      return { panel: api.snapshot().panel, text: (document.querySelector("#sheet")?.innerText ?? "").replace(/\s+/g, " ") };
    });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${directory}/summary.png` });
  }
} catch (error) {
  report.failure = String(error).slice(0, 400);
}

report.errors = errors.slice(0, 8);
writeFileSync(`/tmp/phase8-${stage}.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
await browser.close();
