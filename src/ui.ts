import { items, type Item } from "./data/tuning.ts";
import { clock, effectOn, multiplier, nextBell, phase, questPosition, scored, type Run } from "./rules.ts";
import { distance, distraction, pulses, quests, shop, solids, zone, type Point } from "./site.ts";
import { keyName, labels, type Action, type Settings } from "./settings.ts";

export type Panel="start"|"pause"|"settings"|"jobs"|"shop"|"done"|null;
export type Target={name:string; type:"job"|"pulse"|"shop"|"distraction"; index:number; distance:number};

export function nearby(run:Run):Target|null {
  const targets:Target[]=[];
  for(const [index,q] of quests.entries()) {
    const p=questPosition(run,index);
    if(p) targets.push({name:[`Talk · ${q.title}`,`Pick up ${q.prop}`,`Deliver ${q.prop}`][run.quest[index]],type:"job",index,distance:distance(run.player,p)});
  }
  pulses.forEach((p,index)=>targets.push({name:run.nodes[index].stock ? `Collect Pulse · ${run.nodes[index].stock} stored` : "Pulse is recharging",type:"pulse",index,distance:distance(run.player,p)}));
  targets.push({name:"Browse chai kiosk",type:"shop",index:0,distance:distance(run.player,shop)});
  targets.push({name:"Tap loose tin · distraction",type:"distraction",index:0,distance:distance(run.player,distraction)});
  return targets.filter(t=>t.distance<=2.5).sort((a,b)=>a.distance-b.distance)[0]??null;
}

export function mountUI(root:HTMLElement) {
  root.innerHTML=`
    <canvas id="game" aria-label="Third-person campus gameplay" tabindex="0"></canvas>
    <div id="hud" hidden>
      <header class="top-left"><div class="clock-paper"><span id="time">09:10</span><span id="phase">CLASS</span></div><div class="next-bell" id="bell">Next bell 10:10</div></header>
      <div class="top-right"><div class="score-paper"><span>BUNK SCORE<strong id="score">0</strong></span><span>COINS<strong id="coins">20</strong></span><span>CRED<strong id="cred">0</strong></span></div><div class="heat" id="heat">HEAT 0 · ×1.00</div></div>
      <div id="awareness" hidden><div><strong id="aware-text">NOTICED</strong><b id="aware-number">0</b></div><progress id="aware-meter" max="100"></progress></div>
      <div id="toast" role="status" aria-live="polite" hidden></div>
      <aside class="objective"><small id="area">COURTYARD</small><p id="objective"></p></aside>
      <div id="map-box"><div class="map-title">CAMPUS MAP <span>N ↑</span></div><canvas id="map" width="220" height="201" aria-label="Campus map"></canvas></div>
      <div class="interaction"><button id="prompt" type="button" hidden></button><div id="caption" aria-live="polite" hidden></div></div>
      <output id="perf" hidden></output>
      <div class="bottom-right"><div id="item" hidden></div><button id="pause" class="mini-button" type="button" aria-label="Pause">Ⅱ <span>PAUSE</span></button></div>
      <div id="touch"><div class="dpad"><button data-hold="forward" aria-label="Move forward">↑</button><button data-hold="left" aria-label="Move left">←</button><button data-hold="backward" aria-label="Move back">↓</button><button data-hold="right" aria-label="Move right">→</button></div><div class="touch-actions"><button data-hold="crouch">Crouch</button><button data-hold="sprint">Sprint</button><button data-action="interact">Use</button></div></div>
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
  let mapVisible=true;
  function tell(message:string,length=4.8) {
    const value=select("toast"); value.textContent=message; value.hidden=false; toastUntil=performance.now()+length*1000;
  }
  function caption(message:string) {
    const value=select("caption"); value.textContent=message; value.hidden=false; captionUntil=performance.now()+3500;
  }
  function mapDraw(run:Run,npcs:{p:Point;active:boolean}[]) {
    const W=220,H=201;
    const x=(v:number)=>10+(v+32)/64*(W-20);
    const y=(v:number)=>9+(34-v)/62*(H-20);
    const rect=(a:number,b:number,w:number,d:number,color:string)=>{
      mapContext.fillStyle=color;mapContext.fillRect(x(a-w/2),y(b+d/2),w/64*(W-20),d/62*(H-20));
    };
    const dot=(p:Point,color:string,r=3)=>{
      mapContext.fillStyle=color;mapContext.beginPath();mapContext.arc(x(p.x),y(p.z),r,0,Math.PI*2);mapContext.fill();
    };
    mapContext.clearRect(0,0,W,H);
    rect(0,4,62,58,"#2e453c");rect(0,27.9,55.5,11.5,"#bcb399");
    rect(0,3,25,44,"#54665c");rect(-24,5.5,14,15,"#557c72");rect(22,2,14,18,"#926043");
    for(const b of solids) if(b.w>1 || b.d>1) rect(b.x,b.z,b.w,b.d,b.high<1.5?"#243a32":"#d0bd9a");
    mapContext.font="bold 8px system-ui"; mapContext.fillStyle="#f5e6bf"; mapContext.textAlign="center";
    for(const [label,px,pz] of [["ACADEMIC",0,29],["CHAI",-24,0],["COURT",22,-1]] as const) mapContext.fillText(label,x(px),y(pz));
    pulses.forEach((p,i)=>{if(run.nodes[i].stock)dot(p,"#fdcc61",3.2);});
    quests.forEach((q,i)=>{
      const p=questPosition(run,i); if(!p)return;
      mapContext.fillStyle=q.color;mapContext.fillRect(x(p.x)-2.4,y(p.z)-2.4,4.8,4.8);
    });
    if (effectOn(run,"proxy")) npcs.forEach(n=>{if(n.active&&distance(n.p,run.player)<25)dot(n.p,"#fa9568",3.7);});
    mapContext.save(); mapContext.translate(x(run.player.x),y(run.player.z));mapContext.rotate(run.heading);
    mapContext.beginPath();mapContext.moveTo(0,-7);mapContext.lineTo(-5,5);mapContext.lineTo(0,3);mapContext.lineTo(5,5);mapContext.closePath();
    mapContext.fillStyle="#fff3c7";mapContext.strokeStyle="#19202b";mapContext.lineWidth=1.3;mapContext.fill();mapContext.stroke();mapContext.restore();
  }
  function update(run:Run,danger:number,npcs:{p:Point;active:boolean}[],settings:Settings,nearCrowd:number) {
    select("time").textContent=clock(run.minute);
    const current=phase(run.minute);
    select("phase").textContent=current.toUpperCase();
    select("bell").textContent=current==="Done"?"Campus closed":`Next bell ${clock(nextBell(run.minute))}`;
    select("score").textContent=String(scored(run));
    select("coins").textContent=String(run.coins);
    select("cred").textContent=String(run.cred);
    select("heat").textContent=`HEAT ${Math.floor(run.heat)} · ×${multiplier(run).toFixed(2)}`;
    select("area").textContent=zone(run.player).toUpperCase();
    select("awareness").hidden=danger<8;
    select("aware-text").textContent=danger>=70?"!  DC APPROACHING":danger>=45?"?  DC INVESTIGATING":"•  DC SUSPICION";
    select("aware-number").textContent=String(Math.floor(danger));
    select<HTMLProgressElement>("aware-meter").value=danger;
    const active=run.quest.findIndex(p=>p===1||p===2);
    select("objective").textContent=active>=0 ? `${quests[active].title} · ${run.quest[active]===1?"Find":"Deliver"} ${quests[active].prop}`
      : run.elapsed<20 ? "Walk to the gold marker to meet the event crew." : current==="Lunch" && nearCrowd>=2 ? "Lunch crowd · lower exposure" : run.quest.every(q=>q===3) ? "All jobs done. Keep moving until the last bell." : "Follow a job marker or collect a Campus Pulse.";
    const target=nearby(run);
    select("prompt").hidden=!target;
    select("prompt").textContent=target?`[${keyName(settings.keys.interact)}]  ${target.name}`:"";
    const held=items.find(item=>item.id===run.inventory[0]);
    const currentItem=items.find(item=>item.id===run.effect?.id);
    select("item").hidden=!held&&!currentItem;
    select("item").textContent=currentItem&&run.effect?`${currentItem.name} · ${Math.ceil(run.effect.expires-run.elapsed)}s`:
      held?`[${keyName(settings.keys.item)}] ${held.name}`:"";
    if(performance.now()>=toastUntil)select("toast").hidden=true;
    if(performance.now()>=captionUntil || !settings.captions)select("caption").hidden=true;
    if(mapVisible)mapDraw(run,npcs);
  }
  function setPanel(next:Panel,content="") {
    panel=next;
    overlay.hidden=next===null;
    if (next) {
      sheet.innerHTML=content;
      sheet.querySelector<HTMLElement>("button")?.focus({preventScroll:true});
    } else canvas.focus({preventScroll:true});
  }
  return {canvas,select,update,tell,caption,setPanel,get panel(){return panel;},showHUD(){hud.hidden=false;},toggleMap(){mapVisible=!mapVisible;select("map-box").hidden=!mapVisible;}};
}

export function startScreen(run:Run|null) {
  return `<p class="eyebrow">CMRCET · KANDLAKOYA, HYDERABAD</p>
    <h1>BUNK<span>//</span>BELL</h1><h2>Campus Shift</h2>
    <p class="intro">Make the most of a day out of class. Follow the bell, take odd jobs and keep one eye on the fictional Discipline Committee.</p>
    <div class="menu-actions">${run&&phase(run.minute)!=="Done"?'<button data-menu="resume-saved" class="primary">Continue shift <span>↗</span></button>':""}<button data-menu="start" ${run?'':'class="primary"'}>Start shift <small>30 min</small></button><button data-menu="express">Express shift <small>8 min</small></button><button data-menu="settings">Settings</button></div>
    <p class="controls">WASD Move · drag to look · Shift Sprint · C Crouch · E Interact</p>`;
}
export function pauseScreen(run:Run) {
  return `<p class="eyebrow">${clock(run.minute)} · ${phase(run.minute).toUpperCase()}</p><h2>Shift paused</h2>
    <div class="menu-actions"><button data-menu="close" class="primary">Resume shift</button><button data-menu="jobs">Jobs</button><button data-menu="settings">Settings</button><button data-menu="save-exit">Save and return to title</button></div>`;
}
export function shopScreen(run:Run) {
  const buttons=items.map(item=>`<button class="item-row" data-buy="${item.id}" ${run.coins<item.cost||run.inventory.length>=4?"disabled":""}>
  <strong>${item.name} <small>${item.cost} coins</small></strong><span>${item.detail}</span></button>`).join("");
  return `<p class="eyebrow">CANTEEN · ${run.coins} COINS</p><h2>Chai counter</h2><p>Pick up a boost. Use items in the order you bought them. Bag ${run.inventory.length}/4.</p><div class="shop-grid">${buttons}</div><button data-menu="close" class="primary">Back to campus</button>`;
}
export function jobsScreen(run:Run) {
  return `<p class="eyebrow">JOBS · ${run.cred} CAMPUS CRED</p><h2>Crew noticeboard</h2><div class="jobs">${quests.map((q,i)=>`<article><strong>${q.title}</strong><small>${["Available","Find the item","Deliver the item","Complete"][run.quest[i]]} · ${q.reward} coins</small><p>${q.instruction}</p></article>`).join("")}</div><button class="primary" data-menu="close">Back to campus</button>`;
}
export function doneScreen(run:Run) {
  return `<p class="eyebrow">16:00 · LAST BELL</p><h2>Shift complete</h2><div class="results"><strong>${scored(run)}</strong><span>Bunk Score</span></div>
  <p>${run.quest.filter(q=>q===3).length}/3 jobs · ${run.windows} scoring windows · ${run.catches} confrontations · ${run.cred} Campus Cred</p>
  <div class="menu-actions"><button data-menu="again" class="primary">Play another shift</button><button data-menu="save-exit">Return to title</button></div>`;
}
export function settingsScreen(s:Settings,waiting:Action|null,remapping=false) {
  function check(key:keyof Settings,name:string) {return `<label class="setting"><span>${name}</span><input type="checkbox" data-setting="${key}" ${s[key]?"checked":""}></label>`;}
  function range(key:keyof Settings,name:string,min:number,max:number) {return `<label class="setting"><span>${name}</span><input type="range" aria-label="${name}" data-setting="${key}" min="${min}" max="${max}" step=".05" value="${s[key]}"></label>`;}
  return `<p class="eyebrow">CAMPUS SHIFT</p><h2>Settings</h2><div class="settings">
  ${range("sensitivity","Mouse sensitivity",.3,2.8)}${range("padSensitivity","Gamepad look sensitivity",.3,2.8)}
  ${check("lookLock","Click to lock mouse")}${check("invertX","Invert horizontal view")}${check("invertY","Invert vertical view")}${check("crouchToggle","Toggle crouch")}
  ${check("captions","Sound captions")}${check("reducedMotion","Reduce camera motion")}${check("contrast","High contrast HUD")}${range("scale","UI text scale",.85,1.35)}
  ${range("master","Master volume",0,1)}${range("effects","Effects volume",0,1)}${range("ambience","Ambience volume",0,1)}
  <label class="setting"><span>Render quality</span><select data-setting="quality">${["low","medium","high"].map(q=>`<option ${q===s.quality?"selected":""}>${q}</option>`).join("")}</select></label>
  <label class="setting"><span>Student outfit</span><select data-setting="outfit">${["Teal / plum","Brick / navy","Slate / tan","Sand / maroon","Pine / olive","Berry / plum","Blue / navy","Cream / tan"].map((q,i)=>`<option value="${i}" ${i===s.outfit?"selected":""}>${q}</option>`).join("")}</select></label>
  </div><details ${waiting||remapping?"open":""}><summary>Keyboard remapping</summary><div class="settings">${(Object.keys(labels) as Action[]).map(key=>`<div class="setting"><span>${labels[key]}</span><button data-bind="${key}" aria-label="Remap ${labels[key]}">${waiting===key?"Press a key":keyName(s.keys[key])}</button></div>`).join("")}</div></details><button class="primary" data-menu="settings-back">Back</button>`;
}
export function itemName(id:Item) {return items.find(item=>item.id===id)?.name;}
