import type { Memory } from './stealth.ts';
import type { Point } from './site.ts';

export const threatConfig={threshold:20,fadeSeconds:3.5,limit:4} as const;
export type ThreatInput={id:string;p:Point;memory:Memory;active:boolean};
export type ThreatSignal={id:string;p:Point;amount:number;state:'NOTICE'|'VERIFY'|'APPROACH'|'CONFRONT';mode:'SIGHT'|'HEARING'|'CONCERN';opacity:number};
export function signals(inputs:readonly ThreatInput[],time:number){
  const active=inputs.flatMap(({id,p,memory:m,active}):ThreatSignal[]=>{
    if(!active||m.suspicion<threatConfig.threshold||!m.sense)return [];
    const age=Math.max(0,time-m.lastStimulus);
    if(!m.liveSight&&(age>=threatConfig.fadeSeconds||!m.lastReactedAt))return [];
    const amount=m.suspicion;
    const state=m.state==='CONFRONT'?'CONFRONT':amount>=70?'APPROACH':amount>=45?'VERIFY':'NOTICE';
    const mode=m.liveSight?'SIGHT':m.sense==='hearing'?'HEARING':'CONCERN';
    return [{id,p:m.liveSight?p:m.lastReactedAt!,amount,state,mode,opacity:m.liveSight?1:Math.max(0,1-age/threatConfig.fadeSeconds)}];
  }).sort((a,b)=>(b.state==='CONFRONT'?110:b.amount)-(a.state==='CONFRONT'?110:a.amount)||a.id.localeCompare(b.id));
  return {items:active.slice(0,threatConfig.limit),overflow:Math.max(0,active.length-threatConfig.limit)};
}
export type Projected={x:number;y:number;behind:boolean;viewX:number;viewY:number};
export function placeSignal(o:Projected,w:number,h:number,visible:boolean,used:{x:number;y:number}[]=[]){
  const left=Math.max(23,w*.11),right=w-left,top=Math.max(62,h*.12),bottom=h-Math.max(75,h*.17);
  if(visible&&!o.behind&&o.x>=left&&o.x<=right&&o.y>=top&&o.y<=bottom){
    let y=o.y;
    while(used.some(p=>Math.hypot(p.x-o.x,p.y-y)<41)&&y>top+32)y-=32;
    return {x:o.x,y,edge:false,angle:0};
  }
  // The perspective divide reverses projected coordinates behind the camera.
  // Use camera-space lateral direction for the rear half instead.
  let dx=o.behind?o.viewX:o.x-w/2,dy=o.behind?-o.viewY:o.y-h/2;
  if(o.behind){dy=Math.abs(dy)+Math.max(.35,Math.abs(dx)*.22);}
  if(Math.hypot(dx,dy)<.001)dy=1;
  const t=Math.min(dx>0?(right-w/2)/dx:dx<0?(left-w/2)/dx:Infinity,dy>0?(bottom-h/2)/dy:dy<0?(top-h/2)/dy:Infinity);
  let x=w/2+dx*t,y=h/2+dy*t;
  const side=Math.abs(x-left)<1||Math.abs(x-right)<1;
  const old=side?y:x;
  for(const offset of [0,-48,48,-96,96,-144,144]){
    const check=old+offset;
    if(check<(side?top:left)||check>(side?bottom:right))continue;
    const candidate=side?{x,y:check}:{x:check,y};
    if(!used.some(p=>Math.hypot(p.x-candidate.x,p.y-candidate.y)<42)){({x,y}=candidate);break;}
  }
  return {x,y,edge:true,angle:Math.atan2(dy,dx)*180/Math.PI+90};
}
