import test from 'node:test';
import assert from 'node:assert/strict';
import { decoyArc, decoyCooldownLeft, decoyTarget, decoyTuning } from '../../src/decoy.ts';

test('decoy flies the full range on a clear ray and clamps on a wall hit',()=>{
  const from={x:0,z:-8};
  const clear=decoyTarget(from,0,1);
  assert.ok(Math.abs(clear.x)<1e-9&&Math.abs(clear.z-(from.z+decoyTuning.range))<1e-9);
  const wall=decoyTarget(from,0,.5);
  assert.ok(Math.abs(wall.z-(from.z+decoyTuning.range*.5))<1e-9);
  const pointBlank=decoyTarget(from,0,0);
  assert.ok(pointBlank.z>from.z); // still leaves your hands
});
test('cooldown counts down and never goes negative',()=>{
  assert.equal(decoyCooldownLeft(10,10),24);
  assert.equal(decoyCooldownLeft(10,20),14);
  assert.equal(decoyCooldownLeft(10,100),0);
});
test('arc peaks mid-flight and lands exactly on the target',()=>{
  const from={x:0,y:1.35,z:0},to={x:0,y:.05,z:8};
  const mid=decoyArc(from,to,.5);
  assert.ok(mid.y>from.y&&mid.y>to.y);
  const end=decoyArc(from,to,1);
  assert.ok(Math.abs(end.x-to.x)<1e-9&&Math.abs(end.y-to.y)<1e-9&&Math.abs(end.z-to.z)<1e-9);
});
