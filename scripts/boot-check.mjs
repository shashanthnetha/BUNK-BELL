// Boot resilience evidence: the normal path, a browser that refuses the first
// two 3D context requests, and one that refuses every request.
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const origin = process.env.BUNK_TEST_URL ?? "http://localhost:5173";
const directory = process.env.BUNK_SCREENSHOTS ?? "/downloads/phase8";
mkdirSync(directory, { recursive: true });
const browser = await chromium.launch({ channel: process.env.BUNK_BROWSER_CHANNEL ?? "chrome",
  args: ["--enable-webgl", "--enable-unsafe-swiftshader"] });
const report = {};

async function run(name, fail) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  const errors = [];
  page.on("pageerror", e => errors.push(String(e).slice(0, 200)));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
  if (fail) await page.addInitScript(limit => {
    const original = HTMLCanvasElement.prototype.getContext;
    let seen = 0;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      if (String(type).startsWith("webgl")) {
        seen += 1;
        if (limit === "all" || seen <= limit) return null;
      }
      return original.call(this, type, ...rest);
    };
  }, fail);
  const started = Date.now();
  const safe = async fn => { try { return await fn(); } catch { return null; } };
  await page.goto(new URL("/?playtest&renderer=webgl&perf", origin).href, { waitUntil: "domcontentloaded", timeout: 90000 });
  let state = { name };
  try {
    await page.waitForFunction(() => {
      const api = window.__OHMYGAME_PLAYTEST__;
      return api?.snapshot().ready && api.snapshot().panel === "start";
    }, { timeout: 30000 });
    state.ready = true;
  } catch { state.ready = false; }
  state.ms = Date.now() - started;
  await page.waitForTimeout(500);
  state.sheet = ((await safe(() => page.locator("#sheet").innerText())) ?? "").replace(/\s+/g, " ").slice(0, 220);
  state.toast = await safe(() => page.evaluate(() => document.querySelector("#toast")?.textContent ?? null));
  state.buttons = await safe(() => page.evaluate(() => [...document.querySelectorAll("#sheet button")].map(b => b.textContent?.trim())));
  state.hardwareScaling = await safe(() => page.evaluate(() => window.__OHMYGAME_SCENE__?.getEngine?.().getHardwareScalingLevel() ?? null));
  state.shadows = await safe(() => page.evaluate(() => window.__OHMYGAME_SCENE__?.shadowsEnabled ?? null));
  state.renderPath = await safe(() => page.evaluate(() => window.__OHMYGAME_PLAYTEST__?.snapshot().renderPath ?? null));
  state.perfLine = await safe(() => page.evaluate(() => document.querySelector("#perf")?.textContent ?? null));
  state.errors = errors.slice(0, 4);
  await safe(() => page.screenshot({ path: `${directory}/boot-${name}.png` }));
  report[name] = state;
  await page.close();
}

const which = (process.env.BUNK_BOOT ?? "normal,retry,dead").split(",");
for (const name of which) await run(name, name === "retry" ? 2 : name === "dead" ? "all" : 0);
console.log(JSON.stringify(report, null, 1));
await browser.close();
