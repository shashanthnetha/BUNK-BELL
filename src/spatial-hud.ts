import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { Viewport } from '@babylonjs/core/Maths/math.viewport.js';
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js';
import { placeSignal, signals, type ThreatInput } from './awareness.ts';
import { questMarkerConfig, type QuestMarker } from './quest-markers.ts';
import { atEye, cameraSolids, segmentHit, type Point } from './site.ts';
import type { Settings } from './settings.ts';

export function spatialHUD(layer:HTMLElement){
  const make=(className:string,markup:string)=>{
    const el=document.createElement('div');el.className=className;el.hidden=true;el.innerHTML=markup;layer.append(el);return el;
  };
  const awareness=Array.from({length:4},()=>make('dc-signal',`<span class="dc-arrow" aria-hidden="true"></span><div class="dc-chip"><svg viewBox="0 0 38 29" aria-hidden="true"><path class="dc-track" d="M3 24a16 16 0 0 1 32 0" pathLength="100"/><path class="dc-fill" d="M3 24a16 16 0 0 1 32 0" pathLength="100"/></svg><b></b><small></small></div>`));
  const overflow=make('dc-overflow','');
  const jobs=Array.from({length:4},()=>make('world-job','<span class="job-symbol" aria-hidden="true"></span><span class="job-label"></span>'));
  const identity=Matrix.Identity(),transform=Matrix.Identity();
  const point3=new Vector3(),projected=new Vector3(),cameraPoint=new Vector3();
  const viewport=new Viewport(0,0,1,1);
  function update(camera:FreeCamera,runPoint:Point,time:number,inputs:ThreatInput[],markers:QuestMarker[],settings:Settings,show:boolean){
    layer.hidden=!show;
    if(!show)return [];
    const w=layer.clientWidth,h=layer.clientHeight;
    if(!w||!h)return [];
    viewport.width=w;viewport.height=h;
    const view=camera.getViewMatrix();
    view.multiplyToRef(camera.getProjectionMatrix(),transform);
    const eye={x:camera.position.x,y:camera.position.y,z:camera.position.z};
    function project(p:Point,height:number){
      const world=atEye(p,height);
      point3.set(world.x,world.y,world.z);
      Vector3.TransformCoordinatesToRef(point3,view,cameraPoint);
      Vector3.ProjectToRef(point3,identity,transform,viewport,projected);
      const behind=cameraPoint.z<=.06;
      return {x:projected.x,y:projected.y,behind,viewX:cameraPoint.x,viewY:cameraPoint.y,world};
    }
    const selected=signals(inputs,time);
    const used:{x:number;y:number}[]=[];
    layer.style.setProperty('--awareness-scale',String(settings.awarenessScale));
    layer.classList.toggle('still',settings.reducedHudMotion||settings.reducedMotion);
    const threatViews=awareness.flatMap((el,i)=>{
      const mark=selected.items[i];
      el.hidden=!mark;if(!mark)return [];
      const o=project(mark.p,1.99);
      const visible=mark.mode!=='HEARING'&&segmentHit(eye,o.world,cameraSolids)>=1;
      const placement=placeSignal(o,w,h,visible,used);
      used.push(placement);
      el.dataset.mode=mark.mode;
      el.dataset.level=mark.state;
      el.dataset.edge=String(placement.edge);
      el.style.transform=`translate(${placement.x}px,${placement.y}px)`;
      el.style.setProperty('--turn',`${placement.angle}deg`);
      el.style.setProperty('--amount',String(mark.amount));
      el.style.opacity=String(Math.max(.16,mark.opacity));
      const glyph=mark.mode==='HEARING'?'♪':mark.mode==='CONCERN'?'…':mark.state==='NOTICE'?'•':mark.state==='VERIFY'?'?':mark.state==='APPROACH'?'!':'!!';
      const label=mark.mode==='HEARING'?'Sound heard':mark.mode==='CONCERN'?'Last seen':mark.state==='CONFRONT'?'Confronted':mark.state==='NOTICE'?'Noticed':mark.state==='VERIFY'?'Checking':'Approaching';
      el.querySelector('b')!.textContent=glyph;el.querySelector('small')!.textContent=label;
      el.setAttribute('aria-label',`${label} · ${Math.round(mark.amount)} percent`);
      return [{id:mark.id,mode:mark.mode,state:mark.state,screen:!placement.edge,x:Math.round(placement.x),y:Math.round(placement.y)}];
    });
    overflow.hidden=!selected.overflow;
    overflow.textContent=`+${selected.overflow} concerned`;
    for(const [i,el] of jobs.entries()){
      const marker=markers[i];
      el.hidden=true;
      if(!marker||marker.state==='COMPLETED'||marker.state==='FAILED'||(marker.state==='AVAILABLE'&&marker.distance>questMarkerConfig.discoveryDistanceM))continue;
      const tracked=marker.state==='TRACKED';
      const o=project(marker.p,marker.state==='AVAILABLE'?2.05:1.05);
      const target=atEye(marker.p,marker.state==='AVAILABLE'?1.5:.55);
      const visible=!o.behind&&o.x>w*.08&&o.x<w*.92&&o.y>67&&o.y<h*.83&&segmentHit(eye,o.world,cameraSolids)>=1&&segmentHit(atEye(runPoint,1.46),target,cameraSolids)>=1;
      if(!visible&&!tracked)continue;
      const pos=visible?{x:o.x,y:o.y,angle:0}:placeSignal(o,w,h,false,used);
      used.push(pos);
      el.hidden=false;
      const focus=visible&&(marker.near||Math.abs(o.x-w/2)<w*.16&&Math.abs(o.y-h/2)<h*.31);
      el.dataset.state=marker.state;el.dataset.direction=String(!visible);el.dataset.near=String(marker.near&&visible);el.dataset.focus=String(focus);
      el.style.transform=`translate(${pos.x}px,${pos.y}px)`;
      el.style.setProperty('--job-turn',`${pos.angle}deg`);
      el.style.setProperty('--job-color',marker.color);
      el.querySelector('.job-symbol')!.textContent=!visible?'':marker.state==='AVAILABLE'?'✦':'•';
      el.setAttribute('aria-label',tracked?`${marker.objective} · ${Math.max(1,Math.round(marker.distance))} metres`:marker.title);
      el.querySelector('.job-label')!.textContent=tracked?`${Math.max(1,Math.round(marker.distance))} m`:marker.state==='AVAILABLE'&&focus?marker.title:'';
    }
    return threatViews;
  }
  return {update};
}
