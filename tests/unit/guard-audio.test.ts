import test from 'node:test';
import assert from 'node:assert/strict';
import { strideSteps, strideTuning } from '../../src/guard-audio.ts';

const walker=(speed:number,id='Patroller')=>({id,p:{x:1,z:2},speed});

test('a standing guard makes no sound and never banks progress',()=>{
  const progress=new Map<string,number>();
  assert.deepEqual(strideSteps(progress,[walker(0)],.5),[]);
  assert.equal(progress.get('Patroller'),0);
});

test('walking a stride of distance produces exactly one step',()=>{
  const progress=new Map<string,number>();
  const speed=1.84, dt=.5; // .92 m travelled, one stride
  const events=strideSteps(progress,[walker(speed)],dt);
  assert.equal(events.length,1);
  assert.deepEqual(events[0].p,{x:1,z:2});
  assert.ok(events[0].level>.4&&events[0].level<.7);
});

test('cadence scales with distance travelled, not frame rate',()=>{
  const slow=new Map<string,number>(), fast=new Map<string,number>();
  let slowSteps=0,fastSteps=0;
  for(let i=0;i<120;i++)slowSteps+=strideSteps(slow,[walker(1.8)],1/60).length;
  for(let i=0;i<30;i++)fastSteps+=strideSteps(fast,[walker(1.8)],1/15).length;
  assert.ok(Math.abs(slowSteps-fastSteps)<=1);
  assert.ok(slowSteps>=3&&slowSteps<=4);
});

test('a long frame emits at most two steps so a stall cannot burst the mix',()=>{
  const progress=new Map<string,number>();
  const events=strideSteps(progress,[walker(3.4)],2);
  assert.equal(events.length,strideTuning.maxPerTick);
  assert.ok(progress.get('Patroller')!<strideTuning.stride);
});

test('each guard keeps its own stride clock and level tracks speed',()=>{
  const progress=new Map<string,number>();
  strideSteps(progress,[{id:'A',p:{x:0,z:0},speed:1},{id:'B',p:{x:5,z:5},speed:3}],1);
  assert.equal(progress.has('A'),true);
  assert.equal(progress.has('B'),true);
  const events=strideSteps(progress,[{id:'A',p:{x:0,z:0},speed:1},{id:'B',p:{x:5,z:5},speed:3}],1);
  const a=events.find(e=>e.id==='A'),b=events.find(e=>e.id==='B');
  assert.ok(a&&b);
  assert.ok(b.level>a.level);
  assert.equal(b.level,Math.min(1,3/strideTuning.loudest));
});
