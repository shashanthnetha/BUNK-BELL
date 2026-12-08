import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js';
import type { Scene } from '@babylonjs/core/scene.js';
import { angleDifference, mix } from './controller.ts';

// Render-only stance correction. Collision, sensing and camera stay on the
// authoritative root; never move the collision capsule to satisfy a clip.
export function footContact(scene:Scene,root:TransformNode,visual:TransformNode,feet:TransformNode[]){
  let gait='',dt=0,speed=0,weight=0,active=-1,lockedX=0,lockedZ=0;
  let lastX=0,lastZ=0,lastY=0,lastYaw=0,correctionX=0,correctionZ=0;
  let previousHeights=[Infinity,Infinity];
  let previousFeet:{x:number;z:number}[]=[];
  let life=0;
  let frames=0,rawMetres=0,correctedMetres=0;
  let prevRawX=0,prevRawZ=0,prevShownX=0,prevShownZ=0;
  const observer=scene.onAfterAnimationsObservable.add(()=>{
    if(!dt)return;
    const elapsed=dt;dt=0;
    const {x,y,z}=root.position,yaw=root.rotation.y;
    const dy=y-lastY,turn=Math.abs(angleDifference(lastYaw,yaw));
    const dxRoot=x-lastX,dzRoot=z-lastZ;
    const canPlant=weight>.8&&Math.abs(dy)<.035&&turn<.12&&Math.hypot(dxRoot,dzRoot)<.46;
    lastX=x;lastY=y;lastZ=z;lastYaw=yaw;
    visual.position.set(0,0,0);
    const feetPositions=feet.map(foot=>foot.computeWorldMatrix(true).getTranslation());
    const heights=feetPositions.map(foot=>foot.y-y);
    // Ankle height (not toe height), with release hysteresis for stairs/takeoff.
    // Measured from the shipped GLB's low-ankle band; jog is strongly toe-led.
    const limit=gait==='jog'?.335:.188;
    const steady=active;
    const intoStride=feetPositions.map((foot,i)=>previousFeet[i]?((foot.x-previousFeet[i].x-dxRoot)*Math.sin(yaw)+(foot.z-previousFeet[i].z-dzRoot)*Math.cos(yaw))/elapsed:0);
    life+=elapsed;
    if(!canPlant||active>=0&&(heights[active]>limit+.025||heights[active]-previousHeights[active]>.015||intoStride[active]>.10||life>(gait==='walk'?.34:.19)))active=-1;
    if(canPlant&&active<0){
      const candidates=[0,1].filter(i=>heights[i]<limit&&heights[i]-previousHeights[i]<.011&&intoStride[i]<-.18&&!(i===steady&&life>.19));
      const i=candidates.sort((a,b)=>heights[a]-heights[b])[0];
      if(i!==undefined){
        active=i;life=0;
        // Don't accumulate a permanent trailing offset from step to step.
        // Approach the new contact from the current pose, then recenter at lift.
        lockedX=feetPositions[i].x+correctionX*.45;lockedZ=feetPositions[i].z+correctionZ*.45;
      }
    }
    previousHeights=heights;previousFeet=feetPositions;
    const foot=feetPositions[active];
    let dx=foot?lockedX-foot.x:0,dz=foot?lockedZ-foot.z:0;
    const limitOffset=gait==='walk'?.22:.145;
    const length=Math.hypot(dx,dz);
    if(length>limitOffset){dx*=limitOffset/length;dz*=limitOffset/length;}
    correctionX=mix(correctionX,dx,foot?52:24,elapsed);
    correctionZ=mix(correctionZ,dz,foot?52:24,elapsed);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    visual.position.set(c*correctionX-s*correctionZ,0,s*correctionX+c*correctionZ);
    if(foot){
      const shownX=foot.x+correctionX,shownZ=foot.z+correctionZ;
      if(steady===active&&life>0&&speed>1.25){
        frames++;rawMetres+=Math.hypot(foot.x-prevRawX,foot.z-prevRawZ);correctedMetres+=Math.hypot(shownX-prevShownX,shownZ-prevShownZ);
      }
      prevRawX=foot.x;prevRawZ=foot.z;prevShownX=shownX;prevShownZ=shownZ;
    }
  });
  return {
    tick(seconds:number,clip:string,amount:number,mps:number){
      if(clip!==gait)active=-1;
      dt=Math.min(.05,dt+seconds);gait=clip;speed=mps;
      weight=clip==='walk'||clip==='jog'?amount:0;
    },
    get stats(){return {frames,rawMetres,correctedMetres};},
    dispose(){scene.onAfterAnimationsObservable.remove(observer);}
  };
}
