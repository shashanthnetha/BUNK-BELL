import test from 'node:test';
import assert from 'node:assert/strict';
import { clippedRadius, coneAngles, coneProfile, coneRange, coneStyle, coneTuning, coneVisibility } from '../../src/vision-geometry.ts';
import { tuning } from '../../src/data/tuning.ts';

test('the sight fan spans the peripheral field evenly around the heading',()=>{
  const angles=coneAngles(16,tuning.vision.peripheral);
  assert.equal(angles.length,17);
  assert.ok(Math.abs(angles[0]+angles[angles.length-1])<1e-9);
  assert.ok(Math.abs(angles[8])<1e-9);
  assert.ok(Math.abs(angles[0]+tuning.vision.peripheral*Math.PI/360)<1e-9);
  for(let i=1;i<angles.length;i++)assert.ok(angles[i]>angles[i-1]);
});

test('indoor sight is shorter than outdoor and a bonus extends it',()=>{
  const outdoor=coneRange(false),indoor=coneRange(true);
  assert.equal(outdoor,tuning.vision.outdoor);
  assert.equal(indoor,tuning.vision.indoor);
  assert.ok(indoor<outdoor);
  assert.equal(coneRange(false,3),outdoor+3);
});

test('cone colour and alpha escalate with awareness and fade when sight is lost',()=>{
  const quiet=coneStyle('ROUTINE',0,false);
  const notice=coneStyle('NOTICE',22,true);
  const verify=coneStyle('VERIFY',50,true);
  const approach=coneStyle('APPROACH',72,true);
  const confront=coneStyle('CONFRONT',100,true);
  const alphas=[quiet,notice,verify,approach,confront].map(s=>s.alpha);
  for(let i=1;i<alphas.length;i++)assert.ok(alphas[i]>alphas[i-1]);
  assert.ok(confront.color[0]>verify.color[0]);
  assert.ok(verify.color[2]<quiet.color[2]);
  assert.ok(coneStyle('APPROACH',72,false).alpha<coneStyle('APPROACH',72,true).alpha);
  assert.ok(coneStyle('APPROACH',100,true).alpha<=.9);
  assert.ok(coneProfile.alpha[coneProfile.alpha.length-1]===0);
  assert.ok(coneStyle('NOTICE',10,true).pulse>0&&quiet.pulse===0);
});

test('cones fade out with distance and never go negative',()=>{
  assert.equal(coneVisibility(0),1);
  assert.equal(coneVisibility(coneTuning.fadeNear),1);
  assert.equal(coneVisibility(coneTuning.fadeFar),0);
  assert.equal(coneVisibility(coneTuning.fadeFar+20),0);
  const near=coneVisibility(8),far=coneVisibility(24);
  assert.ok(near>far&&far>0);
});

test('wall hits shorten a slice but keep a readable stub',()=>{
  const range=20;
  assert.equal(clippedRadius(range,1),range-.28);
  assert.equal(clippedRadius(range,.5),10-.28);
  assert.ok(clippedRadius(range,0)>=coneTuning.minRadius);
  assert.ok(clippedRadius(0,.5)===0);
  assert.ok(clippedRadius(range,2)===range-.28);
});
