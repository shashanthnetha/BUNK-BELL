import { expect, test, type Page } from "@playwright/test";
import { createRun, type Run } from "../../src/rules.ts";
import { fest } from '../../src/tech-fest.ts';

type Snapshot={jump:{phase:string;feet:number;vy:number;supported:boolean;bumps:number};ready:boolean;hero:boolean;productionStage:boolean;roster:number;rosterBodies:number;wardrobeCombinations:number;crowdLOD:{near:number;mid:number;far:number};awareness:{id:string;mode:string;screen:boolean;x:number;y:number}[];panel:string|null; run:Run; danger:number; crowdNear:number; crowdAtCanteen:number; pulseModels:number; backend:string; fps:number; worstFrameMs:number; activeFaces:number; agents:{p:{x:number;z:number};state:string}[]};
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

test('remaps jump, restores the prompt, and resolves air input and ceiling contact',async({page})=>{
  await page.goto('/?playtest&manual&renderer=webgl');
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  await page.locator('summary').click();
  await page.getByRole('button',{name:'Remap Jump'}).click();
  await page.keyboard.press('j');
  await page.getByRole('button',{name:'Back',exact:true}).click();
  await expect(page.locator('.controls')).toContainText('J Jump');
  await page.reload();
  await expect(page.locator('.controls')).toContainText('J Jump');
  await page.getByRole('button',{name:'Express shift 8 min'}).click();
  await page.keyboard.press('Space');assertState(await tick(page,180),'GROUNDED');
  await page.keyboard.press('j');const rising=await tick(page,220);
  expect(rising.jump.vy).toBeGreaterThan(0);assertState(rising,'AIRBORNE');
  await page.keyboard.press('j');expect((await tick(page,100)).jump.vy).toBeLessThan(rising.jump.vy);
  assertState(await tick(page,1200),'GROUNDED');
  await walkAxis(page,'x',-1.95);await walkAxis(page,'z',8.25);await walkAxis(page,'x',-5.8);
  await walkAxis(page,'z',17.7);await walkAxis(page,'x',-1.6);await walkAxis(page,'z',25.6);
  const inside=(await get(page)).jump.bumps;
  await page.keyboard.press('j');
  const after=await tick(page,1500);expect(after.jump.bumps).toBeGreaterThan(inside);assertState(after,'GROUNDED');
  function assertState(s:Snapshot,phase:string){expect(s.jump.phase).toBe(phase);}
});

test('muted play remains usable when the audio context cannot resume',async({page})=>{
  await page.addInitScript(()=>{
    const Native=window.AudioContext;
    window.AudioContext=class extends Native { resume(){return Promise.reject(new Error('fixture: autoplay denied'));} };
    localStorage.setItem('bunk-bell.settings.v1',JSON.stringify({master:0,music:0,effects:0,ambience:0}));
  });
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await openShift(page);await page.keyboard.press('Space');expect((await tick(page,200)).jump.supported).toBe(false);
  await tick(page,1200);await walkAxis(page,'z',-11);expect(errors).toEqual([]);
});

test("loads the production showcase and preserves legacy outfit indices",async({page})=>{
  const start=await openShift(page);
  expect(start.hero).toBe(true);
  expect(start.productionStage).toBe(true);
  expect(start.rosterBodies).toBe(6);
  expect(start.roster).toBe(22);
  expect(start.wardrobeCombinations).toBeGreaterThanOrEqual(12);
  expect(start.crowdLOD.near).toBeGreaterThan(0);
  expect(start.crowdLOD.mid).toBeGreaterThan(0);
  expect(start.crowdLOD.far).toBeGreaterThan(0);
  await page.evaluate(()=>localStorage.setItem('bunk-bell.settings.v1',JSON.stringify({outfit:0})));
  await page.reload();
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  const outfit=page.locator('[data-setting="outfit"]');
  await expect(outfit).toHaveValue('0');
  await expect(outfit.locator('option:checked')).toHaveText('Classic teal / plum');
  expect((await get(page)).hero).toBe(false);
  await outfit.selectOption('8');
  expect((await get(page)).hero).toBe(true);
});

test('renders separate near and behind-camera DC cues from live perception',async({page})=>{
  await page.goto('/?playtest&manual&renderer=webgl&shot=cue-multiple');
  await page.waitForFunction(()=>window.__OHMYGAME_PLAYTEST__?.snapshot().ready);
  const view=await tick(page,2800);
  expect(view.awareness).toHaveLength(2);
  expect(view.awareness.map(a=>a.screen).sort()).toEqual([false,true]);
  expect(view.awareness.every(a=>a.mode==='SIGHT')).toBe(true);
  await expect(page.locator('.dc-signal[data-edge="true"] .dc-chip:visible')).toHaveCount(1);
  await expect(page.locator('.dc-signal[data-edge="false"] .dc-chip:visible')).toHaveCount(1);
});

test('guides toward a tracked job behind the academic wall without highlighting it',async({page})=>{
  await page.goto('/?playtest&manual&renderer=webgl&shot=quest-start');
  await expect(page.locator('.world-job[data-state="AVAILABLE"]:visible').first()).toBeVisible();
  await page.keyboard.press('e');
  const bearing=page.locator('.world-job[data-state="TRACKED"][data-direction="true"]:visible');
  await expect(bearing).toHaveAttribute('aria-label',/^Find HDMI adapter · \d+ metres$/);
  await expect(bearing).toHaveText(/^\d+ m$/);
  await expect(page.locator('#objective')).toHaveText('Find HDMI adapter');
  await expect(page.locator('.world-job[data-state="TRACKED"][data-near="true"]:visible')).toHaveCount(0);
  await page.keyboard.press('m');
  await expect(page.getByRole('dialog',{name:'Campus map'})).toContainText('Tracked · Find HDMI adapter');
});

test('walks the Tech Fest fast route, delivers both props and restores the result',async({page})=>{
  const initial=createRun(13571,'standard');
  initial.minute=fest.opens;initial.player={...fest.serviceAdapter};initial.lastAnchor=initial.player;
  initial.graceUntil=120;
  await page.goto('/?playtest&manual&renderer=webgl');
  await page.evaluate(run=>localStorage.setItem('bunk-bell.run.v1.test',JSON.stringify(run)),initial);
  await page.reload();
  await page.getByRole('button',{name:/Continue shift/}).click();
  await page.keyboard.press('Tab');
  const fast=page.getByRole('button',{name:/Fast · noisy service ramp/});
  await expect(fast).toContainText('due 14:00');
  await fast.click();
  await tick(page,100);
  await expect(page.locator('#objective')).toHaveText(/Collect pre-staged adapter.*Due 14:00/);
  await page.keyboard.press('e');
  expect((await get(page)).run.fest?.cargo).toBe('adapter');
  const walk=async(...waypoints:['x'|'z',number][])=>{
    for(const [axis,coordinate] of waypoints){await walkAxis(page,axis,coordinate);await tick(page,200);}
  };
  await walk(['z',39.5]);
  expect((await get(page)).run.fest?.shortcut).toBe(true);
  await walk(['x',30],['z',62.9]);
  await page.keyboard.press('e');expect((await get(page)).run.fest?.delivered).toBe(1);
  await walk(['z',40.9],['x',26],['z',47.35],['x',23.35]);
  await page.keyboard.press('e');expect((await get(page)).run.fest?.cargo).toBe('poster');
  await walk(['x',26],['z',40.9],['x',30],['z',62.9]);
  await page.keyboard.press('e');
  expect((await get(page)).run.fest?.result).toBe('full');
  await page.reload();await page.getByRole('button',{name:/Continue shift/}).click();
  expect((await get(page)).run.techRep).toBe(2);
});

test('shows the late Express route deadline and restores it after accepting in Jobs',async({page})=>{
  const initial=createRun(13571,'express');initial.minute=809;
  await page.goto('/?playtest&manual&renderer=webgl');
  await page.evaluate(run=>localStorage.setItem('bunk-bell.run.v1.test',JSON.stringify(run)),initial);
  await page.reload();
  await page.getByRole('button',{name:/Continue shift/}).click();
  await page.keyboard.press('Tab');
  const volunteer=page.getByRole('button',{name:/Volunteer · lower attention/});
  await expect(volunteer).toContainText('due 15:40');
  await volunteer.click();
  await page.reload();
  await page.getByRole('button',{name:/Continue shift/}).click();
  await page.keyboard.press('Tab');
  await expect(page.locator('.fest-card')).toContainText('Due 15:40');
  expect((await get(page)).run.fest).toMatchObject({route:'volunteer',deadline:940,result:'active',delivered:0});
});

test("opens a live campus, completes a job, earns Pulse, buys and uses a boost, and restores the run",async({page})=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  const start=await openShift(page);
  expect(start.agents).toHaveLength(3);
  expect(start.pulseModels).toBe(2);
  await expect(page.getByText("COURTYARD",{exact:true})).toBeVisible();
  await tick(page,450);
  await capture(page,"main-facade");
  await expect(page).toHaveScreenshot("facade.png",{timeout:25000,maxDiffPixelRatio:.04,mask:[page.locator("#caption")]});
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
  // Lunch is now a physical walk from class, not a fast reassignment beside the kiosk.
  for(let i=0;i<4 && (await get(page)).run.minute<815;i++)await tick(page,10000);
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
    await expect(p).toHaveScreenshot("touch.png",{timeout:25000,maxDiffPixelRatio:.05,mask:[p.locator("#caption")]});
    expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  } finally { await mobile.close(); }
});

test('the same students leave lecture in waves, queue, and return after lunch',async({page})=>{
  await page.goto('/?playtest&perf&manual&shot=lunch-queue&renderer=webgl');
  await page.waitForFunction(()=>window.__OHMYGAME_PLAYTEST__?.snapshot().ready);
  type Student={p:{x:number;z:number};activity?:string;reservation?:string;speed:number};
  const read=()=>page.evaluate(()=>window.__OHMYGAME_PLAYTEST__!.snapshot()) as Promise<{students:Student[];run:{minute:number};crowdAtCanteen:number}>;
  const reach=async(minute:number)=>{
    let current=await read();
    while(current.run.minute<minute-0.035){
      await tick(page,Math.min(40000,(minute-current.run.minute)*480000/410));
      current=await read();
    }
    return current;
  };
  const study=await reach(620);
  expect(study.students.filter(n=>n.activity==='lecture'&&n.speed<.15)).toHaveLength(12);
  const release=await reach(783);
  expect(release.students.some(n=>n.activity==='lecture')).toBe(true);
  expect(release.students.some(n=>n.activity==='queue')).toBe(true);
  expect(release.crowdAtCanteen).toBe(0);
  const service=await reach(811);
  expect(service.crowdAtCanteen).toBeGreaterThanOrEqual(4);
  const slots=service.students.map(n=>n.reservation);
  expect(new Set(slots).size).toBe(slots.length);
  const returnWave=await reach(845);
  expect(returnWave.students.some(n=>n.activity==='wait')).toBe(true);
  expect(returnWave.students.some(n=>n.activity==='canteen'||n.activity==='queue')).toBe(true);
  const afternoon=await reach(895);
  expect(afternoon.students.filter(n=>n.activity==='lecture'&&n.speed<.15)).toHaveLength(12);
  expect(afternoon.crowdAtCanteen).toBe(0);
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
  await walkAxis(page,"x",20); // Enter beside the new basketball post.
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
  const beforeMap=(await get(page)).run;
  await page.keyboard.press("m");
  const map=page.getByRole("dialog",{name:"Campus map"});
  await expect(map).toBeVisible();
  await expect(map.locator('svg')).toContainText('North Lawn');
  await expect(map.locator('svg')).toContainText('South Lawn');
  await expect(map.locator('svg')).toContainText('Public entry');
  await expect(map.locator('[data-landmark="BLOCK_1"] polygon')).toBeVisible();
  await expect(map.locator('[data-landmark="BLOCK_2"] polygon')).toBeVisible();
  const mapWidth=(await map.locator('svg').boundingBox())!.width;
  expect(mapWidth).toBeGreaterThan(600);
  await map.getByRole('button',{name:'Zoom in'}).click();
  expect((await map.locator('svg').boundingBox())!.width).toBeGreaterThan(mapWidth);
  await expect(map.locator('#atlas-zoom')).toHaveText('125%');
  await map.getByRole('checkbox',{name:'Jobs'}).uncheck();
  await expect(map.locator('[data-atlas-layer="jobs"]')).toBeHidden();
  await map.getByRole('checkbox',{name:'Jobs'}).check();
  await expect(map.locator('[data-atlas-layer="jobs"] [data-job-state="AVAILABLE"]').first()).toBeVisible();
  expect((await tick(page,400)).run.elapsed).toBe(beforeMap.elapsed);
  await capture(page,"campus-map");
  await page.keyboard.press("m");
  await expect(map).toBeHidden();
  await page.getByRole("button",{name:"Open campus map"}).click();
  await expect(map).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(map).toBeHidden();
  await expect(page.locator("#game")).toBeFocused();
  await page.setViewportSize({width:390,height:620});
  await page.getByRole("button",{name:"Open campus map"}).click();
  await expect(map).toBeVisible();
  expect(await map.locator(".atlas-scroll").evaluate(el=>el.scrollWidth>el.clientWidth)).toBe(true);
  await page.keyboard.press("Tab");
  await expect(map.locator(".atlas-scroll")).toBeFocused();
  await capture(page,"campus-map-narrow");
  await page.getByRole("button",{name:"Close campus map"}).click();
  await expect(map).toBeHidden();

  await page.goto("/?playtest&manual&renderer=webgl&shot=courtyard");
  await expect(page.locator("#area")).toHaveText("INNER COURT");
  await page.goto("/?playtest&manual&renderer=webgl&shot=library");
  await expect(page.locator("#area")).toHaveText("LIBRARY");
});

test("continues drag look and releases touch movement when capture is rejected",async({page})=>{
  const errors:string[]=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.addInitScript(()=>{
    HTMLElement.prototype.setPointerCapture=function(){
      throw new DOMException("Pointer is no longer active","InvalidStateError");
    };
  });
  const start=await openShift(page);
  await page.mouse.move(630,470);
  await page.mouse.down();
  await page.mouse.move(905,490,{steps:5});
  await page.mouse.up();
  const turned=await tick(page,250);
  expect(Math.abs(turned.run.heading-start.run.heading)).toBeGreaterThan(.8);
  await page.mouse.move(1120,530);
  expect((await tick(page,250)).run.heading).toBeCloseTo(turned.run.heading);

  // The editor can deliver a button press without a corresponding native capture.
  await page.locator('[data-hold="forward"]').dispatchEvent("pointerdown",{
    pointerId:19,pointerType:"touch",button:0,buttons:1
  });
  const moving=await tick(page,330);
  expect(moving.run.distance).toBeGreaterThan(turned.run.distance+.5);
  await page.evaluate(()=>window.dispatchEvent(new PointerEvent("pointercancel",{pointerId:19})));
  const stopped=await tick(page,700);
  expect((await tick(page,450)).run.distance).toBeCloseTo(stopped.run.distance);
  expect(errors).toEqual([]);
});

test("renders the forecourt and blue glazing with the default renderer",async({page})=>{
  await page.goto("/?playtest&manual&shot=facade");
  await expect.poll(async()=>page.evaluate(()=>window.__OHMYGAME_PLAYTEST__?.snapshot().ready)).toBe(true);
  const png=await page.screenshot();
  const lighting=await page.evaluate(async data=>{
    const image=new Image();
    image.src="data:image/png;base64,"+data;
    await image.decode();
    const canvas=document.createElement("canvas");
    canvas.width=image.width;
    canvas.height=image.height;
    const context=canvas.getContext("2d")!;
    context.drawImage(image,0,0);
    function sample(x:number,y:number,width:number,height:number){
      const {data}=context.getImageData(x,y,width,height);
      const mean=[0,0,0];
      for(let i=0;i<data.length;i+=4){
        mean[0]+=data[i];
        mean[1]+=data[i+1];
        mean[2]+=data[i+2];
      }
      return mean.map(value=>value/(width*height));
    }
    return {paving:sample(790,585,220,170),glass:sample(744,169,50,89)};
  },png.toString("base64"));
  console.log("Default renderer and daylight samples", (await get(page)).backend, lighting);
  expect(lighting.paving.every(channel=>channel>65)).toBe(true);
  expect(lighting.glass[2]).toBeGreaterThan(66);
  expect(lighting.glass[2]-lighting.glass[0]).toBeGreaterThan(16);
});

test("walks from the rear ramp into the Commons, checks in, and preserves the bell limit",async({page})=>{
  const run=createRun(13571,"express");
  run.quest[1]=3;run.cred=10;run.heat=35;
  run.player={x:-21,z:32.2};run.lastAnchor={...run.player};
  await page.goto("/?playtest&manual&renderer=webgl");
  await page.evaluate(state=>localStorage.setItem("bunk-bell.run.v1.test",JSON.stringify(state)),run);
  await page.reload();
  await page.getByRole("button",{name:/Continue shift/}).click();
  await walkAxis(page,"z",50.4);
  await walkAxis(page,"x",-11.8);
  await walkAxis(page,"z",51.7);
  await expect(page.getByRole("button",{name:/Check in at Commons/})).toBeVisible();
  const before=await get(page);
  await page.keyboard.press("e");
  const after=await get(page);
  expect(after.run.heat).toBeCloseTo(before.run.heat-8,4);
  expect(after.run.quest[1]).toBe(3);
  await tick(page,250);
  await expect(page.locator("#heat")).toContainText("Heat 26");
  await capture(page,"check-in");
  await page.reload();
  await page.getByRole("button",{name:/Continue shift/}).click();
  await tick(page,200);
  await expect(page.getByRole("button",{name:/Available after the next bell/})).toBeVisible();
  await page.keyboard.press("e");
  expect((await get(page)).run.commonsWindow).toBe(after.run.commonsWindow);
  expect((await get(page)).run.heat).toBeGreaterThan(after.run.heat-1);
});
