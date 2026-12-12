import { chromium } from "@playwright/test";
// Phase 5 captures: gradient sky dome, soft cloud banks, atmosphere at two clocks.
// Usage: node scripts/phase5-capture.mjs   (expects vite on :5173)
//   SHOT=sky-morning|sky-evening|facade|clouds OUT_DIR=/downloads/shots
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--enable-webgl"] });
const origin = process.env.BUNK_TEST_URL ?? "http://localhost:5173";
const directory = process.env.OUT_DIR ?? "/downloads/shots";
const errors = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on("pageerror", e => errors.push(String(e).slice(0, 300)));
page.on("console", m => { if (m.type() === "error") errors.push(m.text().slice(0, 300)); });
const shots = {
  "sky-morning": { params: "manual&shot=sky&clock=552", name: "phase5-sky-morning" },
  "sky-evening": { params: "manual&shot=sky&clock=938", name: "phase5-sky-evening" },
  "facade": { params: "manual&shot=facade&clock=938", name: "phase5-facade-evening" },
  "courtyard": { params: "manual&shot=sky&clock=700", name: "phase5-courtyard-noon" },
};
const shot = shots[process.env.SHOT ?? "sky-morning"];
try {
  await page.goto(`${origin}/?playtest&renderer=webgl&${shot.params}`);
  await page.waitForFunction(() => window.__OHMYGAME_PLAYTEST__?.snapshot().ready, null, { timeout: 110000 });
  await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.step(120));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${directory}/${shot.name}.png` });
  const s = await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.snapshot());
  console.log(JSON.stringify({ captured: shot.name, meshes: s.meshes, backend: s.backend, fps: s.fps, errors }));
} finally {
  await browser.close();
}
if (errors.length) process.exitCode = 1;
