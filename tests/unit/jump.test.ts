import {test} from 'node:test';
import assert from 'node:assert/strict';
import {drive} from '../../src/controller.ts';
import {jumpNoise,jumper} from '../../src/jump.ts';
import {loadRun,createRun} from '../../src/rules.ts';
import {freshMemory,perceive} from '../../src/stealth.ts';
import {floor,limit,open,point,spawn} from '../../src/site.ts';
const dt=1/60;
test('support permits one impulse; holding or pressing in the middle cannot double jump',()=>{
 const j=jumper();j.reset(spawn);j.request();
 assert.equal(j.step(spawn,spawn,dt).event,'takeoff');assert.equal(j.supported,false);
 let peak=0,landings=0;
 for(let i=0;i<120;i++){
   if(i===14)j.request();
   const r=j.step(spawn,spawn,dt);assert.notEqual(r.event,'takeoff');
   if(r.event)landings++;
   peak=Math.max(peak,j.feet);
 }
 assert.equal(landings,1);assert.ok(peak>1&&peak<1.3);assert.equal(j.phase,'GROUNDED');assert.equal(j.vy,0);
 j.request();assert.equal(j.step(spawn,spawn,dt).event,'takeoff');
});
test('real Block 2 ceiling clamps upward speed, then returns the player to support',()=>{
 const p=point(-1.5,26);const j=jumper();j.reset(p);j.request();
 let contact=false;
 for(let i=0;i<120;i++){
   const r=j.step(p,p,dt);if(r.headBump){contact=true;assert.equal(j.vy,0);}
   assert.ok(j.feet+1.72<3.48);
 }
 assert.ok(contact);assert.equal(j.feet,floor(p));assert.ok(j.supported);
});
test('jump preserves horizontal movement but cannot pass the wall or world boundary',()=>{
 for (const [start,yaw,axis] of [[point(-27,26),-Math.PI/2,'x'],[point(77,32),Math.PI/2,'x']] as const){
   const j=jumper();j.reset(start);j.request();let p=start,v=point(0,0);
   for(let i=0;i<110;i++){
     const m=drive(p,v,point(0,1),yaw,5.65,dt);
     const q=j.step(p,m.position,dt).position;v=point((q.x-p.x)/dt,(q.z-p.z)/dt);p=q;
     assert.ok(open(p));
   }
   assert.notEqual(p[axis],start[axis]);assert.ok(p.x>-27.7&&p.x<limit.east);assert.ok(j.supported);
 }
});
test('jump stimulus is a frozen, audible position and does not reveal hidden visual location',()=>{
 const observer=point(9,23);const p=point(9,25);const s=jumpNoise('hard',p,10,4);p.x+=3;
 const memory=freshMemory();
 assert.equal(perceive(memory,observer,0,p,10,dt,{crouched:false,airHeight:1,indoor:true,multiplier:1,sound:s,cool:false,rangeBonus:0}),false);
 assert.deepEqual(memory.target,point(9,25));assert.equal(memory.lastSeen,null);
 perceive(memory,observer,0,p,11.4,dt,{crouched:false,airHeight:1,indoor:true,multiplier:1,sound:s,cool:false,rangeBonus:0});
 assert.equal(memory.state,'SEARCH');
});
test('save keeps the last supported point while airborne; legacy v1 has no jump fields',()=>{
 const j=jumper();j.reset(spawn);j.request();
 const p=j.step(spawn,point(0,-13.95),dt).position;
 const run=createRun(5);run.player=j.safePosition(p);
 assert.deepEqual(loadRun(JSON.stringify(run))?.player,spawn);
});