import { items, tuning, type Item } from "./data/tuning.ts";
import { clock, commonsStatus, effectOn, multiplier, nextBell, phase, questPosition, scored, type Run } from "./rules.ts";
import { approachBeds, campusMap } from "./data/plan.ts";
import { commonsCheckIn, diningShop, limit, distance, distraction, pulses, quests, shop, zone, type Point } from "./site.ts";
import { keyName, labels, type Action, type Settings } from "./settings.ts";

export type Panel="start"|"pause"|"settings"|"jobs"|"shop"|"map"|"done"|null;
export type Target={name:string; type:"job"|"pulse"|"shop"|"distraction"|"commons"; index:number; distance:number};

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
  const checkInDistance=distance(run.player,commonsCheckIn);
  if(checkInDistance<=tuning.commons.range)targets.push({name:commonsStatus(run,awareness).label,type:"commons",index:0,distance:checkInDistance});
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
      <div id="map-box"><button type="button" class="map-title" data-menu="map" aria-label="Open campus map">CAMPUS MAP <kbd id="map-key">M</kbd></button><canvas id="map" width="224" height="167" aria-label="Campus map"></canvas></div>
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
  function tell(message:string,length=4.8) {
    const value=select("toast"); value.textContent=message; value.hidden=false; toastUntil=performance.now()+length*1000;
  }
  function caption(message:string) {
    const value=select("caption"); value.textContent=message; value.hidden=false; captionUntil=performance.now()+3500;
  }
  function mapDraw(run:Run,npcs:{p:Point;active:boolean}[]) {
    const W=map.width,H=map.height;
    const metres=Math.min((W-16)/(limit.north-limit.south),(H-15)/(limit.east-limit.west));
    const x=(z:number)=>W*.5-((z-(limit.north+limit.south)*.5)*metres);
    const y=(v:number)=>H*.5-v*metres;
    const layers={roof:"#a29b84",green:"#496052",social:"#66817a",sport:"#96684e",path:"#7d7b66"};
    const dot=(p:Point,color:string,r=3)=>{
      mapContext.fillStyle=color;mapContext.beginPath();mapContext.arc(x(p.z),y(p.x),r,0,Math.PI*2);mapContext.fill();
    };
    mapContext.fillStyle="#273a36";
    mapContext.fillRect(0,0,W,H);
    mapContext.strokeStyle="#82908126";
    for(let n=-32;n<=64;n+=8) {
      mapContext.beginPath();
      mapContext.moveTo(x(n),6);mapContext.lineTo(x(n),H-6);mapContext.stroke();
    }
    for(const layer of campusMap){
      const xx=x(layer.z)-layer.d*metres/2,yy=y(layer.x)-layer.w*metres/2;
      mapContext.fillStyle=layers[layer.kind];
      mapContext.fillRect(xx,yy,layer.d*metres,layer.w*metres);
      mapContext.strokeStyle="#0c2426";mapContext.lineWidth=.7;
      mapContext.strokeRect(xx,yy,layer.d*metres,layer.w*metres);
    }
    for(const p of approachBeds){
      mapContext.fillStyle="#78916a";
      mapContext.fillRect(x(p.z)-p.d*metres/2,y(p.x)-p.w*metres/2,p.d*metres,p.w*metres);
    }
    mapContext.font="750 8px system-ui";
    mapContext.fillStyle="#fff0cb";
    mapContext.textAlign="center";
    for(const layer of campusMap)if(layer.name)mapContext.fillText(layer.name,x(layer.z),y(layer.x)-2);
    pulses.forEach((p,i)=>{if(run.nodes[i].stock)dot(p,"#fdcc61",3.2);});
    quests.forEach((q,i)=>{
      const p=questPosition(run,i); if(!p)return;
      mapContext.fillStyle=q.color;mapContext.fillRect(x(p.z)-2.4,y(p.x)-2.4,4.8,4.8);
    });
    if (effectOn(run,"proxy")) npcs.forEach(n=>{if(n.active&&distance(n.p,run.player)<25)dot(n.p,"#fa9568",3.7);});
    mapContext.save(); mapContext.translate(x(run.player.z),y(run.player.x));mapContext.rotate(run.heading-Math.PI/2);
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
    const target=nearby(run,danger);
    select("objective").textContent=active>=0 ? `${quests[active].title} · ${run.quest[active]===1?"Find":"Deliver"} ${quests[active].prop}`
      : target?.type==="commons" ? "Student Commons · Club volunteers"
      : run.cred>=tuning.commons.cred && run.heat>=1 && commonsStatus(run,danger).available ? "Student Commons: check in to lower Heat."
      : run.elapsed<22 && run.cred===0 ? "Meet the event crew near the approach."
      : current==="Lunch" && nearCrowd>=2 ? "Blending with the lunch crowd"
      : run.quest.every(q=>q===3) ? "All jobs complete" : "";
    select("prompt").hidden=!target;
    select("prompt").textContent=target?`[${keyName(settings.keys.interact)}]  ${target.name}`:"";
    const held=items.find(item=>item.id===run.inventory[0]);
    const currentItem=items.find(item=>item.id===run.effect?.id);
    select("item").hidden=!held&&!currentItem;
    select("item").textContent=currentItem&&run.effect?`${currentItem.name} · ${Math.ceil(run.effect.expires-run.elapsed)}s`:
      held?`[${keyName(settings.keys.item)}] ${held.name}`:"";
    if(performance.now()>=toastUntil)select("toast").hidden=true;
    if(performance.now()>=captionUntil || !settings.captions)select("caption").hidden=true;
    select("map-key").textContent=keyName(settings.keys.map);
    mapDraw(run,npcs);
  }
  function setPanel(next:Panel,content="") {
    panel=next;
    overlay.dataset.panel=next??"";
    overlay.hidden=next===null;
    if (next) {
      sheet.setAttribute("aria-label",next==="map"?"Campus map":"Campus Shift");
      sheet.innerHTML=content;
      sheet.querySelector<HTMLElement>("button")?.focus({preventScroll:true});
      if(next==="map"){
        const frame=sheet.querySelector<HTMLElement>(".atlas-scroll")!;
        const player=sheet.querySelector<SVGGraphicsElement>("#atlas-player")!.getBoundingClientRect();
        const box=frame.getBoundingClientRect();
        frame.scrollLeft=player.left+player.width/2-box.left-box.width/2;
        frame.scrollTop=player.top+player.height/2-box.top-box.height/2;
      }
    } else canvas.focus({preventScroll:true});
  }
  return {canvas,select,update,tell,caption,setPanel,get panel(){return panel;},showHUD(){hud.hidden=false;}};
}

export function startScreen(run:Run|null) {
  return `<p class="eyebrow">CMRCET · KANDLAKOYA, HYDERABAD</p>
    <h1>BUNK<span>//</span>BELL</h1><h2>Campus Shift</h2>
    <p class="intro">Make the most of a day out of class. Follow the bell, take odd jobs and keep one eye on the fictional Discipline Committee.</p>
    <div class="menu-actions">${run&&phase(run.minute)!=="Done"?'<button data-menu="resume-saved" class="primary">Continue shift <span>↗</span></button>':""}<button data-menu="start" ${run?'':'class="primary"'}>Start shift <small>30 min</small></button><button data-menu="express">Express shift <small>8 min</small></button><button data-menu="settings">Settings</button></div>
    <p class="controls">WASD Move · Click or drag to look · Shift Sprint · C Crouch · E Interact</p>`;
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
  <dl class="shift-summary"><div><dt>Jobs</dt><dd>${run.quest.filter(q=>q===3).length}/3</dd></div><div><dt>Scoring windows</dt><dd>${run.windows}</dd></div><div><dt>Confrontations</dt><dd>${run.catches}</dd></div><div><dt>Campus Cred</dt><dd>${run.cred}</dd></div></dl>
  <div class="menu-actions"><button data-menu="again" class="primary">Play another shift</button><button data-menu="save-exit">Return to title</button></div>`;
}
export function settingsScreen(s:Settings,waiting:Action|null,remapping=false) {
  function check(key:keyof Settings,name:string) {return `<label class="setting"><span>${name}</span><input type="checkbox" data-setting="${key}" ${s[key]?"checked":""}></label>`;}
  function range(key:keyof Settings,name:string,min:number,max:number) {return `<label class="setting"><span>${name}</span><input type="range" aria-label="${name}" data-setting="${key}" min="${min}" max="${max}" step=".05" value="${s[key]}"></label>`;}
  return `<p class="eyebrow">CAMPUS SHIFT</p><h2>Settings</h2><div class="settings">
  ${range("sensitivity","Mouse sensitivity",.3,2.8)}${range("fov","Field of view",51,78)}${range("padSensitivity","Gamepad look sensitivity",.3,2.8)}
  ${check("lookLock","Click to lock mouse")}${check("invertX","Invert horizontal view")}${check("invertY","Invert vertical view")}${check("crouchToggle","Toggle crouch")}
  ${check("captions","Sound captions")}${check("reducedMotion","Reduce camera motion")}${check("contrast","High contrast HUD")}${range("scale","UI text scale",.85,1.35)}
  ${range("master","Master volume",0,1)}${range("effects","Effects volume",0,1)}${range("ambience","Ambience volume",0,1)}
  <label class="setting"><span>Render quality</span><select data-setting="quality">${["low","medium","high"].map(q=>`<option ${q===s.quality?"selected":""}>${q}</option>`).join("")}</select></label>
  <label class="setting"><span>Student outfit</span><select data-setting="outfit">${["Classic teal / plum","Brick / navy","Slate / tan","Sand / maroon","Pine / olive","Berry / plum","Blue / navy","Cream / tan","Campus hoodie / backpack"].map((q,i)=>`<option value="${i}" ${i===s.outfit?"selected":""}>${q}</option>`).join("")}</select></label>
  </div><details ${waiting||remapping?"open":""}><summary>Keyboard remapping</summary><div class="settings">${(Object.keys(labels) as Action[]).map(key=>`<div class="setting"><span>${labels[key]}</span><button data-bind="${key}" aria-label="Remap ${labels[key]}">${waiting===key?"Press a key":keyName(s.keys[key])}</button></div>`).join("")}</div></details><button class="primary" data-menu="settings-back">Back</button>`;
}
export function itemName(id:Item) {return items.find(item=>item.id===id)?.name;}
