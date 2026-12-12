import { campusNorth } from './data/plan.ts';
import { worldLandmarks, worldLimit, type LandmarkType } from './data/world.ts';
import { distance, diningShop, pulses, shop, type Point } from './site.ts';
import { effectOn, type Run } from './rules.ts';
import { questMarkerConfig, questMarkers } from './quest-markers.ts';
import { lostPages, type Pages } from './collectibles.ts';
import { keyName } from './settings.ts';

const scale=7.2, margin=48;
const W=(worldLimit.east-worldLimit.west)*scale+2*margin,H=(worldLimit.north-worldLimit.south)*scale+2*margin;
export const mapPoint=(p:Point)=>({x:margin+(p.x-worldLimit.west)*scale,y:margin+(worldLimit.north-p.z)*scale});
export const mapHeading=(heading:number)=>heading*180/Math.PI;
const colors:Record<LandmarkType,string>={ACADEMIC:'#395754',LIBRARY:'#46627a',CANTEEN:'#b47b52',LAWN:'#97ae78',SPORTS:'#658a81',GROUND:'#789363',SOCIAL:'#ab8666',CIRCULATION:'#dfcdb0'};
const miniColors:Record<LandmarkType,string>={ACADEMIC:'#718d80',LIBRARY:'#78a0ac',CANTEEN:'#987356',LAWN:'#536e49',SPORTS:'#56817e',GROUND:'#435f40',SOCIAL:'#858165',CIRCULATION:'#7c806b'};
const roof=(kind:LandmarkType)=>['ACADEMIC','LIBRARY','CANTEEN','SOCIAL'].includes(kind);
const svgPoint=(p:Point)=>{const v=mapPoint(p);return `${v.x},${v.y}`;};
const at=(p:Point,markup:string)=>{const v=mapPoint(p);return `<g transform="translate(${v.x} ${v.y})">${markup}</g>`;};
const note=(text:string,y=0)=>`<text class="landmark minor" y="${y}">${text}</text>`;
const diamond='M0 -8L8 0L0 8L-8 0Z';
const playerTriangle='M0 -12L8 7L0 4L-8 7Z';
const viewPort=`0 0 ${W} ${H}`;
const mapBorderAt=mapPoint({x:worldLimit.west,z:worldLimit.north});
const mapBase=`<defs><pattern id="plan-grid" x="${margin}" y="${margin}" width="${scale*5}" height="${scale*5}" patternUnits="userSpaceOnUse"><path d="M36 0H0V36" fill="none" stroke="#b5b498" opacity=".32"/></pattern></defs>
  <rect width="${W}" height="${H}" fill="#f0e7d1"/><rect x="${mapBorderAt.x}" y="${mapBorderAt.y}" width="${W-margin*2}" height="${H-margin*2}" fill="#dedcc1" stroke="#98a58c"/>
  <rect width="${W}" height="${H}" fill="url(#plan-grid)"/>
  <g transform="translate(${W-80} 85)"><text class="landmark minor" y="-23">N</text><path transform="rotate(${Math.atan2(campusNorth.x,campusNorth.z)*180/Math.PI})" d="M0 -16L7 12L0 7L-7 12Z" fill="#24463f"/></g>
  <g transform="translate(${W-151} ${H-28})"><path d="M0 -6V0H72V-6" stroke="#25463d" stroke-width="1.5" fill="none"/><text class="landmark minor" x="36" y="12">10 game m</text></g>`;

export function mapScreen(run:Run,guards:{p:Point;active:boolean}[],key:string,pages?:Pages) {
  const markers=questMarkers(run);
  const tracked=markers.find(m=>m.state==='TRACKED');
  const landmarks=worldLandmarks.map(l=>{
    const known=!l.discoverable||run.discovered?.includes(l.id);
    const p=l.worldBounds;
    const text=l.shortName?(l.id==='MAIN_CIRCULATION'?'Public entry':l.displayName):'';
    const labelAt=l.id==='SOCIAL_COMMONS'?{x:p.x+2.7,z:p.z}:l.id==='NORTH_LAWN'?{x:p.x,z:p.z+.7}:l.id==='MAIN_CIRCULATION'?{x:p.x,z:-20}:p;
    return `<g data-landmark="${l.id}" data-confidence="${l.confidence}" class="${known?'charted':'uncharted'}"><title>${l.displayName} · ${known?'Explored':'Not visited'} · ${l.confidence.replaceAll('_',' ').toLowerCase()}</title>
      <polygon points="${l.mapShape.map(svgPoint).join(' ')}" fill="${colors[l.type]}" stroke="#4a6252" stroke-width="${roof(l.type)?1.4:.8}"/>
      ${text?at(labelAt,`<text class="landmark ${roof(l.type)?'roof-label':''} ${l.type==='SOCIAL'||l.type==='LAWN'?'minor':''}">${text}</text>${known&&l.discoverable?'<circle cx="0" cy="14" r="2" fill="#f8efd8"/>':''}`):''}</g>`;
  }).join('');
  const jobMarkers=markers.map(m=>at(m.p,`<g data-job-state="${m.state}"><title>${m.title} · ${m.state.toLowerCase()}</title>${m.state==='COMPLETED'?'<circle r="8" fill="#e7dfc4"/><path d="m-3 0 2 2 5-5" stroke="#426459" fill="none" stroke-width="2"/>':m.state==='FAILED'?'<circle r="8" fill="#e7dfc4"/><path d="m-3-3 6 6m0-6-6 6" stroke="#784b40" fill="none" stroke-width="2"/>':`<path d="${diamond}" fill="${m.state==='AVAILABLE'?'#f2e9cf':m.color}" stroke="#374a3a" stroke-width="${m.state==='TRACKED'?2.8:1.65}"/>`}${m.state==='TRACKED'?'<circle r="13" fill="none" stroke="#f9e9a7" stroke-width="1.5"/>':''}</g>`)).join('');
  const proxy=effectOn(run,'proxy');
  return `<header class="atlas-head"><div><p class="eyebrow">CMRCET · FIELD MAP</p><h2>Campus map</h2></div><button type="button" data-menu="close" aria-label="Close campus map">Close <kbd>${keyName(key)}</kbd></button></header>
  <div class="atlas-scroll" tabindex="0" aria-label="Campus plan; drag or use arrow keys to pan"><svg viewBox="${viewPort}" role="img" aria-label="Playable CMRCET plan with Block 1, Block 2, north and south lawns, a library and sports grounds">${mapBase}${landmarks}
    <g data-atlas-layer="jobs">${jobMarkers}</g>
    <g data-atlas-layer="pulse">${pulses.map((p,i)=>at(p,`<title>Pulse Node ${i+1} · ${run.nodes[i].stock?'Charged':'Recharging'}</title><circle r="6.5" fill="${run.nodes[i].stock?'#ffe19a':'#dddac7'}" stroke="#66542d" stroke-width="1.8"/>`)).join('')}</g>
    <g data-atlas-layer="pages">${pages?lostPages.map((pg,i)=>pages[i].taken?'':at(pg.p,`<title>Lost page · ${pg.label}</title><rect x="-5" y="-6.5" width="10" height="13" rx="1.5" fill="#fff3d0" stroke="#8a6d2f" stroke-width="1.6"/><path d="M-2.5 -2h5M-2.5 1.2h5" stroke="#c9a545" stroke-width="1.2"/>`)).join(''):''}</g>
    <g data-atlas-layer="shop">${[shop,diningShop].map(p=>at(p,'<title>Boost shop</title><rect x="-8" y="-6" width="16" height="12" rx="2" fill="#edf1d9" stroke="#385954" stroke-width="1.6"/><path d="M-3 1h6M0 -2v6" stroke="#385954" stroke-width="1.6"/>')).join('')}</g>
    ${proxy?guards.filter(g=>g.active&&distance(g.p,run.player)<25).map(g=>at(g.p,'<rect x="-6" y="-6" width="12" height="12" fill="#fa9568" stroke="#633427"/>')).join(''):''}
    ${at(run.player,`<g id="atlas-player" transform="rotate(${mapHeading(run.heading)})"><path d="${playerTriangle}" fill="#fff9e9" stroke="#1b4039" stroke-width="2.6"/></g>`)}
  </svg></div>
  <div class="atlas-tools"><div class="atlas-scale" role="group" aria-label="Map zoom"><button type="button" data-atlas-zoom="out" aria-label="Zoom out">−</button><output aria-live="polite" id="atlas-zoom">100%</output><button type="button" data-atlas-zoom="in" aria-label="Zoom in">+</button><button type="button" data-atlas-zoom="center">Locate</button></div>
  <div class="atlas-key" aria-label="Map legend"><span><i class="you"></i>You</span><label><input type="checkbox" data-atlas-filter="jobs" checked/> Jobs</label><label><input type="checkbox" data-atlas-filter="pulse" checked/> Pulse</label><label><input type="checkbox" data-atlas-filter="shop" checked/> Shops</label>${pages?'<label><input type="checkbox" data-atlas-filter="pages" checked/> Pages</label>':''}${proxy?'<span><i class="dc"></i>Nearby DC</span>':''}</div></div>
  <footer class="atlas-note"><span>${tracked?`Tracked · ${tracked.objective} · ${Math.round(tracked.distance)} m`:'Hollow: available · solid: active · ✓: completed'}</span><small>Playable plan, not a survey</small></footer>`;
}

export function bindAtlas(sheet:HTMLElement){
  const frame=sheet.querySelector<HTMLElement>('.atlas-scroll')!;
  const svg=frame.querySelector<SVGSVGElement>('svg')!;
  const player=frame.querySelector<SVGGraphicsElement>('#atlas-player')!;
  const zoomOutput=sheet.querySelector<HTMLOutputElement>('#atlas-zoom')!;
  let zoom=1;
  const center=()=>{
    const f=frame.getBoundingClientRect(),p=player.getBoundingClientRect();
    frame.scrollBy(p.left+p.width/2-f.left-f.width/2,p.top+p.height/2-f.top-f.height/2);
  };
  function resize(next:number,atX=frame.clientWidth/2,atY=frame.clientHeight/2){
    next=Math.min(2.6,Math.max(.75,next));
    const old=svg.getBoundingClientRect(),f=frame.getBoundingClientRect();
    const x=(f.left+atX-old.left)/old.width,y=(f.top+atY-old.top)/old.height;
    zoom=next;
    svg.style.setProperty('--atlas-zoom',String(zoom));
    zoomOutput.value=`${Math.round(zoom*100)}%`;
    const resized=svg.getBoundingClientRect();
    frame.scrollBy(resized.left+x*resized.width-f.left-atX,resized.top+y*resized.height-f.top-atY);
  }
  for(const button of sheet.querySelectorAll<HTMLButtonElement>('[data-atlas-zoom]'))button.onclick=()=>{
    if(button.dataset.atlasZoom==='center')center();
    else resize(zoom*(button.dataset.atlasZoom==='in'?1.25:.8));
  };
  for(const input of sheet.querySelectorAll<HTMLInputElement>('[data-atlas-filter]'))input.onchange=()=>{
    frame.querySelector<SVGGElement>(`[data-atlas-layer="${input.dataset.atlasFilter}"]`)!.style.display=input.checked?'':'none';
  };
  frame.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&!e.metaKey)return;
    e.preventDefault();const rect=frame.getBoundingClientRect();
    resize(zoom*(e.deltaY<0?1.12:1/1.12),e.clientX-rect.left,e.clientY-rect.top);
  },{passive:false});
  frame.addEventListener('keydown',e=>{
    if(e.key==='+'||e.key==='='){e.preventDefault();resize(zoom*1.25);}
    else if(e.key==='-'){e.preventDefault();resize(zoom*.8);}
  });
  let drag:{id:number;x:number;y:number;left:number;top:number}|undefined;
  frame.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||e.button!==0)return; // Native overflow pans on touch.
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:frame.scrollLeft,top:frame.scrollTop};
    try{frame.setPointerCapture(e.pointerId);}catch{/* Leave normal scroll available. */}
  });
  frame.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId||!e.buttons)return;
    frame.scrollTo(drag.left+drag.x-e.clientX,drag.top+drag.y-e.clientY);
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])frame.addEventListener(event,()=>{drag=undefined;});
  center();
}

export function drawMinimap(ctx:CanvasRenderingContext2D,run:Run,npcs:{p:Point;active:boolean}[],rotate:boolean,pages?:Pages){
  const {width:W,height:H}=ctx.canvas;
  const s=3.15,a=rotate?-run.heading:0;
  const point=(p:Point)=>{
    const x=(p.x-run.player.x)*s,y=(run.player.z-p.z)*s;
    return {x:W/2+x*Math.cos(a)-y*Math.sin(a),y:H/2+x*Math.sin(a)+y*Math.cos(a)};
  };
  const inView=({x,y}:PointScreen)=>x>=5&&x<=W-5&&y>=5&&y<=H-5;
  function dot(p:Point,color:string,r:number){
    const {x,y}=point(p); if(!inView({x,y}))return;
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle='#243932';ctx.fillRect(0,0,W,H);
  for(const l of worldLandmarks){
    const path=l.mapShape.map(point);
    ctx.beginPath();for(const [i,p] of path.entries())i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);
    ctx.closePath();ctx.fillStyle=miniColors[l.type];ctx.fill();ctx.strokeStyle='#243b34';ctx.lineWidth=1;ctx.stroke();
  }
  ctx.fillStyle='#fff0ca';ctx.font='800 8px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const l of worldLandmarks){
    const p=point(l.worldBounds);
    if(l.shortName&&inView(p)&&Math.hypot(p.x-W/2,p.y-H/2)>14)ctx.fillText(l.shortName,p.x,p.y);
  }
  pulses.forEach((p,i)=>{if(run.nodes[i].stock)dot(p,'#f7ce72',3);});
  if(pages)lostPages.forEach((pg,i)=>{if(!pages[i].taken)dot(pg.p,'#ffe08a',2.4);});
  for(const p of [shop,diningShop])dot(p,'#dce5bf',2.3);
  for(const m of questMarkers(run)){
    let {x,y}=point(m.p);
    if(!inView({x,y})){
      if(m.state!=='TRACKED')continue;
      const dx=x-W/2,dy=y-H/2,k=Math.min((W/2-9)/Math.max(1,Math.abs(dx)),(H/2-9)/Math.max(1,Math.abs(dy)));
      x=W/2+dx*k;y=H/2+dy*k;
    }
    if(m.state==='AVAILABLE'&&m.distance>questMarkerConfig.discoveryDistanceM)continue;
    if(m.state==='COMPLETED'||m.state==='FAILED'){
      ctx.fillStyle='#f7edcf';ctx.fillText(m.state==='COMPLETED'?'✓':'×',x,y);continue;
    }
    ctx.beginPath();ctx.moveTo(x,y-4);ctx.lineTo(x+4,y);ctx.lineTo(x,y+4);ctx.lineTo(x-4,y);ctx.closePath();
    ctx.lineWidth=1.25;ctx.strokeStyle=m.color;ctx.fillStyle=m.color;
    if(m.state!=='AVAILABLE')ctx.fill();else ctx.stroke();
    if(m.state==='TRACKED'){ctx.strokeStyle='#fff0ca';ctx.beginPath();ctx.arc(x,y,6.3,0,2*Math.PI);ctx.stroke();}
  }
  if(effectOn(run,'proxy'))for(const npc of npcs)if(npc.active&&distance(npc.p,run.player)<25)dot(npc.p,'#fa9568',3.2);
  ctx.save();ctx.translate(W/2,H/2);ctx.rotate(rotate?0:run.heading);
  ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,5);ctx.lineTo(0,3);ctx.lineTo(-5,5);ctx.closePath();
  ctx.fillStyle='#fff3c7';ctx.strokeStyle='#19202b';ctx.lineWidth=1.3;ctx.fill();ctx.stroke();ctx.restore();
}
type PointScreen={x:number;y:number};
