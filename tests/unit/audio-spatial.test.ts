import test from 'node:test';
import assert from 'node:assert/strict';
import { spatialize, spatialTuning } from '../../src/audio-spatial.ts';

const listener={p:{x:0,z:0},yaw:0};

test('a sound straight ahead stays centred and full volume',()=>{
  const ahead=spatialize(listener,{x:0,z:2});
  assert.ok(Math.abs(ahead.pan)<.02);
  assert.equal(ahead.gain,1);
  assert.equal(ahead.distance,2);
});

test('left and right separate cleanly and mirror each other',()=>{
  const right=spatialize(listener,{x:6,z:0});
  const left=spatialize(listener,{x:-6,z:0});
  assert.ok(right.pan>.6);
  assert.ok(left.pan<-.6);
  assert.ok(Math.abs(right.pan+left.pan)<1e-9);
  assert.ok(Math.abs(right.gain-left.gain)<1e-9);
});

test('panning follows the listener heading, not world axes',()=>{
  const turned={p:{x:0,z:0},yaw:Math.PI/2};
  // Facing +X, a source at +X is dead ahead and a source at +Z is on the left.
  assert.ok(Math.abs(spatialize(turned,{x:5,z:0}).pan)<.02);
  assert.ok(spatialize(turned,{x:0,z:5}).pan<-.6);
  assert.ok(spatialize(turned,{x:0,z:-5}).pan>.6);
});

test('a sound behind is quiet in the middle of the head, not loud on one side',()=>{
  const behind=spatialize(listener,{x:0,z:-8});
  assert.ok(Math.abs(behind.pan)<.02);
  assert.ok(behind.gain<.7);
  const behindRight=spatialize(listener,{x:4,z:-4});
  assert.ok(behindRight.pan>.2&&behindRight.pan<.65);
});

test('gain falls off with distance and silence past the reach',()=>{
  const steps=[1,4,8,14,20].map(d=>spatialize(listener,{x:0,z:d}).gain);
  for(let i=1;i<steps.length;i++)assert.ok(steps[i]<steps[i-1]);
  assert.equal(spatialize(listener,{x:0,z:spatialTuning.reach+1}).gain,0);
  assert.equal(spatialize(listener,{x:0,z:spatialTuning.reach+1}).pan,0);
  assert.ok(spatialize(listener,{x:0,z:2.2}).gain===1);
});
