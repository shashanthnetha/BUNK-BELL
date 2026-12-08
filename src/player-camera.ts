import { angleDifference, cameraRig, cameraSafe, mix, trailingYaw } from './controller.ts';
import { floor, jumpOverheads, type Point, type Point3 } from './site.ts';

// An orbit arm, not a world-space position lerp: the previous frame's
// position is never dragged through a doorway or around the far side of a post.
export function playerCamera(){
  let initial=true,yaw=0,pitch=0,height=0,side=0,arm=1,tuck=0,lookAhead=2.28,posture=0;
  return {
    reset(){initial=true;},
    update(input:{p:Point;feet?:number;dt:number;yaw:number;pitch:number;shoulder:number;crouched:boolean;speed:number;velocity:Point;forward:number;lookIdle:number;reduced:boolean;lead:number}){
      const {p,dt,speed,reduced}=input;
      const support=floor(p);
      const rise=Math.max(0,(input.feet??support)-support);
      let cap=support+rise*.82;
      if(rise>.001)for(const b of jumpOverheads){
        if(b.low>support&&Math.abs(p.x-b.x)<b.w/2+.65&&Math.abs(p.z-b.z)<b.d/2+.65)cap=Math.min(cap,b.low-2.38);
      }
      const ground=Math.max(support,cap);
      const preferred=trailingYaw(input.yaw,speed>.7?Math.atan2(input.velocity.x,input.velocity.z):input.yaw,speed,input.forward,input.lookIdle,!reduced);
      if(initial){yaw=preferred;pitch=input.pitch;height=ground;side=input.shoulder;arm=1;tuck=0;lookAhead=2.28;posture=Number(input.crouched);}
      yaw+=angleDifference(yaw,preferred)*(1-Math.exp(-(reduced?36:23)*dt));
      pitch=mix(pitch,input.pitch,reduced?36:23,dt);
      height=Math.max(ground-.105,Math.min(ground+.105,mix(height,ground,reduced?32:17,dt)));
      side=mix(side,input.shoulder,11,dt);
      posture=mix(posture,Number(input.crouched),reduced?23:14,dt);
      const wide=cameraRig(p,height,yaw,pitch,side,input.crouched,input.lead,posture);
      const centred=cameraRig(p,height,yaw,pitch,0,input.crouched,input.lead,posture);
      const a=wide.anchor;
      const radius=(q:Point3)=>Math.hypot(q.x-a.x,q.y-a.y,q.z-a.z);
      const clearance=radius(cameraSafe(a,wide.goal));
      const centralClearance=radius(cameraSafe(a,centred.goal));
      const desiredTuck=clearance<2.55&&centralClearance>clearance+.10?Math.min(1,(2.55-clearance)*.9):0;
      tuck=initial?desiredTuck:mix(tuck,desiredTuck,desiredTuck>tuck?28:6,dt);
      const rig=cameraRig(p,height,yaw,pitch,side*(1-tuck),input.crouched,input.lead,posture);
      const safe=cameraSafe(rig.anchor,rig.goal);
      const full=radius(rig.goal);
      const allowed=Math.min(1,radius(safe)/Math.max(.01,full));
      arm=initial||allowed<arm?allowed:mix(arm,allowed,reduced?12:6.8,dt);
      const position=cameraSafe(a,{x:a.x+(rig.goal.x-a.x)*arm,y:a.y+(rig.goal.y-a.y)*arm,z:a.z+(rig.goal.z-a.z)*arm});
      // In a squeeze, keep the character centered rather than looking past
      // their shoulder into the corner. Restore look-ahead as the arm clears.
      const wanted=.82+1.46*Math.min(1,arm*1.22);
      lookAhead=initial?wanted:mix(lookAhead,wanted,17,dt);
      const target={x:p.x+(rig.target.x-p.x)*lookAhead/2.28,y:rig.target.y+Math.sin(pitch)*(2.28-lookAhead),z:p.z+(rig.target.z-p.z)*lookAhead/2.28};
      initial=false;
      return {position,target,arm};
    }
  };
}
