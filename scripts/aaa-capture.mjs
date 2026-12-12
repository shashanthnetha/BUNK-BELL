import { chromium } from "@playwright/test";

// Usage: OUT_DIR=shots VIEWS=facade,courtyard node scripts/aaa-capture.mjs
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--enable-webgl"] });
const origin = process.env.BUNK_TEST_URL ?? "http://localhost:5173";
const directory = process.env.OUT_DIR ?? "/downloads/aaa-shots";
const views = (process.env.VIEWS ?? "facade,courtyard,canteen,library,character,world-crowd,overview").split(",");
const includeMenu = process.env.MENU !== "0";
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", e => errors.push(String(e).slice(0, 300)));
page.on("console", m => { if (m.type() === "error") errors.push(m.text().slice(0, 300)); });
const capture = n => page.screenshot({ path: `${directory}/${n}.png` });
async function visit(params) {
  await page.goto(`${origin}/?playtest&renderer=webgl&${params}`);
  await page.waitForFunction(() => window.__OHMYGAME_PLAYTEST__?.snapshot().ready, null, { timeout: 120000 });
  await page.waitForTimeout(600);
}
try {
  if (includeMenu) { await visit(""); await capture("main-menu"); }
  for (const v of views) {
    const raw = v.includes("=");
    await visit(raw ? v : "manual&shot=" + v);
    await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.step(450));
    await page.waitForTimeout(200);
    await capture(raw ? v.replace(/[^a-z0-9]+/g, "-") : v);
    console.log("captured", v);
  }
  console.log(JSON.stringify({ errors }));
  if (errors.length) process.exitCode = 1;
} finally {
  await browser.close();
}

