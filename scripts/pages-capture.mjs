import { chromium } from "@playwright/test";

// Captures Lost Pages phase-3 proof: HUD chip + minimap dots after a pickup,
// then the campus map screen with the pages atlas layer.
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--enable-webgl"] });
const origin = process.env.BUNK_TEST_URL ?? "http://localhost:5173";
const directory = process.env.OUT_DIR ?? "/downloads/aaa-shots/after";
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", e => errors.push(String(e).slice(0, 300)));
page.on("console", m => { if (m.type() === "error") errors.push(m.text().slice(0, 300)); });
const capture = n => page.screenshot({ path: `${directory}/${n}.png` });
try {
  await page.goto(`${origin}/?playtest&renderer=webgl&manual&shot=lost-page`);
  await page.waitForFunction(() => window.__OHMYGAME_PLAYTEST__?.snapshot().ready, null, { timeout: 120000 });
  // Run the sim long enough to auto-grab the page we spawn next to.
  await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.step(600));
  await page.waitForTimeout(300);
  const snap = await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.snapshot());
  console.log("snapshot", JSON.stringify({ coins: snap.coins }));
  await capture("pages-hud-minimap");
  // Open the campus map overlay.
  await page.click('.map-title[data-menu="map"]');
  await page.waitForSelector('[data-atlas-layer="pages"]', { timeout: 10000 });
  await page.waitForTimeout(300);
  await capture("pages-atlas-map");
  console.log(JSON.stringify({ errors }));
  if (errors.length) process.exitCode = 1;
} finally {
  await browser.close();
}
