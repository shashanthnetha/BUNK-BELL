// Ordinary keyboard/mouse driving; observation is read-only. No fixed seed or clock steps.
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { campusJobs,campusJobTarget } from '../src/campus-jobs.ts';
import { findPath } from '../src/navigation.ts';
import { distance } from '../src/site.ts';
const origin=process.env.BUNK_TEST_URL??'http://localhost:5173';
const out=process.env.BUNK_SCREENSHOTS??'docs/screenshots/rc1';
const selection=process.argv.slice(2);
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/__ohmygame_preview_bridge__.js*',r=>r.abort());
 const snap=()=>page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.snapshot());
 const pause=(ms)=>page.waitForTimeout(ms);
 const go=async(dest,range=1.1)=>{
   const held=new Set();
   async function controls(keys){for(const k of held)if(!keys.includes(k)){await page.keyboard.up(k);held.delete(k);}for(const k of keys)if(!held.has(k)){await page.keyboard.down(k);held.add(k);}}
   try{
     let lastCatch=-1,points=[],latest,stuck=0;
     for(let i=0;i<850;i++){
       const {run}=await snap();const p=run.player;
       if(distance(p,dest)<=range)return;
       if(lastCatch!==run.catches||!points.length||stuck===10){points=findPath(p,dest);if(!points.length)throw Error(`No ground route ${JSON.stringify(p)} → ${JSON.stringify(dest)}`);lastCatch=run.catches;stuck=0;}
       if(points.length>1&&distance(p,points[0])<.39)points.shift();
       const target=points[0];
       const angle=Math.atan2(target.x-p.x,target.z-p.z)-run.heading;
       const side=Math.sin(angle),forward=Math.cos(angle),keys=[];
       if(Math.abs(side)>.30)keys.push(side>0?'d':'a');
       if(Math.abs(forward)>.30)keys.push(forward>0?'w':'s');
       if(distance(target,p)>2.2)keys.push('Shift');else if(points.length>1)keys.push('Alt');
       await controls(keys);await pause(48);
       if(latest&&distance(p,latest)<.012)stuck++;else stuck=0;
       latest=p;
     }
     throw Error(`Could not reach ${JSON.stringify(dest)} from ${JSON.stringify((await snap()).run.player)}`);
   }finally{await controls([]);await pause(145);}
 };
 await page.goto(new URL('/?observe',origin).href);await page.getByRole('button',{name:/Express shift/}).click();
 for(const job of campusJobs.filter(j=>!selection.length||selection.includes(j.id))){
   await go(job.anchor,1.05);
   await page.keyboard.press('e');
   await page.getByRole('heading',{name:job.title,exact:true}).waitFor({timeout:3000});
   const route=job.id==='attendance'&&(await snap()).run.contacts?.relay?1:0;
   await page.locator(`[data-contract="${job.id}:${route}"]`).click();
   for(let i=0;i<(job.id==='relay'?3:2);i++){
      const current=(await snap()).run,target=campusJobTarget(current,job.id);
      if(!target)throw Error(`No leg ${job.id}/${i}`);
      await go(target.p);
      await page.keyboard.press('e');await pause(180);
      if((await snap()).run.campusJobs?.[job.id]?.stage===current.campusJobs?.[job.id]?.stage&&i<(job.id==='relay'?2:1))throw Error(`No progress ${job.id}/${i}`);
      if(i===0){await page.keyboard.press('m');await page.screenshot({path:`${out}/live-${job.id}-atlas.jpg`,quality:86});await page.keyboard.press('m');}
   }
   const s=(await snap()).run;if(s.campusJobs?.[job.id]?.outcome!=='complete')throw Error(`Incomplete ${job.id}`);
   await page.screenshot({path:`${out}/live-${job.id}-complete.jpg`,quality:86});
   console.log(JSON.stringify({job:job.id,route,minute:s.minute,elapsed:s.elapsed,catches:s.catches,coins:s.coins,cred:s.cred,contacts:s.contacts}));
 }
 await page.reload();await page.getByRole('button',{name:/Continue shift/}).click();
 const restored=(await snap()).run;
 console.log(JSON.stringify({restored:restored.campusJobs,contacts:restored.contacts,coins:restored.coins,cred:restored.cred,errors}));
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close();}