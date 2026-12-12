import test from 'node:test';
import assert from 'node:assert/strict';
import { daylightAt } from '../../src/daylight.ts';

test('daylight holds the morning keyframe before the day and the evening keyframe after it',()=>{
  assert.deepEqual(daylightAt(500),daylightAt(550));
  assert.deepEqual(daylightAt(990),daylightAt(960));
});
test('sun warms and drops toward evening while midday stays bright',()=>{
  const morning=daylightAt(550),noon=daylightAt(700),evening=daylightAt(960);
  assert.ok(noon.sunIntensity>morning.sunIntensity);
  assert.ok(evening.sunIntensity<morning.sunIntensity);
  assert.ok(evening.sunColor.b<noon.sunColor.b&&evening.sunColor.g<noon.sunColor.g); // warmer: less blue/green
  assert.ok(evening.sunDirection.y>noon.sunDirection.y); // lower in the sky (less negative)
  assert.notDeepEqual(evening.sky,morning.sky);
});
test('mid-segment minutes interpolate monotonically',()=>{
  const a=daylightAt(890),b=daylightAt(900),c=daylightAt(910);
  assert.ok(a.sunIntensity>b.sunIntensity&&b.sunIntensity>c.sunIntensity);
});
