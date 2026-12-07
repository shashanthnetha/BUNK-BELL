import assert from "node:assert/strict";
import test from "node:test";
import { angleDifference, cameraRig, cameraSafe, drive, trailingYaw } from "../../src/controller.ts";
import { cameraSolids, distance, floor, open, point, segmentHit } from "../../src/site.ts";

const zero=point(0,0);

test("camera-relative movement uses consistent diagonal speed and brakes smoothly",()=>{
  const p=point(0,-14);
  const diagonal=drive(p,zero,point(1,1),0,4,1/60);
  const direct=drive(p,zero,point(0,1),0,4,1/60);
  assert.ok(Math.abs(diagonal.speed-direct.speed)<1e-9);
  const side=drive(p,zero,point(0,1),Math.PI/2,4,1/60);
  assert.ok(side.position.x>0 && Math.abs(side.position.z-p.z)<1e-9);
  const braking=drive(direct.position,direct.velocity,zero,0,4,1/60);
  assert.ok(braking.position.z>direct.position.z && braking.speed<direct.speed);
  let moving=braking;
  for(let i=0;i<60;i++)moving=drive(moving.position,moving.velocity,zero,0,4,1/60);
  assert.equal(moving.speed,0);
});

test("fixed-step acceleration leaves the same speed after equivalent elapsed time",()=>{
  function sample(rate:number){
    let result={position:point(0,-14),velocity:zero,speed:0};
    for(let i=0;i<rate;i++)result=drive(result.position,result.velocity,point(0,1),0,3,1/rate);
    return result;
  }
  assert.ok(Math.abs(sample(60).speed-sample(120).speed)<0.0001);
  assert.ok(distance(sample(60).position,sample(120).position)<.02);
  assert.ok(angleDifference(Math.PI-.04,-Math.PI+.08)<.13);
});

test('trailing bias never yanks a recent look, reverse step or reduced-motion camera',()=>{
  assert.equal(trailingYaw(0,Math.PI/2,4,1,.3),0);
  assert.equal(trailingYaw(0,Math.PI/2,4,-1,3),0);
  assert.equal(trailingYaw(0,Math.PI/2,4,1,3,false),0);
  const biased=trailingYaw(0,Math.PI/2,4,1,3);
  assert.ok(biased>0&&biased<.23);
});

test("rotating the shoulder changes the offset and a blocked arm retracts before the wall",()=>{
  const p=point(-16,25.1);
  const right=cameraRig(p,.66,0,.05,.64,false);
  const left=cameraRig(p,.66,0,.05,-.64,false);
  assert.equal(right.anchor.x,left.anchor.x);
  assert.ok(right.goal.x>left.goal.x);
  const safe=cameraSafe(right.anchor,right.goal);
  assert.ok(distance(safe,right.anchor)<distance(right.goal,right.anchor));
  assert.equal(segmentHit(right.anchor,safe,cameraSolids,.16),1);
});

test('Commons results camera stays in front of the hanging display without adding a walking wall',()=>{
  const player=point(-13.324,51.368);
  const rig=cameraRig(player,floor(player),Math.PI,.055,.64,false);
  const safe=cameraSafe(rig.anchor,rig.goal);
  assert.ok(rig.goal.z>55.02&&safe.z<54.80);
  assert.equal(segmentHit(rig.anchor,safe,cameraSolids,.16),1);
  assert.ok(open(point(-13.9,55.02)));
});
