import { chromium } from '@playwright/test';
const origin=process.env.BUNK_TEST_URL;
if(!origin)throw Error('Set BUNK_TEST_URL to the managed preview origin');
const location=process.env.BUNK_SCREENSHOTS??'docs/screenshots/world-systems';
const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  for(const [view,name] of [['overview','01_overhead_world'],['world-blocks','02_block1_block2'],['world-lawns','03_north_south_lawns'],['library-entry','04_library_route'],['world-ground','05_large_ground']]){
    await page.goto(new URL(`/?playtest&manual&shot=${view}`,origin).href);
    await page.waitForFunction(()=>window.__OHMYGAME_PLAYTEST__?.snapshot().ready);
    await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.step(500));
    await page.waitForTimeout(250);
    await page.screenshot({path:`${location}/${name}.png`});
  }
  await page.keyboard.press('m');
  await page.getByRole('dialog',{name:'Campus map'}).waitFor();
  await page.screenshot({path:`${location}/12_full_map.png`});
  await page.getByRole('button',{name:'Zoom in'}).click();
  await page.locator('.atlas-scroll').focus();
  await page.keyboard.press('ArrowUp');
  await page.getByRole('button',{name:'Locate'}).click();
  await page.keyboard.press('Escape');
  console.log(JSON.stringify({errors}));
  if(errors.length)process.exitCode=1;
}finally{await browser.close();}
