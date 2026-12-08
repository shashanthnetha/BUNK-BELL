// Uninterrupted production input. No playtest bridge, save injection or clock stepping.
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { mapPoint } from '../src/campus-map.ts';
const origin=process.env.BUNK_TEST_URL??'http://localhost:5173';
const out=process.env.BUNK_SCREENSHOTS??'docs/screenshots/rc1';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/__ohmygame_preview_bridge__.js*',r=>r.abort());
  await page.goto(new URL('/dist/index.html',origin).href);
  await page.getByRole('button',{name:/Express shift/}).click();
  const wait=ms=>page.waitForTimeout(ms);
  const shot=name=>page.screenshot({path:`${out}/jump-${name}.jpg`,quality:89});
  const leg=async(key,meters,modifier)=>{
    if(modifier)await page.keyboard.down(modifier);
    await page.keyboard.down(key);
    await wait(meters/(modifier==='Shift'?5.65:modifier==='Alt'?2.45:4.05)*1000+26);
    await page.keyboard.up(key);if(modifier)await page.keyboard.up(modifier);
    await wait(140);
  };
  const hop=async(keys=[],legs=[])=>{
    for(const k of keys)await page.keyboard.down(k);
    await page.keyboard.press('Space');
    let t=0;
    for(const [at,name] of legs){await wait(at-t);t=at;await shot(name);}
    if(t<870)await wait(870-t);
    for(const k of keys)await page.keyboard.up(k);
    await wait(135);
  };
  // Use the in-game atlas for course corrections, not a debug hook.
  const base=mapPoint({x:0,z:0}), unit=mapPoint({x:1,z:1});
  async function locate(){
    await page.keyboard.press('m');
    const coordinates=await page.locator('#atlas-player').evaluate(el=>{const {e,f}=el.parentElement.transform.baseVal.getItem(0).matrix;return {e,f};});
    await page.keyboard.press('m');
    return {x:(coordinates.e-base.x)/(unit.x-base.x),z:(coordinates.f-base.y)/(unit.y-base.y)};
  }
  async function axis(axis,target,modifier){
    for(let i=0;i<5;i++){
      const p=await locate(), delta=target-p[axis];
      if(Math.abs(delta)<.29)return;
      const key=axis==='x'?(delta>0?'d':'a'):(delta>0?'w':'s');
      await leg(key,Math.abs(delta),modifier);
    }
    throw Error(`Atlas position ${JSON.stringify(await locate())} did not reach ${axis}:${target}`);
  }
  await page.keyboard.press('Space');await wait(58);await shot('takeoff');await wait(225);await shot('airborne');await wait(450);await shot('landing');
  await axis('x',-2.2);await leg('w',2,'Alt');await axis('z',8.2);
  await axis('x',-6.1);await axis('z',17.3);await axis('x',-1.6);
  await axis('z',19.25,'Alt');await hop(['w'],[[250,'stairs']]);
  await axis('z',25.8,'Shift');await hop([],[[170,'low-ceiling']]);
  await page.keyboard.press('v');await axis('x',22,'Shift');await axis('z',34.8,'Shift');
  await hop(['w'],[[180,'ramp']]);await axis('z',38.4);
  await axis('x',-9,'Shift');await page.keyboard.press('c');await page.keyboard.down('w');await wait(550);await page.keyboard.up('w');await shot('inner-court');
  await page.keyboard.press('Escape');await page.getByRole('button',{name:/Save and return/}).click();
  const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('bunk-bell.run.v1')));
  await page.getByRole('button',{name:/Continue shift/}).click();
  await wait(210);
  const area=await page.locator('#area').textContent();
  console.log(JSON.stringify({player:save?.player,catches:save?.catches,area,minute:save?.minute,errors}));
  if(!save||save.catches!==0||save.player.z<36||area!=='INNER COURT'||errors.length)throw Error('Production traversal needs another pass');
}finally{await browser.close();}