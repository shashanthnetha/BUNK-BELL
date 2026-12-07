import test from 'node:test';
import assert from 'node:assert/strict';
import { placeSignal, signals } from '../../src/awareness.ts';
import { freshMemory, perceive } from '../../src/stealth.ts';

const options={crouched:false,indoor:false,multiplier:1,sound:null,cool:false,rangeBonus:0};
const eye={x:-12,z:25.4};
const player={x:-12,z:22.7};
test('opaque wall does not produce live sight; hearing and fading concern stay distinct',()=>{
  const m=freshMemory();m.suspicion=47;m.sense='sight';m.lastStimulus=10;m.liveSight=true;m.lastReactedAt={...eye};
  assert.equal(perceive(m,eye,Math.PI,player,11,.1,options),false);
  assert.equal(m.liveSight,false);
  const input={id:'one',active:true,p:{x:13,z:12},memory:m};
  const first=signals([input],11).items[0];
  assert.equal(first.mode,'CONCERN');
  assert.deepEqual(first.p,eye);
  assert.ok(first.opacity<1);
  assert.equal(signals([input],13.5).items.length,0);
  perceive(m,eye,Math.PI,player,14,.1,{...options,sound:{position:player,radius:13,expires:15,id:1,strength:21}});
  assert.equal(signals([input],14).items[0].mode,'HEARING');
  const before=m.suspicion;
  perceive(m,eye,Math.PI,player,18.5,.5,options);
  assert.ok(m.suspicion<before);
  assert.equal(signals([input],18.5).items.length,0);
});

test('on-screen, off-screen, behind-camera and multiple threat positions are bounded and separate',()=>{
  const w=1000,h=640;
  const p={x:1240,y:290,behind:false,viewX:4,viewY:0};
  const lead=placeSignal(p,w,h,true);
  assert.equal(lead.edge,true);assert.ok(lead.x>w/2&&lead.x<w-25);
  const second=placeSignal(p,w,h,true,[lead]);
  assert.ok(Math.hypot(second.x-lead.x,second.y-lead.y)>41);
  const left=placeSignal({...p,x:1400,behind:true,viewX:-4},w,h,true);
  assert.ok(left.edge&&left.x<w/2);
  assert.equal(placeSignal({...p,x:550,y:250},w,h,true).edge,false);
  assert.equal(placeSignal({...p,x:550,y:250},w,h,false).edge,true);
});

test('highest urgency survives the four-signal cap including confrontation',()=>{
  const result=signals([19,30,46,77,80,93,100].map((n,i)=>({id:String(i),p:{x:0,z:0},active:true,memory:{...freshMemory(),suspicion:n,liveSight:true,sense:'sight',state:n===100?'CONFRONT':'VERIFY'}})),20);
  assert.equal(result.items.length,4);assert.equal(result.overflow,2);
  assert.equal(result.items[0].state,'CONFRONT');
  assert.deepEqual(result.items.map(v=>v.amount),[100,93,80,77]);
});
