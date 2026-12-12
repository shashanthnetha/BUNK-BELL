import test from 'node:test';
import assert from 'node:assert/strict';
import { cloudBanks, cloudSeed, cloudTint, cloudX, skyGradient, skyStops } from '../../src/atmosphere.ts';
import { daylightAt } from '../../src/daylight.ts';

test('cloud layout is deterministic per seed and keeps puffs grouped in a bank',()=>{
  assert.deepEqual(cloudBanks(7,4),cloudBanks(7,4));
  assert.notDeepEqual(cloudBanks(7,4),cloudBanks(9,4));
  for(const bank of cloudBanks(7,7)){
    assert.ok(bank.puffs.length>=6&&bank.puffs.length<=8);
    for(const puff of bank.puffs){
      assert.ok(puff.scale>0);
      assert.ok(puff.shade>0&&puff.shade<=1);
    }
  }
});

test('the seeded generator stays inside [0,1)',()=>{
  const rnd=cloudSeed(11);
  for(let i=0;i<500;i++){const v=rnd();assert.ok(v>=0&&v<1);}
});

test('drifting banks wrap inside the sky span instead of leaving it',()=>{
  const span=75;
  for(const elapsed of [0,10,100,1000,12345]){
    const x=cloudX(-60,elapsed,1.1,span);
    assert.ok(x>=-span&&x<span);
  }
  // Monotonic drift between wraps.
  assert.ok(cloudX(0,5,1,span)>cloudX(0,1,1,span));
});

test('the dome deepens above and hazes toward the horizon',()=>{
  const day=daylightAt(700),gradient=skyGradient(day);
  assert.ok(gradient.zenith.r<day.sky.r);
  assert.ok(gradient.horizon.r>gradient.zenith.r);
  assert.ok(gradient.horizon.b>=gradient.zenith.b);
  for(const value of [gradient.zenith.r,gradient.horizon.g,gradient.haze.b]) assert.ok(value>=0&&value<=1);
});

test('evening sky is warmer than midday sky',()=>{
  const noon=skyGradient(daylightAt(700)),evening=skyGradient(daylightAt(960));
  assert.ok(evening.horizon.r>noon.horizon.r);
  assert.ok(evening.horizon.b<noon.horizon.b);
  assert.ok(evening.zenith.b<noon.zenith.b);
});

test('sky stops and cloud tint render as usable colours',()=>{
  const day=daylightAt(550),stops=skyStops(day);
  assert.match(stops.zenith,/^rgb\(\d+,\d+,\d+\)$/);
  assert.match(stops.horizon,/^rgb\(\d+,\d+,\d+\)$/);
  const tint=cloudTint(day);
  for(const value of [tint.r,tint.g,tint.b]) assert.ok(value>0&&value<=1);
});
