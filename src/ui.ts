import { items, tuning, type Item } from "./data/tuning.ts";
import { clock, commonsStatus, effectOn, multiplier, nextBell, phase, questPosition, scored, type Run } from "./rules.ts";
import { bindAtlas, drawMinimap } from './campus-map.ts';
import { allowSocial, fest, festDeadline, festOffer, festTarget, festTargetAt, proposedFestDeadline, routesFest } from './tech-fest.ts';
import { commonsCheckIn, diningShop, distance, distraction, pulses, quests, shop, zone, type Point } from "./site.ts";
import { campusJobs, campusJobTarget, canChoose, offered, trackedCampusJob, type CampusJobId } from './campus-jobs.ts';
import { dayLabel, dayModifiers } from './event-day.ts';
import { promptKey, type Device } from './input.ts';
import { keyName, labels, type Action, type Settings } from "./settings.ts";
import { unlocks, type Progress, type ShiftResult, type UnlockId } from './progress.ts';

export type Panel="start"|"pause"|"settings"|"jobs"|"shop"|"map"|"done"|"contract"|null;
export type Target={name:string; type:"job"|"pulse"|"shop"|"distraction"|"commons"|"fest"|"fest-offer"|'campus-offer'|'campus-job'; index:number; distance:number};

export function nearby(run:Run,awareness=0):Target|null {
  const targets:Target[]=[];
  for(const [index,q] of quests.entries()) {
    const p=questPosition(run,index);
    if(p) targets.push({name:[`Talk · ${q.title}`,`Pick up ${q.prop}`,`Deliver ${q.prop}`][run.quest[index]],type:"job",index,distance:distance(run.player,p)});
  }
  pulses.forEach((p,index)=>targets.push({name:run.nodes[index].stock ? `Collect Pulse · ${run.nodes[index].stock} stored` : "Pulse is recharging",type:"pulse",index,distance:distance(run.player,p)}));
  targets.push({name:"Browse chai kiosk",type:"shop",index:0,distance:distance(run.player,shop)});
  targets.push({name:"Browse cafeteria counter",type:"shop",index:0,distance:distance(run.player,diningShop)});
  targets.push({name:"Tap loose tin · distraction",type:"distraction",index:0,distance:distance(run.player,distraction)});
  const tech=festTargetAt(run);
  if(tech)targets.push({name:tech.label,type:'fest',index:0,distance:distance(run.player,tech.p)});
  if(festOffer(run))targets.push({name:'Discuss Tech Fest routes',type:'fest-offer',index:0,distance:distance(run.player,fest.helper)});
  campusJobs.forEach((job,index)=>{
    const target=campusJobTarget(run,job.id);
    if(target)targets.push({name:target.label,type:'campus-job',index,distance:distance(run.player,target.p)+.25});
    else if(offered(run,job.id))targets.push({name:`Discuss · ${job.title}`,type:'campus-offer',index,distance:distance(run.player,job.anchor)+.25});
  });
  const checkInDistance=distance(run.player,commonsCheckIn);
  if(checkInDistance<=tuning.commons.range)targets.push({name:commonsStatus(run,awareness).label,type:"commons",index:0,distance:checkInDistance});
  const reachable=targets.filter(t=>t.distance<=2.5).sort((a,b)=>a.distance-b.distance);
  // A tracked handoff at a shared counter wins only at conversational range.
  return reachable.find(t=>t.type==='campus-job'&&t.distance<1.85&&campusJobs[t.index].id===run.trackedCampus)??reachable[0]??null;
}

export function mountUI(root:HTMLElement) {
  root.innerHTML=`
    <canvas id="game" aria-label="Third-person campus gameplay" tabindex="0"></canvas>
    <div id="hud" hidden>
      <header class="top-left"><div class="bell-slip"><div class="clock-paper"><span id="time">09:10</span><span id="phase">CLASS</span></div><div class="next-bell" id="bell">Next bell 10:10</div></div><div class="heat" id="heat" title="Heat increases attention">Heat 0</div><div class="day-chip" id="day-chip" hidden></div></header>
      <div class="top-right"><div class="score-paper"><span>Bunk<strong id="score">0</strong></span><span>Coins<strong id="coins">20</strong></span><span>Cred<strong id="cred">0</strong></span><span id="pages-wrap" hidden>Pages<strong id="pages">0/5</strong></span></div></div>
      <div id="spatial-cues" aria-label="World cues" hidden></div>
      <div id="toast" role="status" aria-live="polite" hidden></div>
      <aside class="objective" hidden><small id="objective-kind">TRACKED JOB</small><strong id="objective-name"></strong><p id="objective"></p></aside>
      <div id="map-box"><button type="button" class="map-title" data-menu="map" aria-label="Open campus map"><span id="area">COURTYARD</span> <kbd id="map-key">M</kbd></button><canvas id="map" width="224" height="167" aria-label="Campus map"></canvas></div>
      <div class="interaction"><button id="prompt" type="button" hidden></button><div id="caption" aria-live="polite" hidden></div></div>
      <aside id="onboard" hidden><small>QUICK START</small><span id="onboard-text"></span><button data-menu="guide-skip" type="button">Skip tips</button></aside>
      <output id="perf" hidden></output>
      <div class="bottom-right"><div id="item" hidden></div><button id="pause" class="mini-button" type="button" aria-label="Pause">Ⅱ <span>PAUSE</span></button></div>
      <div id="touch"><div class="dpad"><button data-hold="forward" aria-label="Move forward">↑</button><button data-hold="left" aria-label="Move left">←</button><button data-hold="backward" aria-label="Move back">↓</button><button data-hold="right" aria-label="Move right">→</button></div><div class="touch-actions"><button class="t-small" data-action="quests">Jobs</button><button class="t-small" data-action="item">Bag</button><button class="t-small" data-action="distract">Decoy</button><button data-hold="crouch">Sneak</button><button data-hold="sprint">Run</button><button data-action="interact">Use</button><button class="t-wide" data-action="jump" aria-label="Jump">Jump</button></div></div>
    </div>
    <div id="overlay"><section id="sheet" role="dialog" aria-modal="true" aria-label="Campus Shift"><p class="eyebrow">CMRCET · KANDLAKOYA</p><h1>BUNK<span>//</span>BELL</h1><h2>Campus Shift</h2><p>Loading the courtyard…</p></section></div>`;
  const select=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
  const canvas=select<HTMLCanvasElement>("game");
  const map=select<HTMLCanvasElement>("map");
  const mapContext=map.getContext("2d")!;
  const overlay=select("overlay");
  const sheet=select("sheet");
  const hud=select("hud");
  let toastUntil=0,captionUntil=0;
  let panel:Panel="start";
  function tell(message:string,length=4.8) {
    const value=select("toast"); value.textContent=message; value.hidden=false; toastUntil=performance.now()+length*1000;
  }
  function caption(message:string) {
    const value=select("caption"); value.textContent=message; value.hidden=false; captionUntil=performance.now()+3500;
  }
  function update(run:Run,danger:number,npcs:{p:Point;active:boolean}[],settings:Settings,nearCrowd:number,device:Device='keyboard',pages?:{taken:boolean}[]) {
    select("time").textContent=clock(run.minute);
    const current=phase(run.minute);
    select("phase").textContent=current.toUpperCase();
    select("bell").textContent=current==="Done"?"Campus closed":`Next bell ${clock(nextBell(run.minute))}`;
    select("score").textContent=String(scored(run));
    select("coins").textContent=String(run.coins);
    select("cred").textContent=String(run.cred);
    const collected=pages?.filter(p=>p.taken).length??0;
    select("pages-wrap").hidden=!pages||collected===0;
    select("pages").textContent=`${collected}/${pages?.length??5}`;
    const heat=select('heat');
    heat.textContent=`Heat ${Math.floor(run.heat)}${run.heat>=65?' · High':''}`;
    heat.dataset.hot=String(run.heat>=65);
    const chip=select('day-chip');
    const day=dayLabel(run);
    chip.hidden=(run.eventDay??'ordinary')==='ordinary';
    chip.textContent=day.text;
    chip.title=day.detail;
    chip.dataset.day=run.eventDay??'ordinary';
    heat.title=`Current scoring multiplier ×${multiplier(run).toFixed(2)}`;
    select("area").textContent=zone(run.player).toUpperCase();
    const active=run.trackedQuest??run.quest.findIndex(p=>p===1||p===2);
    const target=nearby(run,danger);
    const campus=trackedCampusJob(run);
    const tech=festTarget(run);
    const task=active>=0&&run.quest[active]!==3?quests[active]:null;
    const blend=current==='Lunch'&&nearCrowd>=2;
    const objective=select('objective');
    objective.closest<HTMLElement>('.objective')!.hidden=!campus&&!tech&&!task&&!blend;
    select('objective-kind').textContent=campus||tech||task?'TRACKED JOB':'SOCIAL COVER';
    select('objective-name').textContent=campus?campus.job.title:tech?'Tech Fest · Setup':task?task.title:'Blending with the lunch crowd';
    objective.textContent=campus?`${campus.target.label} · ${Math.max(0,Math.ceil(Math.min(campus.state.due,campus.state.cargoDue??Infinity)-run.elapsed))}s`:tech?`${tech.label} · Due ${clock(festDeadline(run))}`:task?`${run.quest[active]===1?'Find':'Deliver'} ${task.prop}`:'';
    select("prompt").hidden=!target;
    select("prompt").textContent=target?`[${promptKey(device,settings,'interact')}]  ${target.name}`:"";
    const held=items.find(item=>item.id===run.inventory[0]);
    const currentItem=items.find(item=>item.id===run.effect?.id);
    select("item").hidden=!held&&!currentItem;
    select("item").textContent=currentItem&&run.effect?`${currentItem.name} · ${Math.ceil(run.effect.expires-run.elapsed)}s`:
      held?`[${promptKey(device,settings,'item')}] ${held.name}`:"";
    if(performance.now()>=toastUntil)select("toast").hidden=true;
    if(performance.now()>=captionUntil || !settings.captions)select("caption").hidden=true;
    select("map-key").textContent=promptKey(device,settings,'map');
    drawMinimap(mapContext,run,npcs,settings.rotateMinimap,pages);
  }
  function setPanel(next:Panel,content="") {
    panel=next;
    overlay.dataset.panel=next??"";
    overlay.hidden=next===null;
    if (next) {
      sheet.setAttribute("aria-label",next==="map"?"Campus map":"Campus Shift");
      sheet.innerHTML=content;
      sheet.querySelector<HTMLElement>("button")?.focus({preventScroll:true});
      if(next==="map")bindAtlas(sheet);
    } else canvas.focus({preventScroll:true});
  }
  return {canvas,select,update,tell,caption,setPanel,get panel(){return panel;},showHUD(){hud.hidden=false;}};
}

export function startScreen(run:Run|null,settings:Settings,device:Device='keyboard') {
  const moveKeys=[settings.keys.forward,settings.keys.left,settings.keys.backward,settings.keys.right].map(keyName).join(' / ');
  const controls=device==='touch'
    ?'Left pad to move · drag anywhere to look · right pad to use, jump, sprint and crouch'
    :`${moveKeys} Move · Drag to look · ${keyName(settings.keys.jump)} Jump · ${keyName(settings.keys.interact)} Interact`;
  return `<p class="eyebrow">CMRCET · KANDLAKOYA, HYDERABAD</p>
    <h1>BUNK<span>//</span>BELL</h1><h2>Campus Shift</h2>
    <p class="intro">Make the most of a day out of class. Follow the bell, take odd jobs and keep one eye on the fictional Discipline Committee.</p>
    <div class="menu-actions">${run&&phase(run.minute)!=="Done"?'<button data-menu="resume-saved" class="primary">Continue shift <span>↗</span></button>':""}<button data-menu="start" ${run?'':'class="primary"'}>Start shift <small>30 min</small></button><button data-menu="express">Express shift <small>8 min</small></button><button data-menu="settings">Settings</button></div>
    <p class="controls">${controls}</p>`;
}
export function pauseScreen(run:Run) {
  return `<p class="eyebrow">${clock(run.minute)} · ${phase(run.minute).toUpperCase()}</p><h2>Shift paused</h2>
    <div class="menu-actions"><button data-menu="close" class="primary">Resume shift</button><button data-menu="jobs">Jobs</button><button data-menu="settings">Settings</button><button data-menu="save-exit">Save and return to title</button><button data-menu="guide-replay">Replay quick-start tips</button></div>`;
}
export function shopScreen(run:Run) {
  const bag=run.bag??4;
  const buttons=items.map(item=>`<button class="item-row" data-buy="${item.id}" ${run.coins<item.cost||run.inventory.length>=bag?"disabled":""}>
  <strong>${item.name} <small>${item.cost} coins</small></strong><span>${item.detail}</span></button>`).join("");
  return `<p class="eyebrow">CANTEEN · ${run.coins} COINS</p><h2>Chai counter</h2><p>Pick up a boost. Use items in the order you bought them. Bag ${run.inventory.length}/${bag}.</p><div class="shop-grid">${buttons}</div><button data-menu="close" class="primary">Back to campus</button>`;
}
export function contractScreen(run:Run,id:CampusJobId) {
  const j=campusJobs.find(j=>j.id===id)!;
  return `<p class="eyebrow">CAMPUS FAVOURS · ${j.track.toUpperCase()}</p><h2>${j.title}</h2><p>${j.brief}</p><p>${j.reward} coins + 10 Cred · Earn a campus contact on the first finish.</p><div class="menu-actions">${j.choices.map((text,route)=>`<button data-contract="${j.id}:${route}" ${canChoose(run,j.id,route)?'':'disabled'}>${text}${canChoose(run,j.id,route)?'':' · Requires Student Network'}</button>`).join('')}<button data-menu="close">Not now</button></div>`;
}
export function jobsScreen(run:Run) {
  const f=run.fest;
  const day=dayModifiers(run.eventDay??'ordinary');
  const tech=f?`<article class="fest-card"><strong>${fest.title}</strong><small>${routesFest[f.route]} · Tech Club rep ${run.techRep??0}</small><p>${f.result==='active'?`${festTarget(run)?.label??'Set-up in progress'} · ${[1,2].filter(bit=>!!(f.delivered&bit)).length}/2 delivered. Due ${clock(festDeadline(run))}. Early bonus before 13:00. Optional spare cable in the library.`:f.result==='full'?'Setup complete. Thanks for helping the club.':f.result==='partial'?'The club used what arrived. Partial reward recorded.':f.result==='expired'?'Setup window closed.':'You left the setup. No penalty.'}</p>${f.result==='active'?'<button data-fest="abandon">Leave setup</button>':''}</article>`:
    festOffer(run)?`<article class="fest-card"><strong>${fest.title}</strong><small>Routes available until ${clock(tuning.techFest.offerUntil)}</small><p>Block 1 needs an adapter and a poster roll. Choose a route to lock in its deadline. Early bonus before 13:00.</p><div class="fest-choices"><button data-fest="volunteer">Volunteer · lower attention · due ${clock(proposedFestDeadline(run,'volunteer'))}</button><button data-fest="fast">Fast · noisy service ramp · due ${clock(proposedFestDeadline(run,'fast'))}</button><button data-fest="social" ${allowSocial(run)?'':'disabled'}>Social · ${allowSocial(run)?`ask a friend · due ${clock(proposedFestDeadline(run,'social'))}`:'needs 10 Cred or Tech Club rep'}</button></div></article>`:'';
  const contacts=campusJobs.map(j=>`${j.track}: ${run.contacts?.[j.id]?'earned':'open'}`).join(' · ');
  const favours=campusJobs.map(j=>{
    const r=run.campusJobs?.[j.id],target=campusJobTarget(run,j.id);
    return `<article><strong>${j.title}</strong><small>${r?.outcome==='active'?target?.label:r?.outcome==='complete'?'Complete':r?.outcome==='expired'?'Expired':r?.outcome==='left'?'Left unfinished':offered(run,j.id)?'Talk at the marked campus spot':'Off shift'}</small><p>${j.brief}</p>${target?`<button data-campus-track="${j.id}">Track</button> <button data-campus-leave="${j.id}">Leave job</button>`:''}</article>`;
  }).join('');
  return `<p class="eyebrow">JOBS · ${run.cred} CAMPUS CRED</p><h2>Crew noticeboard</h2><p class="day-note" data-day="${run.eventDay??'ordinary'}">${day.label} · ${day.detail}</p><p>${contacts}</p><div class="jobs">${tech}${quests.map((q,i)=>`<article><strong>${q.title}</strong><small>${["Available","Find the item","Deliver the item","Complete"][run.quest[i]]} · ${q.reward} coins</small><p>${q.instruction}</p>${run.quest[i]===1||run.quest[i]===2?`<button data-track="${i}" ${run.trackedQuest===i?'disabled':''}>${run.trackedQuest===i?'Tracking':'Track on map'}</button>`:''}</article>`).join("")}${favours}</div><button class="primary" data-menu="close">Back to campus</button>`;
}
export function doneScreen(run:Run,result:ShiftResult,earned:UnlockId[],next:{id:UnlockId;name:string;detail:string}|null,lifetime:Progress) {
  const verdict=result.catches===0?'Not one confrontation. A clean shift.':result.catches===1?'One confrontation, and you carried on anyway.':`${result.catches} confrontations. The committee knows your face now.`;
  const gained=earned.map(id=>unlocks.find(unlock=>unlock.id===id)!).filter(Boolean);
  const totalJobs=quests.length+campusJobs.length;
  const day=dayModifiers(result.day);
  return `<p class="eyebrow">16:00 · LAST BELL</p><h2>Shift complete</h2>
  <div class="results"><strong>${result.score}</strong><span>Bunk Score · best ${lifetime.best}</span></div>
  <p class="results-note">${verdict}</p>
  <p class="day-note" data-day="${result.day}">${day.label} · ${day.detail}</p>
  <dl class="shift-summary"><div><dt>Classes bunked</dt><dd>${result.windows}</dd></div><div><dt>Coins in pocket</dt><dd>${result.coins}</dd></div><div><dt>Jobs finished</dt><dd>${result.jobs}/${totalJobs}</dd></div><div><dt>Lost pages</dt><dd>${result.pages}/5</dd></div><div><dt>Campus Cred</dt><dd>${result.cred}</dd></div><div><dt>Places found</dt><dd>${result.places}</dd></div><div><dt>Confrontations</dt><dd>${result.catches}</dd></div><div><dt>Peak Heat</dt><dd>${result.bestHeat}</dd></div></dl>
  <p>Campus contacts: ${campusJobs.filter(j=>run.contacts?.[j.id]).map(j=>j.track).join(' · ')||'None yet'}</p>
  <section class="unlock-card"><small>${gained.length?'UNLOCKED THIS SHIFT':'NOTHING NEW THIS SHIFT'}</small>${gained.map(unlock=>`<div class="unlock"><strong>${unlock.name}</strong><span>${unlock.detail}</span></div>`).join('')||'<p>Finish three jobs, stay clean of confrontations, or collect the whole yearbook to open the next one.</p>'}${next?`<p class="next-unlock">Next up · <strong>${next.name}</strong> ${next.detail}</p>`:'<p class="next-unlock">Everything is unlocked. Go for a higher score.</p>'}</section>
  <p class="lifetime">Shift ${lifetime.shifts} · lifetime ${lifetime.totalScore} Bunk Score</p>
  <div class="menu-actions"><button data-menu="again" class="primary">Play another shift</button><button data-menu="save-exit">Return to title</button></div>`;
}
export function settingsScreen(s:Settings,waiting:Action|null,remapping=false) {
  function check(key:keyof Settings,name:string) {return `<label class="setting"><span>${name}</span><input type="checkbox" data-setting="${key}" ${s[key]?"checked":""}></label>`;}
  function range(key:keyof Settings,name:string,min:number,max:number) {return `<label class="setting"><span>${name}</span><input type="range" aria-label="${name}" data-setting="${key}" min="${min}" max="${max}" step=".05" value="${s[key]}"></label>`;}
  return `<p class="eyebrow">CAMPUS SHIFT</p><h2>Settings</h2><div class="settings">
  ${range("sensitivity","Mouse sensitivity",.3,2.8)}${range("fov","Field of view",51,78)}${range("padSensitivity","Gamepad look sensitivity",.3,2.8)}
  ${check("lookLock","Click to lock mouse")}${check("invertX","Invert horizontal view")}${check("invertY","Invert vertical view")}${check("crouchToggle","Toggle crouch")}
  ${check("captions","Sound captions")}${check("reducedMotion","Reduce camera motion")}${check("rotateMinimap","Rotate minimap with player")}${check('reducedHudMotion','Reduce HUD motion')}${range('awarenessScale','Awareness cue size',.8,1.5)}${check("contrast","High contrast HUD")}${range("scale","UI text scale",.85,1.35)}
  ${range("master","Master volume",0,1)}${range('music','Music volume',0,1)}${range("effects","Effects volume",0,1)}${range("ambience","Ambience volume",0,1)}
  <label class="setting"><span>Touch controls</span><select data-setting="touch">${[['auto','Auto (this device)'],['on','Always on'],['off','Off']].map(([value,text])=>`<option value="${value}" ${value===s.touch?"selected":""}>${text}</option>`).join("")}</select></label>
  <label class="setting"><span>Render quality</span><select data-setting="quality">${["low","medium","high"].map(q=>`<option ${q===s.quality?"selected":""}>${q}</option>`).join("")}</select></label>
  <p class="setting gfx-line"><span>Graphics path</span><b id="gfx-path">—</b></p>
  <label class="setting"><span>Student outfit</span><select data-setting="outfit">${["Classic teal / plum","Brick / navy","Slate / tan","Sand / maroon","Pine / olive","Berry / plum","Blue / navy","Cream / tan","Campus hoodie / backpack"].map((q,i)=>`<option value="${i}" ${i===s.outfit?"selected":""}>${q}</option>`).join("")}</select></label>
  </div><details ${waiting||remapping?"open":""}><summary>Keyboard remapping</summary><p>Press a key to bind it. Conflicts swap bindings; Escape always backs out.</p><div class="settings">${(Object.keys(labels) as Action[]).map(key=>`<div class="setting"><span>${labels[key]}</span><button data-bind="${key}" aria-label="Remap ${labels[key]}">${waiting===key?"Press a key":keyName(s.keys[key])}</button></div>`).join("")}</div></details><p class="asset-credit">Crowd art: <a href="https://vinish.dev/free-3d-models/casual-people" target="_blank" rel="noopener noreferrer">Casual People by vinish.dev</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Atlased, simplified and recolored for this game.</p><button class="primary" data-menu="settings-back">Back</button>`;
}
export function itemName(id:Item) {return items.find(item=>item.id===id)?.name;}
