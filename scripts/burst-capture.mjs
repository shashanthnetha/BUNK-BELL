import { chromium } from "@playwright/test";
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--enable-webgl"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
try {
  await page.goto(`http://localhost:5173/?playtest&renderer=webgl&manual&shot=lost-page`);
  await page.waitForFunction(() => window.__OHMYGAME_PLAYTEST__?.snapshot().ready, null, { timeout: 120000 });
  // Step in small chunks so we land inside the sparkle burst window (~1s life).
  for (let i = 0; i < 20; i++) {
    await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.step(3));
    const s = await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.snapshot());
    if (s.coins > 20) { await page.screenshot({ path: "/downloads/aaa-shots/after/pages-pickup-burst.png" }); console.log("burst caught at chunk", i, "coins", s.coins); break; }
  }
} finally { await browser.close(); }
