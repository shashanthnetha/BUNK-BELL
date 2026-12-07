import { chromium } from '@playwright/test';
const origin=process.env.BUNK_TEST_URL;
if(!origin)throw Error('Set BUNK_TEST_URL to the managed preview origin');
const directory=process.env.BUNK_SCREENSHOTS??'docs/screenshots/world-systems';
const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[],previewWarnings=new Set();
  const bridgeURL=url=>url&&new URL(url,origin).pathname==='/__ohmygame_preview_bridge__.js';
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',m=>{if(m.type()==='error'&&!bridgeURL(m.location().url))errors.push(`${m.location().url}: ${m.text()}`);});
  page.on('response',r=>{
    if(r.status()>=400)(bridgeURL(r.url())?previewWarnings.add(`${r.status()} ${r.url()}`):errors.push(`${r.status()} ${r.url()}`));
  });
  const bridge=(method,value)=>page.evaluate(([method,value])=>window.__OHMYGAME_PLAYTEST__[method](value),[method,value]);
  const tick=async(ms)=>{await bridge('step',ms);await page.waitForTimeout(180);return bridge('snapshot');};
  const shot=name=>page.screenshot({path:`${directory}/${name}.png`});
  async function visit(shot){
    await page.goto(new URL('/?playtest'+(shot?`&manual&shot=${shot}`:''),origin).href);
    await page.waitForFunction(()=>window.__OHMYGAME_PLAYTEST__?.snapshot().ready);
    if(shot)await tick(100);
  }
  await visit('world-crowd');await shot('06_new_npc_crowd');
  for(const [view,name] of [['cue-front','07_dc_on_screen_awareness'],['cue-rear','08_dc_off_screen_pointer'],['cue-multiple','09_multi_threat']]){
    await visit(view);const s=await tick(2650);
    if(!s.awareness.length||view==='cue-multiple'&&s.awareness.length!==2)throw Error(`${view}: missing awareness`);
    await shot(name);
  }
  await visit('quest-start');
  await page.locator('.world-job[data-state=AVAILABLE]:visible').first().waitFor();await shot('10_quest_available');
  await page.keyboard.press('e');await tick(160);
  await page.locator('.world-job[data-state=TRACKED]:visible').waitFor();await shot('11_quest_tracked');
  await visit('fest-start');await page.keyboard.press('Tab');
  await page.getByRole('button',{name:'Volunteer · lower attention'}).click();
  await page.keyboard.press('e');await tick(1000);
  if((await bridge('snapshot')).run.fest?.cargo!=='adapter')throw Error('No visible mission item carried');
  await shot('13_techfest_mission');
  await visit('canteen');
  for(let i=0;i<6;i++){
    const minute=(await bridge('snapshot')).run.minute;
    if(minute>=798)break;
    await tick(Math.min(57000,(799-minute)*480000/410));
  }
  const lunch=await bridge('snapshot');
  if(lunch.run.minute<780||!lunch.crowdAtCanteen)throw Error('Did not reach lunch crowd');
  await shot('14_lunch_crowd');
  await visit();await page.locator('[data-menu=express]').click();
  await page.keyboard.down('Shift');await page.keyboard.down('w');await page.waitForTimeout(680);
  await shot('15_camera_traversal');await page.keyboard.up('w');await page.keyboard.up('Shift');
  await visit('route-gallery');await shot('16_block1_route');
  console.log(JSON.stringify({renderer:lunch.backend,lunch:lunch.crowdAtCanteen,roster:lunch.roster,wardrobes:lunch.wardrobeCombinations,errors,previewWarnings:[...previewWarnings]}));
  if(errors.length)process.exitCode=1;
}finally{await browser.close();}
