import { floor, jumpOverheads, open, type Bounds, type Point } from './site.ts';
import { tuning } from './data/tuning.ts';
import type { Stimulus } from './stealth.ts';

export type JumpPhase='GROUNDED'|'JUMP_START'|'AIRBORNE'|'LANDING';
export type JumpEvent='takeoff'|'soft'|'hard';
const j=tuning.jump;
const overlaps=(p:Point,b:Bounds)=>Math.abs(p.x-b.x)<b.w/2+.33&&Math.abs(p.z-b.z)<b.d/2+.33;
const overhead=(p:Point,eyes:number,feet:number,boxes:readonly Bounds[])=>boxes.reduce((cap,b)=>overlaps(p,b)&&b.high>feet&&b.low>=eyes-.04?Math.min(cap,b.low-j.body-.008):cap,Infinity);
export function jumpNoise(event:JumpEvent,p:Point,time:number,id:number,quiet=false):Stimulus {
  const [radius,strength]=event==='takeoff'?[j.takeoffRadius,12]:event==='hard'?[j.hardRadius,24]:[j.softRadius,15];
  return {id,position:{...p},radius:radius*(quiet?.48:1),strength,expires:time+.37};
}

// Vertical extension of the fixed-step kinematic controller. The same padded
// horizontal blockers apply at every height: this release supports jumps, not
// vaulting onto unwalkable cover or roofs. Floor is the authored support surface.
export function jumper(ceilings:readonly Bounds[]=jumpOverheads){
  let y=0,vy=0,buffer=0,transition=0;
  let phase:JumpPhase='GROUNDED';
  let supported=true;
  let anchor:Point={x:0,z:0};
  return {
    reset(p:Point){y=floor(p);vy=0;buffer=0;transition=0;phase='GROUNDED';supported=true;anchor={...p};},
    request(){buffer=j.buffer;}, clear(){buffer=0;},
    get feet(){return y;}, get vy(){return vy;},get phase(){return phase;},get supported(){return supported;},
    safePosition(p:Point){return supported?{...p}:{...anchor};},
    step(p:Point,target:Point,dt:number){
      let event:JumpEvent|undefined,headBump=false;
      const here=floor(p);
      if(supported){
        y=here;vy=0;
        if(buffer>0&&open(p)&&overhead(p,y+j.body,y,ceilings)-y>.13){
          supported=false;phase='JUMP_START';transition=.095;vy=j.impulse;buffer=0;event='takeoff';
        }
      }
      buffer=Math.max(0,buffer-dt);
      if(supported){
        y=floor(target);anchor={...target};
        if((transition-=dt)<=0)phase='GROUNDED';
        return {position:target,event,headBump};
      }
      // Keep the body clear when entering low spaces laterally. The horizontal
      // drive has already slid along walls and rejected invalid map extents.
      const clear=(q:Point)=>floor(q)<=y+.035&&!ceilings.some(b=>overlaps(q,b)&&!overlaps(p,b)&&y+j.body+.007>b.low&&y<b.high);
      const x=clear({x:target.x,z:p.z})?target.x:p.x;
      const z=clear({x,z:target.z})?target.z:p.z;
      const position={x,z};
      const ground=floor(position);
      const before=y;
      vy-=j.gravity*dt;
      y+=vy*dt;
      if(vy>0){
        const cap=overhead(position,before+j.body,before,ceilings);
        if(y>=cap){y=Math.max(before,cap);vy=0;headBump=true;}
      }
      if(vy<=0&&y<=ground+.0001){
        event=vy<=-j.hardSpeed||Math.hypot(position.x-p.x,position.z-p.z)/dt>j.hardTravel?'hard':'soft';
        supported=true;phase='LANDING';transition=j.landing;vy=0;y=ground;anchor={...position};
      }else if((transition-=dt)<=0)phase='AIRBORNE';
      return {position,event,headBump};
    },
  };
}