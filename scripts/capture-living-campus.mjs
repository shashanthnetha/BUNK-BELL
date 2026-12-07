import { chromium } from '@playwright/test';
const origin=process.env.BUNK_TEST_URL??'http://localhost:5173';
const output=process.env.BUNK_SCREENSHOTS??'docs/screenshots/living-campus';
const browser=await chromium.launch({channel:process.env.BUNK_BROWSER_CHANNEL??'chrome'});
try {
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  for(const [label,minute,view] of [['lecture-arrivals',559,'lecture-hall'],['lecture-quiet',609,'lecture-hall'],['lunch-release',794,'lunch-ramp'],['lunch-service',815,'lunch-queue'],['afternoon-return',857,'lecture-hall']]){
    await page.goto(new URL(`/?playtest&perf&manual&shot=${view}`,origin).href);
    await page.waitForFunction(()=>window.__OHMYGAME_PLAYTEST__?.snapshot().ready);
    const info=await page.evaluate(minute=>{
      const b=window.__OHMYGAME_PLAYTEST__;
      let s=b.snapshot();
      for(let i=0;i<20&&s.run.minute<minute;i++)s=b.step(Math.min(55000,(minute-s.run.minute)*480000/410+19));
      if(s.run.minute<minute)throw Error(`Unable to reach ${minute}`);
      return {minute:s.run.minute,backend:s.backend,catches:s.run.catches,canteen:s.crowdAtCanteen,queue:s.students.filter(n=>n.activity==='queue'&&n.goal&&Math.hypot(n.p.x-n.goal.x,n.p.z-n.goal.z)<.65).length,walking:s.students.filter(n=>n.speed>.3).length};
    },minute);
    await page.waitForTimeout(500);
    await page.screenshot({path:`${output}/${label}.png`});
    console.log({label,...info});
  }
  if(errors.length){console.error(errors);process.exitCode=1;}
}finally{await browser.close();}
