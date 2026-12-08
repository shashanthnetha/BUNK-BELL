import { chromium } from "@playwright/test";
const preview=process.env.BUNK_TEST_URL??"http://localhost:5173";
const renderer=process.env.BUNK_RENDERER==="auto"?"":"&renderer=webgl";
const browser=await chromium.launch({
  channel:process.env.BUNK_BROWSER_CHANNEL??"chrome",
  args:["--enable-webgl","--enable-unsafe-swiftshader"]
});
try {
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  await page.goto(new URL("/?playtest&perf"+renderer,preview).href);
  await page.getByRole("button",{name:"Express shift 8 min"}).click();
  async function sample(label){
    const result=await page.evaluate(async()=>{
      const samples=[];
      await new Promise(resolve=>{
        let previous;
        const collect=now=>{
          if(previous!==undefined)samples.push(now-previous);
          previous=now;
          if(samples.length<180)requestAnimationFrame(collect);
          else resolve();
        };
        requestAnimationFrame(collect);
      });
      const total=samples.reduce((sum,value)=>sum+value,0);
      const ordered=[...samples].sort((a,b)=>a-b);
      const state=globalThis.__OHMYGAME_PLAYTEST__.snapshot();
      return {backend:state.backend,minute:Math.round(state.run.minute),fps:+(180000/total).toFixed(1),
        p95Ms:+ordered[170].toFixed(1),maxMs:+ordered[179].toFixed(1),draws:state.drawCalls,
        triangles:state.activeFaces,canteenStudents:state.crowdAtCanteen,activeThreatCues:state.awareness.length,
        crowdLOD:state.crowdLOD,activeNPCs:state.agents.length+state.skinnedStudents-1+4,
        jsHeapMiB:performance.memory?+(performance.memory.usedJSHeapSize/1048576).toFixed(1):null};
    });
    console.log(JSON.stringify({label,...result}));
  }
  await page.waitForTimeout(1100);
  await sample("class");
  for(let i=0;i<6;i++){
    const minute=await page.evaluate(()=>globalThis.__OHMYGAME_PLAYTEST__.snapshot().run.minute);
    if(minute>=793)break;
    await page.evaluate(ms=>globalThis.__OHMYGAME_PLAYTEST__.step(ms),Math.min(57000,(794-minute)*480000/410));
  }
  await sample("lunch");
  if(process.env.BUNK_PRODUCTION==='1'){
    for(const shot of ['facade','library-entry','library','route-gallery','courtyard','sports','world-ground','lunch-queue','cue-multiple','mission-canteen']){
      await page.goto(new URL(`/?playtest&manual&shot=${shot}${renderer}`,preview).href);
      await page.waitForFunction(()=>window.__OHMYGAME_PLAYTEST__?.snapshot().ready);
      if(shot==='lunch-queue'||shot==='mission-canteen'){
        for(let i=0;i<6;i++){
          const minute=await page.evaluate(()=>globalThis.__OHMYGAME_PLAYTEST__.snapshot().run.minute);
          if(minute>=814.97)break;
          await page.evaluate(ms=>globalThis.__OHMYGAME_PLAYTEST__.step(ms),Math.min(57000,(815-minute)*480000/410));
        }
      }
      if(shot==='cue-multiple')await page.evaluate(()=>globalThis.__OHMYGAME_PLAYTEST__.step(2800));
      await page.waitForTimeout(1100);
      await sample(shot);
    }
    await page.goto(new URL('/?playtest&perf'+renderer,preview).href);
    await page.getByRole('button',{name:'Express shift 8 min'}).click();
    await page.waitForTimeout(1300);
    await Promise.all([sample('jump-heavy'),(async()=>{
      await page.keyboard.down('w');
      try{for(let i=0;i<3;i++){await page.keyboard.press('Space');await page.waitForTimeout(940);}}finally{await page.keyboard.up('w');}
    })()]);
  }
} finally {
  await browser.close();
}
