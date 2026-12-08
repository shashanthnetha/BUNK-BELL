import { chromium } from '@playwright/test';
import { mkdir,writeFile } from 'node:fs/promises';
const kind=process.argv[2]??'stealth';
const label=process.argv[3]??'after';
const out=process.env.BUNK_SCREENSHOTS??'docs/screenshots/px-closeout';
const origin=process.env.BUNK_TEST_URL??'http://localhost:5173';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:process.env.BUNK_BROWSER_CHANNEL??'chrome'});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.route('**/__ohmygame_preview_bridge__.js*',r=>r.abort());
  await page.goto(new URL(process.env.BUNK_GAME_PATH??'/?observe',origin).href);
  await page.getByRole('button',{name:/Express shift/}).click();
  const snap=()=>page.evaluate(()=>window.__OHMYGAME_PLAYTEST__.snapshot());
  const shot=name=>page.screenshot({path:`${out}/${label}-${name}.jpg`,quality:88});
  const pause=ms=>page.waitForTimeout(ms);
  const key=(axis,positive)=>axis==='x'?(positive?'d':'a'):(positive?'w':'s');
  const axis=async(axis,target,atTarget)=>{
    const start=(await snap()).run.player[axis];
    if(Math.abs(start-target)<.14)return;
    const positive=target>start,k=key(axis,positive);
    await page.keyboard.down(k);
    try{await page.waitForFunction(({axis,target,positive})=>{
      const p=window.__OHMYGAME_PLAYTEST__.snapshot().run.player[axis];
      return positive?p>=target-.15:p<=target+.15;
    },{axis,target,positive},{timeout:12000,polling:20});await atTarget?.();}finally{await page.keyboard.up(k);}
    await pause(145);
  };
  if(kind==='stealth'){
    const samples=[];
    let running=true;
    const sample=(async()=>{while(running){const s=await snap();samples.push({t:s.run.elapsed,p:s.run.player,catches:s.run.catches,heat:s.run.heat,agents:s.agents,cues:s.awareness,...(process.env.BUNK_RC_JUMP==='1'?{jump:s.jump,stimulus:s.stimulus}:{})});await pause(44);}})();
    try{
      await axis('x',-1.7);await axis('z',9.65);
      const awaitState=(state,timeout)=>page.waitForFunction(s=>window.__OHMYGAME_PLAYTEST__.snapshot().agents.some(a=>a.state===s&&a.liveSight),state,{timeout,polling:30});
      await awaitState('NOTICE',23000);await shot('notice');
      await awaitState('VERIFY',9000);await shot('verify');
      await awaitState('APPROACH',9000);await shot('approach');
      await page.keyboard.down('Shift');
      try{
        if(process.env.BUNK_RC_JUMP==='1')await page.keyboard.press('Space');
        await axis('z',2.8);await axis('x',-18);await axis('z',13.2);await axis('x',-26.4);
        await shot('hidden');
        await axis('z',18.2);await axis('x',-1.6);
        await axis('z',26.2);await axis('x',22);await axis('z',38.4);await axis('x',-16.5);
      }finally{await page.keyboard.up('Shift');}
      await page.keyboard.press('c');await shot('retreat');await pause(10500);await shot('clear');
    }finally{
      running=false;await sample;
      await writeFile(`${out}/${label}-stealth.json`,JSON.stringify(samples));
      console.log(samples.filter((s,i)=>i===0||s.agents.some((a,j)=>a.state!==samples[i-1].agents[j]?.state)).map(s=>[+s.t.toFixed(2),s.p,s.catches,s.agents.map(a=>[a.name,a.state])]).map(v=>JSON.stringify(v)).join('\n'));
    }
  } else if(kind==='gait'){
    const entries=[];
    const at=async name=>{const s=await snap();entries.push({name,t:s.run.elapsed,p:s.run.player,camera:s.camera,speed:s.speed,animation:s.animation,contact:s.footContact,crouched:s.crouched,catches:s.run.catches});await shot(name);};
    const hold=async(k,ms,name)=>{await page.keyboard.down(k);try{await pause(ms);if(name)await at(name);}finally{await page.keyboard.up(k);}};
    await at('idle');
    await page.keyboard.down('Alt');await page.keyboard.down('w');
    await pause(125);await at('idle-walk');await pause(660);await at('walk');
    for(let i=1;i<=4;i++){await pause(75);await at(`walk-${i}`);}
    await page.keyboard.up('Alt');await pause(180);await at('walk-jog');await pause(365);await at('jog');
    for(let i=1;i<=4;i++){await pause(75);await at(`jog-${i}`);}
    await page.keyboard.down('Alt');await pause(230);await at('jog-walk');
    await page.keyboard.up('w');await hold('s',210,'reversal');await hold('s',520,'reverse');
    await hold('a',280,'turn-90');await page.keyboard.up('Alt');await pause(300);await at('stop');
    await page.keyboard.press('c');await hold('w',800,'crouch');await page.keyboard.press('c');
    // Known public-to-inner-court route, followed by the other existing ramp.
    await axis('x',-2.2);await axis('z',8.2);await axis('x',-5.85);await axis('z',17.3);await axis('x',-1.6);
    await axis('z',20.65,()=>at('stairs'));await axis('z',26.2);await axis('x',-21);await axis('z',35.6,()=>at('west-ramp'));
    try{await axis('z',38.49);await axis('x',22);await axis('z',35.7,()=>at('east-ramp'));}
    finally{await writeFile(`${out}/${label}-gait.json`,JSON.stringify(entries,null,2));}
    console.log(entries.map(e=>[e.name,e.animation,e.p,e.catches]));
  }else throw Error('Use stealth or gait');
}finally{await browser.close();}
