import test from "node:test";
import assert from "node:assert/strict";
import { findPath, clearPath } from "../../src/navigation.ts";
import { freshMemory, perceive } from "../../src/stealth.ts";
import { atEye, cameraSolids, floor, move, open, point, pulses, quests, routes, segmentHit, shop, spawn } from "../../src/site.ts";
const options={crouched:false,indoor:false,multiplier:1,sound:null,cool:false,rangeBonus:0};

test("walls block sight and hidden movement never updates a guard's last seen point",()=>{
  const guard=point(-16,21.8);
  const m=freshMemory();
  const visible=point(-16,23.05);
  assert.equal(perceive(m,guard,0,visible,1,1,options),true);
  assert.deepEqual(m.lastSeen,visible);
  const hidden=point(-16,26.8);
  assert.equal(perceive(m,guard,0,hidden,2,1,options),false);
  assert.deepEqual(m.lastSeen,visible);
  assert.notDeepEqual(m.target,hidden);
  perceive(m,guard,0,hidden,12,1,options);
  assert.equal(m.state,"RETURN_ROUTE");
  assert.equal(m.lastSeen,null);
  perceive(m,guard,0,hidden,13,1,options);
  assert.equal(m.state,"ROUTINE");
});

test("a recent noise plants a search point and expires",()=>{
  const guard=point(0,0);
  const hidden=point(0,-9);
  const m=freshMemory();
  const stimulus={position:point(3,1),radius:10,strength:50,id:1,expires:2};
  assert.equal(perceive(m,guard,0,hidden,1,.1,{...options,sound:stimulus}),false);
  assert.equal(m.state,"VERIFY");
  assert.deepEqual(m.target,stimulus.position);
  perceive(m,guard,0,hidden,3,.5,{...options,sound:stimulus});
  assert.equal(m.state,"SEARCH");
  assert.ok(m.suspicion<50);
  const later=freshMemory();
  perceive(later,guard,0,hidden,4,.5,{...options,sound:stimulus});
  assert.equal(later.target,null);
});
test("camera rays hit campus walls and ceilings",()=>{
  assert.ok(segmentHit(atEye(point(-16,21.8)),atEye(point(-16,25.8)),cameraSolids)<1);
  assert.ok(segmentHit({x:0,y:2.4,z:27},{x:0,y:4.7,z:27},cameraSolids)<1);
});
test("stairs connect to the academic floor and traversal hits perimeter",()=>{
  let p=point(-2,18.7);
  for(let i=0;i<120;i++)p=move(p,0,.08);
  assert.equal(floor(p),.66);
  assert.ok(p.z>24);
  for(let i=0;i<800;i++)p=move(p,0,.08);
  assert.ok(p.z<33.2 && open(p));
  assert.ok(Number.isFinite(floor(p)));
});
test("quest stages, shop, Pulse and concurrent patrol routes remain connected",()=>{
  const candidates=[...quests.flatMap(q=>[q.start,q.pickup,q.end]),...pulses,shop];
  for(const p of candidates){
    const path=findPath(spawn,p);
    assert.ok(path.length>0,`unreachable ${JSON.stringify(p)}`);
    let start=spawn;
    for(const next of path){assert.ok(clearPath(start,next));start=next;}
    assert.deepEqual(start,p);
  }
  for(const route of routes) {
    route.forEach((p,i)=>{
      const next=route[(i+1)%route.length];
      assert.ok(findPath(p,next).length,`patrol gap ${JSON.stringify(p)} → ${JSON.stringify(next)}`);
    });
  }
});

test("both new rear thresholds cross into the courtyard and support a second route",()=>{
  for(const x of [-21,22]){
    let p=point(x,32.2);
    for(let step=0;step<76;step++)p=move(p,0,.07);
    assert.ok(p.z>=37.4,`blocked rear doorway x=${x}`);
    assert.equal(floor(p),0);
  }
  assert.ok(findPath(spawn,point(8,57)).length>0,"library is reachable");
  assert.ok(findPath(spawn,point(22,50.45)).length>0,"cafeteria is reachable");
});
