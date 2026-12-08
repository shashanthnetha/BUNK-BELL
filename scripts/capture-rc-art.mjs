import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const phase=process.argv[2];
if(!['before','after'].includes(phase))throw Error('Use before or after.');
const origin=process.env.BUNK_TEST_URL??'http://localhost:5173';
const out=process.env.BUNK_SCREENSHOTS??'docs/screenshots/rc1';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  for(const shot of ['facade','world-lawns','lunch-queue','library','world-crowd','sports','route-gallery']){
    await page.goto(new URL(`/?playtest&manual&shot=${shot}`,origin).href);
    await page.waitForFunction(()=>globalThis.__OHMYGAME_PLAYTEST__?.snapshot().ready);
    if(shot==='lunch-queue')for(let i=0;i<6;i++){
      const minute=await page.evaluate(()=>globalThis.__OHMYGAME_PLAYTEST__.snapshot().run.minute);
      if(minute>=813)break;
      await page.evaluate(ms=>globalThis.__OHMYGAME_PLAYTEST__.step(ms),Math.min(57000,(814-minute)*480000/410));
    }
    await page.waitForTimeout(110);
    await page.screenshot({path:`${out}/${phase}-${shot}.jpg`,quality:88});
  }
}finally{await browser.close();}