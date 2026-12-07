import { chromium } from '@playwright/test';

// Real-time acceptance: fresh built game, ordinary player input, no bridge or save injection.
// This intentionally takes about seven minutes. Build once before launching.
const origin=process.env.BUNK_TEST_URL??'http://localhost:5173';
const output=process.env.BUNK_SCREENSHOTS??'docs/screenshots/living-campus';
const browser=await chromium.launch({channel:process.env.BUNK_BROWSER_CHANNEL??'chrome',args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
try {
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  // The built page doesn't depend on the preview's dev client; do not allow edits in
  // a separate session to HMR-reload this independent acceptance run.
  await page.route('**/@vite/client',route=>route.abort());
  await page.route('**/__ohmygame_preview_bridge__.js*',route=>route.abort());
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(new URL('/dist/index.html',origin).href);
  await page.getByRole('button',{name:'Express shift 8 min'}).click();
  const start=Date.now();
  // Walk towards the sports-side job, then retreat to the public approach while waiting.
  const hold=async(key,ms)=>{await page.keyboard.down(key);await page.waitForTimeout(ms);await page.keyboard.up(key);};
  await hold('d',4200);await hold('w',2900);await page.keyboard.press('e');
  await hold('d',2460);await hold('w',2690);await page.keyboard.press('e');
  await hold('s',1260);await hold('a',1980);await page.keyboard.press('e');
  await hold('s',4800);
  const clock=()=>page.locator('#time').innerText();
  function minutes(text){const [h,m]=text.trim().split(':').map(Number);return h*60+m;}
  async function until(min){
    await page.waitForFunction(target=>{
      const [h,m]=(document.querySelector('#time')?.textContent??'').split(':').map(Number);
      return h*60+m>=target;
    },min,{timeout:490000});
  }
  await until(791);
  const acceptedAt=await clock();
  if(minutes(acceptedAt)>=810)throw new Error(`Missed the offer at ${acceptedAt}`);
  await page.keyboard.press('Tab');
  const offer=page.getByRole('button',{name:/Volunteer · lower attention/});
  const deadline=(await offer.innerText()).match(/due (\d\d:\d\d)/)?.[1];
  if(!deadline||minutes(deadline)<=840)throw new Error(`Expected an extended deadline, got ${deadline}`);
  await offer.click();
  await page.waitForFunction(due=>document.querySelector('#objective')?.textContent?.includes(`Due ${due}`),deadline);
  console.log(JSON.stringify({event:'accepted',acceptedAt,deadline,elapsedWallSeconds:(Date.now()-start)/1000}));
  await page.screenshot({path:`${output}/late-offer-live.png`});
  await until(minutes(deadline)+1);
  await page.keyboard.press('Tab');
  const card=page.locator('.fest-card');
  if(!(await card.innerText()).includes('Setup window closed.'))throw new Error('Tech Fest did not expire');
  const coins=await page.locator('#coins').innerText(),cred=await page.locator('#cred').innerText();
  await page.screenshot({path:`${output}/late-failure-live.png`});
  await page.reload();
  await page.getByRole('button',{name:/Continue shift/}).click();
  await page.keyboard.press('Tab');
  if(!(await card.innerText()).includes('Setup window closed.'))throw new Error('Expired state did not survive reload');
  const restored={minute:await clock(),coins:await page.locator('#coins').innerText(),cred:await page.locator('#cred').innerText()};
  if(restored.coins!==coins||restored.cred!==cred||errors.length)throw new Error(JSON.stringify({restored,coins,cred,errors}));
  console.log(JSON.stringify({event:'expired-and-restored',acceptedAt,deadline,restored,elapsedWallSeconds:(Date.now()-start)/1000,errors}));
} finally {await browser.close();}
