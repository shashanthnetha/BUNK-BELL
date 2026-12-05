import { expect, test, type Page } from "@playwright/test";
import type { Run } from "../../src/rules.ts";

type Snapshot={ready:boolean;panel:string|null; run:Run; danger:number; crowdNear:number; crowdAtCanteen:number; pulseModels:number; backend:string; fps:number; worstFrameMs:number; activeFaces:number; agents:{p:{x:number;z:number};state:string}[]};
type Bridge={snapshot():Snapshot;step(ms:number):Snapshot};
declare global {interface Window {__OHMYGAME_PLAYTEST__:Bridge}}
const get=(page:Page)=>page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.snapshot());
const tick=(page:Page,milliseconds:number)=>page.evaluate(ms=>window.__OHMYGAME_PLAYTEST__.step(ms),milliseconds);
async function openShift(page:Page) {
  await page.goto("/?playtest&manual&renderer=webgl");
  await page.getByRole("button",{name:"Express shift 8 min"}).click();
  return get(page);
}
async function walkAxis(page:Page,axis:"x"|"z",target:number,interruptAtCatch?:number) {
  for(let attempt=0;attempt<10;attempt++){
    const state=(await get(page)).run;
    if(interruptAtCatch!==undefined && state.catches!==interruptAtCatch)return false;
    const value=state.player[axis];
    if(Math.abs(target-value)<.41)return true;
    const positive=target>value;
    const heading=state.heading;
    const reversed=Math.cos(heading)<0;
    const direction=positive!==reversed;
    const key=axis==="x"?(direction?"d":"a"):(direction?"w":"s");
    await page.keyboard.down(key);
    await tick(page,Math.max(65,Math.min(2500,Math.abs(target-value)*285)));
    await page.keyboard.up(key);
  }
  if(interruptAtCatch!==undefined && (await get(page)).run.catches!==interruptAtCatch)return false;
  expect(Math.abs((await get(page)).run.player[axis]-target),`coordinate ${axis} near ${target}`).toBeLessThan(0.85);
  return true;
}
async function capture(page:Page,name:string) {
  const directory=process.env.BUNK_SCREENSHOTS;
  if(directory)await page.screenshot({path:`${directory}/${name}.png`});
}

test("opens a live campus, completes a job, earns Pulse, buys and uses a boost, and restores the run",async({page})=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  const start=await openShift(page);
  expect(start.agents).toHaveLength(3);
  expect(start.pulseModels).toBe(2);
  await expect(page.getByText("COURTYARD",{exact:true})).toBeVisible();
  await tick(page,450);
  await capture(page,"main-facade");
  await expect(page).toHaveScreenshot("facade.png",{maxDiffPixelRatio:.04,mask:[page.locator("#caption")]});
  await walkAxis(page,"x",11);
  await walkAxis(page,"z",-6);
  await page.keyboard.press("e");
  expect((await get(page)).run.nodes[0].stock).toBe(0);
  expect((await get(page)).run.coins).toBeGreaterThan(20);
  await walkAxis(page,"x",-16.4);
  await walkAxis(page,"z",0);
  await page.keyboard.press("e");
  expect((await get(page)).run.quest[1]).toBe(1);
  await walkAxis(page,"z",6);
  await walkAxis(page,"x",-20);
  await page.keyboard.press("e");
  expect((await get(page)).run.quest[1]).toBe(2);
  await walkAxis(page,"z",8.25);
  await walkAxis(page,"x",-22.6);
  await page.keyboard.press("e");
  await expect(page.getByRole("heading",{name:"Chai counter"})).toBeVisible();
  await page.getByRole("button",{name:/Chai Rush/}).click();
  await page.getByRole("button",{name:"Back to campus"}).click();
  await page.keyboard.press("q");
  expect((await get(page)).run.effect?.id).toBe("chai");
  await capture(page,"chai-kiosk");
  await page.keyboard.press("c");
  const beforeDelivery=(await get(page)).run.catches;
  const campusRoute=[["x",-16.3],["z",18],["x",-1.8],["z",26.2],["x",12.7]] as const;
  for(const [axis,target] of campusRoute) {
    if(!await walkAxis(page,axis,target,beforeDelivery)) break;
  }
  if((await get(page)).run.catches!==beforeDelivery) {
    await page.keyboard.press("c");
    await walkAxis(page,"z",26.2);
    await walkAxis(page,"x",12.7);
  }
  await page.keyboard.press("e");
  const completed=(await get(page)).run;
  expect(completed.quest[1]).toBe(3);
  expect(completed.cred).toBe(10);
  await page.reload();
  await page.getByRole("button",{name:/Continue shift/}).click();
  const restored=(await get(page)).run;
  expect(restored.quest).toEqual(completed.quest);
  expect(restored.coins).toBe(completed.coins);
  expect(restored.player.x).toBeCloseTo(completed.player.x,1);
  await expect(page.locator("#area")).toHaveText("ACADEMIC");
  expect(errors).toEqual([]);
});

test("moves from classes into lunch and pauses on a narrow touch viewport",async({page,browser})=>{
  await openShift(page);
  await walkAxis(page,"x",-16.35);
  await walkAxis(page,"z",8);
  const morning=await get(page);
  for(let i=0;i<6;i++) {
    const minute=(await get(page)).run.minute;
    if(minute>=780)break;
    await tick(page,Math.min(53000,(783-minute)*480000/410));
  }
  await expect(page.locator("#phase")).toHaveText("LUNCH");
  expect((await get(page)).run.windows).toBeGreaterThanOrEqual(4);
  await tick(page,12000);
  const lunch=await get(page);
  expect(lunch.crowdAtCanteen).toBeGreaterThan(morning.crowdAtCanteen);
  // The early Canteen route should attract a guard. Verify recovery preserved the run.
  expect(lunch.run.catches).toBeGreaterThan(0);
  expect(lunch.panel).toBeNull();
  expect(lunch.run.bestHeat).toBeGreaterThanOrEqual(35);
  console.log(JSON.stringify({classCanteen:morning.crowdAtCanteen,lunchCanteen:lunch.crowdAtCanteen,catches:lunch.run.catches,backend:lunch.backend,triangles:lunch.activeFaces}));
  await capture(page,"confrontation-recovery");
  await walkAxis(page,"z",26.3);
  await walkAxis(page,"x",-1.7);
  await walkAxis(page,"z",17.9);
  await walkAxis(page,"x",-17.3);
  await walkAxis(page,"z",7.35);
  await page.mouse.move(680,480);
  await page.mouse.down();
  await page.mouse.move(1043,480,{steps:8});
  await page.mouse.up();
  await tick(page,300);
  await capture(page,"lunch-shift");
  for(let i=0;i<5 && (await get(page)).run.minute<960;i++)await tick(page,58000);
  await expect(page.getByRole("heading",{name:"Shift complete"})).toBeVisible();
  expect((await get(page)).run.windows).toBe(6);
  const mobile=await browser.newContext({viewport:{width:390,height:760},hasTouch:true,isMobile:true,baseURL:page.url()});
  try{
    const p=await mobile.newPage();
    await openShift(p);
    await expect(p.getByRole("button",{name:"Move forward"})).toBeVisible();
    await p.getByRole("button",{name:"Pause",exact:true}).click();
    await expect(p.getByRole("heading",{name:"Shift paused"})).toBeVisible();
    await p.getByRole("button",{name:"Resume shift"}).click();
    await tick(p,450);
    await capture(p,"touch-layout");
    await expect(p).toHaveScreenshot("touch.png",{maxDiffPixelRatio:.05,mask:[p.locator("#caption")]});
    expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  } finally { await mobile.close(); }
});

test("loads the production build and saves settings",async({page})=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto("/dist/index.html?renderer=webgl");
  await page.getByRole("button",{name:"Settings",exact:true}).click();
  await page.getByLabel("High contrast HUD").check();
  await page.getByText("Keyboard remapping",{exact:true}).click();
  await page.getByRole("button",{name:"Remap Forward"}).click();
  await page.keyboard.press("t");
  await expect(page.getByRole("button",{name:"Remap Forward"})).toHaveText("T");
  await page.getByRole("button",{name:"Back",exact:true}).click();
  await page.getByRole("button",{name:"Start shift 30 min"}).click();
  await expect(page.locator("#phase")).toHaveText("CLASS");
  expect(await page.evaluate(()=>document.body.classList.contains("contrast"))).toBe(true);
  await page.keyboard.down("t");
  await page.waitForTimeout(400);
  await page.keyboard.up("t");
  await page.reload();
  await page.getByRole("button",{name:/Continue shift/}).click();
  expect(await page.evaluate(()=>document.body.classList.contains("contrast"))).toBe(true);
  const save=await page.evaluate(()=>JSON.parse(localStorage.getItem("bunk-bell.run.v1")??"{}"));
  expect(save.player.z).toBeGreaterThan(-14);
  expect(errors).toEqual([]);
});

test("frames the entrance and sports court through normal camera and movement controls",async({page})=>{
  await openShift(page);
  await walkAxis(page,"z",-18.2);
  await page.mouse.move(260,450);
  await page.mouse.down();
  await page.mouse.move(1045,450,{steps:14});
  await page.mouse.up();
  const turned=await tick(page,500);
  expect(Math.abs(turned.run.heading)).toBeGreaterThan(2.8);
  await capture(page,"entry-gate");
  await page.keyboard.press("Escape");
  await page.getByRole("button",{name:"Save and return to title"}).click();
  await page.getByRole("button",{name:"Express shift 8 min"}).click();
  await walkAxis(page,"x",21.5);
  await walkAxis(page,"z",-4.8);
  await expect(page.locator("#area")).toHaveText("SPORTS");
  await capture(page,"sports-court");
});

test("changes shoulder, blends into locomotion, and maps the new inner court",async({page})=>{
  await openShift(page);
  await tick(page,400);
  const first=await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.snapshot() as Snapshot & {camera:{x:number;shoulder:number}});
  await page.keyboard.press("v");
  await tick(page,200);
  const second=await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.snapshot() as Snapshot & {camera:{x:number;shoulder:number}});
  expect(second.camera.shoulder).toBe(-first.camera.shoulder);
  expect(second.camera.x).toBeLessThan(first.camera.x);
  await page.keyboard.down("w");
  await tick(page,450);
  const moving=await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.snapshot() as Snapshot & {animation:string});
  expect(moving.animation).toBe("jog");
  expect(moving.run.player.z).toBeGreaterThan(first.run.player.z+1);
  await page.keyboard.up("w");
  await tick(page,260);
  expect(await page.evaluate(()=>(window.__OHMYGAME_PLAYTEST__.snapshot() as Snapshot & {animation:string}).animation)).toBe("idle");
  await page.keyboard.press("m");
  await expect(page.locator("#map-box")).toBeHidden();
  await page.keyboard.press("m");
  await expect(page.locator("#map-box")).toBeVisible();

  await page.goto("/?playtest&manual&renderer=webgl&shot=courtyard");
  await expect(page.locator("#area")).toHaveText("INNER COURT");
  await page.goto("/?playtest&manual&renderer=webgl&shot=library");
  await expect(page.locator("#area")).toHaveText("LIBRARY");
});
