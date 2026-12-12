import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const stage=process.argv[2]??"portrait";
const browser=await chromium.launch({channel:process.env.BUNK_BROWSER_CHANNEL??"chrome",
  args:["--enable-webgl","--enable-unsafe-swiftshader"]});
const origin=process.env.BUNK_TEST_URL??"http://localhost:5173";
const directory=process.env.BUNK_SCREENSHOTS??"/downloads/phase7";
mkdirSync(directory,{recursive:true});
const report={stage};
const errors=[];
const watch=(page,label)=>{
  page.on("console",m=>{if(m.type()==="error")errors.push(`${label}: ${m.text().slice(0,300)}`);});
  page.on("pageerror",e=>errors.push(`${label}: ${String(e).slice(0,300)}`));
};
const boxes=page=>page.evaluate(()=>{
  const box=sel=>{const el=document.querySelector(sel);if(!el||el.hidden)return null;const r=el.getBoundingClientRect();
    return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)};};
  return {dpad:box('#touch .dpad'),actions:box('#touch .touch-actions'),map:box('#map-box'),objective:box('.objective'),interaction:box('.interaction'),toast:box('#toast'),vw:innerWidth,vh:innerHeight,
    scrollWidth:document.documentElement.scrollWidth,input:document.body.dataset.input,layout:document.body.dataset.layout,
    touchDisplay:getComputedStyle(document.querySelector('#touch')).display};
});
const overlap=(a,b)=>!!(a&&b&&a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h);
const toDay=async page=>{
  await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.jumpTo(959.5));
  for(let i=0;i<4;i++){const s=await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.step(6000));if(s.panel==='done')break;}
  return page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.snapshot());
};

async function open(context,label,params=""){
  const page=await context.newPage();
  watch(page,label);
  await page.goto(new URL("/?playtest&renderer=webgl&"+params,origin).href);
  await page.waitForFunction(()=>window.__OHMYGAME_PLAYTEST__?.snapshot().ready,{timeout:60000});
  await page.waitForTimeout(300);
  return page;
}

try{
  if(stage==="phone"){
    const context=await browser.newContext({viewport:{width:390,height:760},hasTouch:true,isMobile:true,deviceScaleFactor:2});
    const page=await open(context,"phone");
    await page.screenshot({path:`${directory}/portrait-title.png`});
    await page.getByRole("button",{name:/Express shift/}).click();
    await page.waitForTimeout(500);
    await page.screenshot({path:`${directory}/portrait-play.png`});
    const b=await boxes(page);
    report.portrait={...b,overlaps:{mapDpad:overlap(b.map,b.dpad),interactionDpad:overlap(b.interaction,b.dpad),interactionActions:overlap(b.interaction,b.actions),mapActions:overlap(b.map,b.actions),objectiveDpad:overlap(b.objective,b.dpad)}};
    const done=await toDay(page);
    report.summaryPanel=done.panel;
    await page.waitForTimeout(400);
    await page.screenshot({path:`${directory}/portrait-summary.png`});
    report.summaryText=(await page.locator('#sheet').innerText()).slice(0,1200);
    report.progressSaved=await page.evaluate(()=>localStorage.getItem('bunk-bell.progress.v1.test'));
    report.summarySheet=await page.locator('#sheet').evaluate(el=>{const r=el.getBoundingClientRect();return {h:Math.round(r.height),vh:innerHeight,scroll:el.scrollHeight,client:el.clientHeight};});
    await context.close();
  }

  if(stage==="wide"){
    const lc=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2});
    const lp=await open(lc,"landscape");
    await lp.getByRole("button",{name:/Express shift/}).click();
    await lp.waitForTimeout(500);
    await lp.screenshot({path:`${directory}/landscape-play.png`});
    const lb=await boxes(lp);
    report.landscape={...lb,overlaps:{interactionDpad:overlap(lb.interaction,lb.dpad),interactionActions:overlap(lb.interaction,lb.actions),mapActions:overlap(lb.map,lb.actions),mapDpad:overlap(lb.map,lb.dpad)}};
    await lc.close();
    if(process.env.BUNK_ONLY_LANDSCAPE){console.log(JSON.stringify(report,null,1));if(errors.length)console.log("ERRORS",JSON.stringify(errors.slice(0,8)));else console.log("NO CONSOLE ERRORS");await browser.close();process.exit(0);}
    const dc=await browser.newContext({viewport:{width:1440,height:900}});
    const dp=await open(dc,"desktop");
    await dp.getByRole("button",{name:/Express shift/}).click();
    await dp.waitForTimeout(500);
    await dp.screenshot({path:`${directory}/desktop-play.png`});
    const snap=await dp.evaluate(()=>window.__OHMYGAME_PLAYTEST__.snapshot());
    report.desktop={device:snap.device,fps:snap.fps,layout:await dp.evaluate(()=>document.body.dataset.layout),
      touchDisplay:await dp.evaluate(()=>getComputedStyle(document.querySelector('#touch')).display)};
    await toDay(dp);
    await dp.waitForTimeout(400);
    await dp.screenshot({path:`${directory}/desktop-summary.png`});
    report.desktopSummary=(await dp.locator('#sheet').innerText()).slice(0,700);
    await dc.close();
  }

  if(stage==="portrait"){
    const context=await browser.newContext({viewport:{width:390,height:760},hasTouch:true,isMobile:true,deviceScaleFactor:2});
    const page=await open(context,"portrait");
    await page.screenshot({path:`${directory}/portrait-title.png`});
    await page.getByRole("button",{name:/Express shift/}).click();
    await page.waitForTimeout(600);
    await page.screenshot({path:`${directory}/portrait-play.png`});
    const b=await boxes(page);
    report.portrait={...b,overlaps:{mapDpad:overlap(b.map,b.dpad),interactionDpad:overlap(b.interaction,b.dpad),interactionActions:overlap(b.interaction,b.actions),mapActions:overlap(b.map,b.actions),objectiveDpad:overlap(b.objective,b.dpad)}};

    const before=(await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.snapshot())).run.heading;
    await page.evaluate(()=>{
      const canvas=document.querySelector('#game');
      canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:71,pointerType:'touch',clientX:180,clientY:380,bubbles:true,button:0,buttons:1}));
      for(let i=1;i<=8;i++)window.dispatchEvent(new PointerEvent('pointermove',{pointerId:71,pointerType:'touch',clientX:180+i*22,clientY:380,bubbles:true,button:0,buttons:1}));
      window.dispatchEvent(new PointerEvent('pointerup',{pointerId:71,pointerType:'touch',clientX:356,clientY:380,bubbles:true}));
    });
    const after=(await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.snapshot())).run.heading;
    report.touchLookTurn=Math.round((after-before)*100)/100;

    const startDistance=(await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.snapshot())).run.distance;
    await page.locator('[data-hold="forward"]').dispatchEvent("pointerdown",{pointerId:81,pointerType:"touch",button:0,buttons:1});
    await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.step(900));
    await page.evaluate(()=>window.dispatchEvent(new PointerEvent("pointercancel",{pointerId:81})));
    report.touchWalk=Math.round(((await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.snapshot())).run.distance-startDistance)*10)/10;

    await page.getByRole("button",{name:"Jobs",exact:true}).click();
    report.jobsPanelOpens=await page.getByRole("heading",{name:"Crew noticeboard"}).isVisible();
    await page.getByRole("button",{name:/Back to campus/}).click();
    await page.getByRole("button",{name:"Bag",exact:true}).click();
    report.bagMessage=(await page.locator('#toast').textContent())?.slice(0,120);
    await page.screenshot({path:`${directory}/portrait-buttons.png`});

    const done=await toDay(page);
    report.summaryPanel=done.panel;
    await page.waitForTimeout(400);
    await page.screenshot({path:`${directory}/portrait-summary.png`});
    report.summaryText=(await page.locator('#sheet').innerText()).slice(0,1200);
    report.progressSaved=await page.evaluate(()=>localStorage.getItem('bunk-bell.progress.v1.test'));
    report.summarySheet=await page.locator('#sheet').evaluate(el=>{const r=el.getBoundingClientRect();return {h:Math.round(r.height),vh:innerHeight,scroll:el.scrollHeight,client:el.clientHeight};});
    await context.close();
  }

  if(stage==="resume"){
    const context=await browser.newContext({viewport:{width:390,height:760},hasTouch:true,isMobile:true,deviceScaleFactor:2});
    const page=await open(context,"resume");
    await page.evaluate(()=>localStorage.setItem('bunk-bell.progress.v1.test',JSON.stringify({version:1,shifts:1,best:120,totalScore:120,unlocks:['warm_start','extra_pocket','chai_credit']})));
    await page.reload();
    await page.waitForFunction(()=>window.__OHMYGAME_PLAYTEST__?.snapshot().ready,{timeout:60000});
    await page.getByRole("button",{name:/Express shift/}).click();
    await page.waitForTimeout(600);
    const fresh=await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.snapshot());
    report.secondRun={coins:fresh.run.coins,bag:fresh.run.bag,inventory:fresh.run.inventory,unlocks:fresh.run.unlocks};
    await page.screenshot({path:`${directory}/portrait-second-run.png`});
    await context.close();
  }

  if(stage==="landscape"){
    const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2});
    const page=await open(context,"landscape");
    await page.getByRole("button",{name:/Express shift/}).click();
    await page.waitForTimeout(600);
    await page.screenshot({path:`${directory}/landscape-play.png`});
    const b=await boxes(page);
    report.landscape={...b,overlaps:{interactionDpad:overlap(b.interaction,b.dpad),interactionActions:overlap(b.interaction,b.actions),mapActions:overlap(b.map,b.actions),mapDpad:overlap(b.map,b.dpad)}};
    await context.close();
  }

  if(stage==="desktop"){
    const context=await browser.newContext({viewport:{width:1440,height:900}});
    const page=await open(context,"desktop");
    await page.getByRole("button",{name:/Express shift/}).click();
    await page.waitForTimeout(600);
    await page.screenshot({path:`${directory}/desktop-play.png`});
    const snap=await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.snapshot());
    report.desktop={device:snap.device,fps:snap.fps,layout:await page.evaluate(()=>document.body.dataset.layout),
      touchDisplay:await page.evaluate(()=>getComputedStyle(document.querySelector('#touch')).display)};
    await toDay(page);
    await page.waitForTimeout(400);
    await page.screenshot({path:`${directory}/desktop-summary.png`});
    report.desktopSummary=(await page.locator('#sheet').innerText()).slice(0,700);
    await context.close();
  }

  console.log(JSON.stringify(report,null,1));
  if(errors.length){console.log("ERRORS",JSON.stringify(errors.slice(0,8),null,1));process.exitCode=1;}
  else console.log("NO CONSOLE ERRORS");
}finally{await browser.close();}
