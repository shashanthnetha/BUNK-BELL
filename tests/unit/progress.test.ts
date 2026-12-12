import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../../src/rules.ts';
import { applyProgress, emptyProgress, nextUnlock, readProgress, recordShift, shiftResult, unlocks } from '../../src/progress.ts';

const shift = (over: Partial<ReturnType<typeof shiftResult>> = {}) => ({
  ...shiftResult(createRun(7,'standard'),0), score: 100, windows: 3, catches: 1, ...over,
});

test('the first finished shift unlocks the starting coin bonus',()=>{
  const { progress, earned } = recordShift(emptyProgress(), shift());
  assert.deepEqual(earned,['warm_start']);
  assert.equal(progress.shifts,1);
  assert.equal(progress.best,100);
});

test('three finished jobs open the extra bag slot',()=>{
  const { earned } = recordShift(emptyProgress(), shift({ jobs:3 }));
  assert.ok(earned.includes('extra_pocket'));
  assert.ok(!earned.includes('quiet_soles'));
});

test('a shift with no confrontations and real scoring windows opens quiet soles',()=>{
  const { earned } = recordShift(emptyProgress(), shift({ catches:0, windows:2 }));
  assert.ok(earned.includes('quiet_soles'));
  const caught = recordShift(emptyProgress(), shift({ catches:1, windows:4 }));
  assert.ok(!caught.earned.includes('quiet_soles'));
  const short = recordShift(emptyProgress(), shift({ catches:0, windows:1 }));
  assert.ok(!short.earned.includes('quiet_soles'));
});

test('collecting the whole yearbook opens chai credit',()=>{
  const { earned } = recordShift(emptyProgress(), shift({ pages:5 }));
  assert.ok(earned.includes('chai_credit'));
  assert.ok(!recordShift(emptyProgress(), shift({ pages:4 })).earned.includes('chai_credit'));
});

test('the third shift unlocks the starting Cred, and nothing unlocks twice',()=>{
  let progress = emptyProgress();
  progress = recordShift(progress, shift()).progress;
  progress = recordShift(progress, shift()).progress;
  const third = recordShift(progress, shift());
  assert.ok(third.earned.includes('shift_veteran'));
  assert.equal(third.progress.shifts,3);
  const again = recordShift(third.progress, shift());
  assert.ok(!again.earned.includes('warm_start'));
  assert.deepEqual(again.progress.unlocks,third.progress.unlocks);
});

test('best score and lifetime score accumulate',()=>{
  let progress = recordShift(emptyProgress(), shift({ score:80 })).progress;
  progress = recordShift(progress, shift({ score:40 })).progress;
  assert.equal(progress.best,80);
  assert.equal(progress.totalScore,120);
});

test('a saved profile is validated, filtered and ordered',()=>{
  assert.deepEqual(readProgress(null),emptyProgress());
  assert.deepEqual(readProgress('not json'),emptyProgress());
  assert.deepEqual(readProgress(JSON.stringify({version:2,shifts:9})),emptyProgress());
  const restored = readProgress(JSON.stringify({version:1,shifts:2,best:120.7,totalScore:300,unlocks:['quiet_soles','nonsense','warm_start']}));
  assert.equal(restored.shifts,2);
  assert.equal(restored.best,120);
  assert.deepEqual(restored.unlocks,['warm_start','quiet_soles']);
});

test('unlocks change what a new shift starts with',()=>{
  const plain = applyProgress(createRun(7,'standard'),emptyProgress());
  assert.equal(plain.coins,20);
  assert.equal(plain.bag,4);
  assert.deepEqual(plain.inventory,[]);

  const veteran = applyProgress(createRun(7,'standard'),{
    version:1,shifts:3,best:0,totalScore:0,unlocks:['warm_start','extra_pocket','quiet_soles','chai_credit','shift_veteran'],
  });
  assert.equal(veteran.coins,30);
  assert.equal(veteran.bag,5);
  assert.equal(veteran.cred,10);
  assert.deepEqual(veteran.inventory,['chai']);
  assert.deepEqual(veteran.unlocks,['warm_start','extra_pocket','quiet_soles','chai_credit','shift_veteran']);
});

test('a resumed shift keeps the coins and bag it already earned',()=>{
  const run = createRun(7,'standard');
  run.coins = 64;
  run.inventory = ['proxy','cool'];
  applyProgress(run,{version:1,shifts:1,best:0,totalScore:0,unlocks:['warm_start','extra_pocket']});
  assert.equal(run.coins,64);
  assert.deepEqual(run.inventory,['proxy','cool']);
  assert.equal(run.bag,5);
});

test('the next unlock is the first one still missing, then null',()=>{
  assert.equal(nextUnlock(emptyProgress())?.id,'warm_start');
  const all = { version:1 as const, shifts:5, best:0, totalScore:0, unlocks: unlocks.map(u=>u.id) };
  assert.equal(nextUnlock(all),null);
});

test('a shift result counts finished jobs from both job boards',()=>{
  const run = createRun(7,'standard');
  run.quest = [3,3,0];
  run.campusJobs = { relay:{stage:2,route:0,due:600,outcome:'complete',lunch:false,startedCatches:0} };
  run.score = 88.9;
  run.bestHeat = 42.6;
  run.visited = ['Courtyard','Library'];
  const result = shiftResult(run,2);
  assert.equal(result.jobs,3);
  assert.equal(result.score,88);
  assert.equal(result.bestHeat,42);
  assert.equal(result.pages,2);
  assert.equal(result.pace,'standard');
});
