import assert from "node:assert/strict";
import { test } from "node:test";
import { advanceTime, checkIn, createRun, loadRun, workQuest } from "../../src/rules.ts";
import { commons } from "../../src/data/plan.ts";
import { commonsCheckIn, open, quests } from "../../src/site.ts";
import { findPath } from "../../src/navigation.ts";

test("a completed job unlocks check-in, blocked by active attention and limited by bells",()=>{
  const run=createRun(42,"express");
  run.player={...commonsCheckIn};
  run.heat=35;
  assert.equal(checkIn(run,0).cooled,false);
  const q=quests[0];
  for(const location of [q.start,q.pickup,q.end]){ run.player={...location}; assert.ok(workQuest(run,0)); }
  assert.equal(checkIn(run,0).cooled,false,"must be at the commons");
  run.player={...commonsCheckIn};
  assert.equal(checkIn(run,36).cooled,false);
  assert.equal(run.heat,35);
  assert.equal(checkIn(run,0).cooled,true);
  assert.equal(run.heat,27);
  const restored=loadRun(JSON.stringify(run))!;
  assert.equal(checkIn(restored,0).cooled,false);
  advanceTime(restored,780-restored.minute);
  assert.equal(checkIn(restored,0).cooled,true);
  assert.equal(restored.heat,13);
  advanceTime(restored,840-restored.minute);
  restored.heat=3;
  assert.equal(checkIn(restored,0).cooled,true);
  assert.equal(restored.heat,0);
});

test("legacy saves overlapping pavilion furniture restore at nearby legal points",()=>{
  const run=createRun(21);
  run.player={...commons.desk};run.lastAnchor={...commons.posts[0]};run.coins=47;
  assert.ok(!open(run.player));
  const restored=loadRun(JSON.stringify(run));
  assert.ok(restored&&open(restored.player)&&open(restored.lastAnchor));
  assert.equal(restored.coins,47);
  assert.ok(Math.hypot(restored.player.x-run.player.x,restored.player.z-run.player.z)<1);
  run.player={x:0,z:100};
  assert.equal(loadRun(JSON.stringify(run)),null);
});

test("the commons desk connects to both rear ramps and the library",()=>{
  for(const goal of [{x:-21,z:32},{x:22,z:32},{x:8,z:59},{x:19,z:44}]){
    const path=findPath(commonsCheckIn,goal);
    assert.ok(path.length>0,`no route to ${JSON.stringify(goal)}`);
    assert.deepEqual(path.at(-1),goal);
  }
});
