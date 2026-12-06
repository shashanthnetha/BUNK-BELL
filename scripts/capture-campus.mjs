import { chromium } from "@playwright/test";

const browser=await chromium.launch({channel:process.env.BUNK_BROWSER_CHANNEL??"chrome",
  args:["--enable-webgl","--enable-unsafe-swiftshader"]});
const origin=process.env.BUNK_TEST_URL??"http://localhost:5173";
const directory=process.env.BUNK_SCREENSHOTS??"docs/screenshots/phase-2";
const renderer=process.env.BUNK_RENDERER==='auto'?'':'renderer=webgl&';
const page=await browser.newPage({viewport:{width:1440,height:900}});
const pageErrors=[];
page.on("console",message=>{if(message.type()==="error")console.error(message.text().slice(0,400));});
page.on("pageerror",error=>pageErrors.push(String(error)));
const capture=name=>page.screenshot({path:`${directory}/${name}.png`});
const sample=()=>page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.snapshot());
async function visit(params){
  await page.goto(new URL("/?playtest&"+renderer+params,origin).href);
  await page.waitForFunction(()=>window.__OHMYGAME_PLAYTEST__?.snapshot().ready);
  await page.waitForTimeout(530);
}
try {
  await visit("");
  await capture("main-menu");
  for(const view of ["facade","entrance","courtyard","canteen","library","sports","character","overview"]){
    await visit("manual&shot="+view);
    await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.step(450));
    await page.waitForTimeout(150);
    await capture(view);
  }
  await visit("");
  await page.getByRole("button",{name:"Express shift 8 min"}).click();
  await page.keyboard.down("Shift");
  await page.keyboard.down("w");
  await page.waitForFunction(()=>window.__OHMYGAME_PLAYTEST__.snapshot().animation==="sprint");
  await page.waitForTimeout(155);
  await capture("movement");
  await page.keyboard.up("w");
  await page.keyboard.up("Shift");
  await visit("manual&shot=canteen");
  for(let attempt=0;attempt<7;attempt++){
    const minute=(await sample()).run.minute;
    if(minute>=796)break;
    await page.evaluate(ms=>window.__OHMYGAME_PLAYTEST__.step(ms),Math.min(57000,(798-minute)*480000/410));
  }
  await page.waitForTimeout(200);
  const lunch=await sample();
  if(lunch.run.minute<780||lunch.run.minute>=840)throw new Error("Lunch staging failed.");
  await capture("lunch-crowd");
  if(process.env.BUNK_PRODUCTION==='1'){
    await visit('manual&shot=library-entry');
    await capture('library-entry');
    await page.getByRole('button',{name:'Open campus map'}).click();
    await capture('campus-map');
  }
  console.log(JSON.stringify({lunchCanteen:lunch.crowdAtCanteen,renderer:lunch.backend,errors:pageErrors}));
  if(pageErrors.length)process.exitCode=1;
} finally {
  await browser.close();
}
