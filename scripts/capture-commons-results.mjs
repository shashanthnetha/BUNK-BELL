import { chromium } from '@playwright/test';
import { createRun } from '../src/rules.ts';
const origin=process.env.BUNK_TEST_URL??'http://localhost:5173';
const output=process.env.BUNK_RESULTS_SHOT??'/tmp/bunk-results.png';
const browser=await chromium.launch({channel:process.env.BUNK_BROWSER_CHANNEL??'chrome'});
try {
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const seed=createRun(13571,'express');
  seed.minute=959.6;seed.player={x:-13.32398556458398,z:51.36805147253624};seed.lastAnchor=seed.player;seed.heading=Math.PI;
  await page.goto(new URL('/?playtest',origin).href);
  await page.evaluate(run=>localStorage.setItem('bunk-bell.run.v1.test',JSON.stringify(run)),seed);
  await page.reload();
  await page.getByRole('button',{name:/Continue shift/}).click();
  await page.getByRole('heading',{name:'Shift complete'}).waitFor();
  await page.waitForTimeout(500);
  await page.screenshot({path:output});
  const snapshot=await page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.snapshot());
  console.log(JSON.stringify({backend:snapshot.backend,player:snapshot.run.player,camera:snapshot.camera,errors}));
  if(errors.length)process.exitCode=1;
} finally {await browser.close();}
