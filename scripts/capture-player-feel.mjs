import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const label=process.argv[2];
const route=process.argv[3]??'job';
if(!['before','after'].includes(label)||!['job','route'].includes(route))throw Error('Usage: capture-player-feel.mjs before|after [job|route]');
const output=process.env.BUNK_SCREENSHOTS??'docs/screenshots/px-01';
await mkdir(output,{recursive:true});
const origin=process.env.BUNK_TEST_URL??'http://localhost:5173';
const browser=await chromium.launch({channel:process.env.BUNK_BROWSER_CHANNEL??'chrome'});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/@vite/client',r=>r.abort());
  await page.route('**/__ohmygame_preview_bridge__.js*',r=>r.abort());
  await page.goto(new URL(process.env.BUNK_GAME_PATH??'/dist/index.html',origin).href);
  await page.getByRole('button',{name:/Express shift/}).click();
  const shot=name=>page.screenshot({path:`${output}/${label}-${name}.png`});
  const hold=async(key,ms)=>{await page.keyboard.down(key);await page.waitForTimeout(ms);await page.keyboard.up(key);};
  if(route==='route'){
    // One continuous live run, no test bridge, saves or menu pauses. Each leg
    // is ordinary keyboard input. Brief stops make the inspection frames useful.
    const leg=async(key,metres,fast=false)=>{
      if(fast)await page.keyboard.down('Shift');
      await hold(key,metres/(fast?5.65:4.05)*1000+25);
      if(fast)await page.keyboard.up('Shift');
      await page.waitForTimeout(135);
    };
    const samples=[];
    const at=async(name)=>{samples.push([name,await page.locator('#area').textContent(),await page.locator('#heat').textContent(),await page.locator('.dc-signal small:visible').allTextContents()]);await shot(name);};
    await leg('a',2.2);await leg('w',22.2);await leg('a',3.65);await leg('w',9.1);
    await leg('d',4.25);await at('approach');await leg('w',3.85);await at('stairs');
    await leg('w',5.1,true);await at('hall');await leg('a',19.4,true);
    await leg('w',8.6);await at('ramp');await leg('w',4.4);await at('rear');
    await page.keyboard.press('m');
    await page.reload(); // pagehide checkpoints the endpoint; no state is injected
    const save=await page.evaluate(()=>Object.values(localStorage).map(v=>{try{return JSON.parse(v);}catch{return null;}}).find(v=>v?.player&&v?.quest));
    console.log(JSON.stringify({label,route,samples,player:save?.player,catches:save?.catches,errors}));
    if(errors.length||!save||save.catches||save.player.z<37||!samples.some(([,area])=>area==='ACADEMIC'))throw Error('Traversal did not clear the normal-play gate');
  }else{
    await page.waitForTimeout(650);await shot('courtyard');
    await hold('d',4200);await hold('w',2900);
    await page.getByRole('button',{name:/Talk.*Cricket Rescue/}).waitFor({timeout:4500});await shot('discovery');
    await page.keyboard.press('e');await page.waitForTimeout(330);await shot('tracked');
    await page.keyboard.press('m');
    await page.locator('[data-job-state="TRACKED"]').filter({hasText:'Cricket Rescue'}).waitFor({timeout:2500});await shot('tracked-atlas');
    await page.keyboard.press('m');
    await hold('d',2460);await hold('w',2690);await page.keyboard.press('e');
    await hold('s',1260);await hold('a',1980);await page.keyboard.press('e');
    await page.getByRole('status').filter({hasText:'Cricket Rescue complete'}).waitFor({timeout:2500});
    await page.waitForTimeout(185);await shot('complete');
    await page.keyboard.press('m');
    await page.locator('[data-job-state="COMPLETED"]').filter({hasText:'Cricket Rescue'}).waitFor({timeout:2500});await shot('atlas');
    console.log(JSON.stringify({label,renderer:'default',viewport:'1440x900',coins:await page.locator('#coins').textContent(),cred:await page.locator('#cred').textContent(),errors}));
    if(errors.length)throw Error('Game error');
  }
} finally{await browser.close();}
