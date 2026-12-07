import { chromium } from '@playwright/test';
const origin=process.env.BUNK_TEST_URL??'http://localhost:5173';
const browser=await chromium.launch({channel:process.env.BUNK_BROWSER_CHANNEL??'chrome'});
try {
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(new URL('/?playtest&manual&perf&shot=route-gallery',origin).href);
  await page.waitForFunction(()=>window.__OHMYGAME_PLAYTEST__?.snapshot().ready);
  const report=await page.evaluate(()=>{
    const bridge=window.__OHMYGAME_PLAYTEST__;
    const bands=[{name:'Arrival',min:550,max:590},{name:'Lecture',min:590,max:775},{name:'Bell release',min:780,max:795},{name:'Lunch',min:795,max:840},{name:'Return',min:840,max:880},{name:'Afternoon lecture',min:880,max:950}].map(b=>({...b,samples:0,closePairs:0,hardStalls:0,moving:0,canteenPeak:0}));
    let prior=null,worstGap=0,maxHop=0,highTurn=0,movingSamples=0,closest=Infinity,peakQueue=0;
    const stalls={};
    const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
    while(bridge.snapshot().run.minute<950){
      const state=bridge.step(1000);
      const band=bands.find(b=>state.run.minute>=b.min&&state.run.minute<b.max);
      if(!band){prior=null;continue;}
      peakQueue=Math.max(peakQueue,state.students.filter(n=>n.activity==='queue'&&n.goal&&gap(n.p,n.goal)<.65).length);
      band.samples++;band.canteenPeak=Math.max(band.canteenPeak,state.crowdAtCanteen);
      let pairs=0;
      for(const [i,n] of state.students.entries()){
        if(n.speed>.15)band.moving++;
        if(n.goal&&gap(n.p,n.goal)>1.5&&n.speed<.08){
          band.hardStalls++;const key=`${i}:${n.activity??'legacy'}`;
          stalls[key]={count:(stalls[key]?.count??0)+1,position:n.p,goal:n.goal,path:n.path};
        }
        if(prior){
          const old=prior[i];maxHop=Math.max(maxHop,gap(n.p,old.p));
          if(n.speed>.15&&old.speed>.15){
            movingSamples++;
            if(Math.abs(Math.atan2(Math.sin(n.heading-old.heading),Math.cos(n.heading-old.heading)))>Math.PI/2)highTurn++;
          }
        }
        for(const other of state.students.slice(i+1)){
          const d=gap(n.p,other.p);closest=Math.min(closest,d);
          if(d<.45)pairs++;
        }
      }
      worstGap=Math.max(worstGap,pairs);band.closePairs+=pairs;
      prior=state.students;
    }
    return {bands,worstPairs:worstGap,closest:+closest.toFixed(3),highTurn,movingSamples,peakQueue,stalls,maxOneSecondSampleDisplacement:+maxHop.toFixed(3)};
  });
  console.log(JSON.stringify({...report,errors},null,2));
  if(errors.length)process.exitCode=1;
} finally {await browser.close();}
