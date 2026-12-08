import { cameraSolids, floor, move, segmentHit, type Point, type Point3 } from "./site.ts";

import { tuning } from "./data/tuning.ts";

export const mix = (from:number,to:number,rate:number,dt:number) => from+(to-from)*(1-Math.exp(-rate*dt));
export const angleDifference=(from:number,to:number)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

export function drive(
  position:Point, velocity:Point, input:Point, yaw:number, maxSpeed:number, dt:number
) {
  const length=Math.max(1,Math.hypot(input.x,input.z));
  const dx=(input.x*Math.cos(yaw)+input.z*Math.sin(yaw))*maxSpeed/length;
  const dz=(input.z*Math.cos(yaw)-input.x*Math.sin(yaw))*maxSpeed/length;
  const release=Math.hypot(input.x,input.z)<.025;
  const {start,stop,turn}=tuning.locomotion;
  const reversing=velocity.x*dx+velocity.z*dz<0;
  const response=release||reversing?stop:Math.hypot(velocity.x,velocity.z)<.4?start:turn;
  const x=mix(velocity.x,dx,response,dt);
  const z=mix(velocity.z,dz,response,dt);
  const next=move(position,Math.abs(x)>.022?x*dt:0,Math.abs(z)>.022?z*dt:0);
  const realized={x:(next.x-position.x)/dt,z:(next.z-position.z)/dt};
  return {position:next,velocity:realized,speed:Math.hypot(realized.x,realized.z)};
}

export function trailingYaw(view:number,facing:number,speed:number,forward:number,lookIdle:number,enabled=true){
  if(!enabled||speed<.7||forward<.36||lookIdle<.85)return view;
  const follow=Math.min(1,(lookIdle-.85)/.75)*Math.min(1,speed/3)*.42;
  return view+Math.max(-.52,Math.min(.52,angleDifference(view,facing)))*follow;
}

export function cameraRig(p:Point,ground:number,heading:number,pitch:number,side:number,crouched:boolean,lead=0,posture=Number(crouched)) {
  const forward={x:Math.sin(heading),z:Math.cos(heading)};
  const across={x:Math.cos(heading),z:-Math.sin(heading)};
  const anchor={x:p.x,y:ground+1.48-.44*posture,z:p.z};
  const distance=(3.86+lead-.38*posture)*Math.cos(pitch);
  const goal={
    x:anchor.x-forward.x*distance+across.x*side,
    y:Math.max(ground+.53,anchor.y+Math.sin(pitch)*3.72+.52-.12*posture),
    z:anchor.z-forward.z*distance+across.z*side
  };
  const target={
    x:p.x+forward.x*2.28+across.x*side*.5,
    y:ground+1.58-.43*posture-Math.sin(pitch)*2.28,
    z:p.z+forward.z*2.28+across.z*side*.5
  };
  return {anchor,goal,target};
}

export function cameraSafe(anchor:Point3,end:Point3) {
  const hit=segmentHit(anchor,end,cameraSolids,.16);
  const distance=Math.hypot(end.x-anchor.x,end.y-anchor.y,end.z-anchor.z);
  const fraction=hit===1?1:Math.max(0,hit-.055/Math.max(.055,distance));
  const p={x:anchor.x+(end.x-anchor.x)*fraction,y:anchor.y+(end.y-anchor.y)*fraction,z:anchor.z+(end.z-anchor.z)*fraction};
  p.y=Math.max(floor(p)+.23,p.y);
  return p;
}
