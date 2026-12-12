import { chromium } from "@playwright/test";
// Usage: node scripts/phase4-capture.mjs  (expects vite on :5173)
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--enable-webgl"] });
const origin = process.env.BUNK_TEST_URL ?? "http://localhost:5173";
const directory = process.env.OUT_DIR ?? "/downloads/aaa-shots/after";
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", e => errors.push(String(e).slice(0, 300)));
page.on("console", m => { if (m.type() === "error") errors.push(m.text().slice(0, 300)); });
const capture = n => page.screenshot({ path: `${directory}/${n}.png` });
async function visit(params) {
  await page.goto(`${origin}/?playtest&renderer=webgl&${params}`);
  await page.waitForFunction(() => window.__OHMYGAME_PLAYTEST__?.snapshot().ready, null, { timeout: 120000 });
  await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.step(400));
  await page.waitForTimeout(250);
}
const which = process.env.SHOTS ?? "sky";
try {
  if (which === "sky") {
    await visit("manual&shot=sky&clock=552");
    await capture("phase4-sky-morning"); console.log("captured sky morning");
    await visit("manual&shot=sky&clock=938");
    await capture("phase4-sky-evening"); console.log("captured sky evening");
  } else if (which === "facade") {
    await visit("manual&shot=facade&clock=938");
    await capture("phase4-facade-evening"); console.log("captured facade evening");
  } else if (which === "decoy") {
    await visit("manual&shot=cue-front");
    // Toss the paper ball toward the cued guard, let it land, let the guard react.
    await page.keyboard.press("KeyF");
    await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.step(700));
    const mid = await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.snapshot());
    await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.step(2500));
    await page.waitForTimeout(250);
    await capture("phase4-decoy");
    const s = await page.evaluate(() => window.__OHMYGAME_PLAYTEST__.snapshot());
    console.log("stimulus", JSON.stringify(s.stimulus));
    console.log("agents", JSON.stringify(s.agents.map(a => ({ state: a.state, suspicion: Math.round(a.suspicion), sense: a.sense }))));
    console.log("minute", s.run.minute, "lastDistraction", s.run.lastDistraction);
  }
  console.log(JSON.stringify({ errors }));
  if (errors.length) process.exitCode = 1;
} finally {
  await browser.close();
}
