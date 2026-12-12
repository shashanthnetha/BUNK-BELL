import test from 'node:test';
import assert from 'node:assert/strict';
import { canAutoAdjust, stepQuality } from '../../src/perf-guard.ts';

test('a sustained low frame rate steps the preset down one notch',()=>{
  assert.equal(stepQuality('high','high',31,3),'medium');
  assert.equal(stepQuality('medium','medium',38,3),'low');
});

test('quality never drops below low and never rises above the chosen ceiling',()=>{
  assert.equal(stepQuality('low','high',20,4),null);
  assert.equal(stepQuality('high','high',60,4),null);
  assert.equal(stepQuality('medium','medium',60,4),null);
});

test('headroom raises quality back toward the ceiling',()=>{
  assert.equal(stepQuality('low','high',60,4),'medium');
  assert.equal(stepQuality('medium','high',60,4),'high');
});

test('short or unusable samples change nothing',()=>{
  assert.equal(stepQuality('high','high',20,1),null);
  assert.equal(stepQuality('high','high',Number.NaN,4),null);
  assert.equal(stepQuality('high','high',0,4),null);
});

test('a comfortable frame rate inside the band holds the preset',()=>{
  assert.equal(stepQuality('medium','high',50,5),null);
});

test('auto adjustment is skipped while hidden, in art views, or after a manual pick',()=>{
  assert.equal(canAutoAdjust(false,false,false),true);
  assert.equal(canAutoAdjust(true,false,false),false);
  assert.equal(canAutoAdjust(false,true,false),false);
  assert.equal(canAutoAdjust(false,false,true),false);
});
