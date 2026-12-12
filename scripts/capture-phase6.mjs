import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const browser=await chromium.launch({channel:process.env.BUNK_BROWSER_CHANNEL??"chrome",
  args:["--enable-webgl","--enable-unsafe-swiftshader"]});
const origin=process.env.BUNK_TEST_URL??"http://localhost:5173";
const directory=process.env.BUNK_SCREENSHOTS??"docs/screenshots/phase-6";
mkdirSync(directory,{recursive:true});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const pageErrors=[];
page.on("console",message=>{if(message.type()==="error")console.error(message.text().slice(0,400));});
page.on("pageerror",error=>pageErrors.push(String(error)));
const capture=name=>page.screenshot({path:`${directory}/${name}.png`});
const sample=()=>page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.snapshot());
async function visit(params){
  await page.goto(new URL("/?playtest&renderer=webgl&"+params,origin).href);
  await page.waitForFunction(()=>window.__OHMYGAME_PLAYTEST__?.snapshot().ready);
  await page.waitForTimeout(530);
}
const report={};
try {
  await visit("manual&shot=systems-clip");
  await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.step(900));
  await page.waitForTimeout(220);
  await capture("cones-courtyard");
  report.patrol=await sample();

  await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.step(3600));
  await page.waitForTimeout(220);
  await capture("cones-alerted");
  report.alerted=await sample();

  await visit("manual&shot=cue-multiple");
  await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.step(2600));
  await page.waitForTimeout(220);
  await capture("cones-two-guards");

  // Real gameplay camera: walk the player toward the courtyard patroller.
  await visit("");
  await page.getByRole("button",{name:"Express shift 8 min"}).click();
  await page.keyboard.down("w");
  await page.waitForTimeout(1500);
  await page.keyboard.up("w");
  await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.step(4000));
  await page.waitForTimeout(220);
  await capture("cones-gameplay");
  report.gameplay=await sample();

  report.perception=report.alerted.perception;
  report.fps=report.alerted.fps;
  report.drawCalls=report.alerted.drawCalls;
  delete report.patrol;delete report.alerted;delete report.gameplay;
  console.log(JSON.stringify(report,null,1).slice(0,2400));
  if(pageErrors.length)console.log("PAGE ERRORS",JSON.stringify(pageErrors));
  if(pageErrors.length)process.exitCode=1;
} finally {
  await browser.close();
}
