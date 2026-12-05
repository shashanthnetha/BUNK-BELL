import test from "node:test";
import assert from "node:assert/strict";
import { advanceTime, buy, collect, confront, createRun, effectOn, exposure, loadRun, multiplier, phase, tickRun, useItem, workQuest } from "../../src/rules.ts";
import { pulses, quests, recovery, spawn } from "../../src/site.ts";

test("the published timetable and compressed scoring windows advance",()=>{
  const run=createRun(4);
  assert.equal(run.minute,550);
  assert.equal(phase(779.99),"Class");
  assert.equal(phase(780),"Lunch");
  assert.equal(phase(840),"Class");
  assert.equal(phase(960),"Done");
  tickRun(run,30,spawn,0);
  assert.ok(Math.abs(run.minute-(550+410/60))<1e-6);
  assert.ok(run.score>0);
  const events=advanceTime(run,780-run.minute);
  assert.deepEqual(events.slice(-3),["CLASS_WINDOW_END","LUNCH_START","BELL"]);
  assert.equal(events.filter(event=>event==="BELL").length,4);
  assert.equal(run.windows,4);
  const score=run.score;
  assert.equal(phase(run.minute),"Lunch");
  tickRun(run,2,spawn,0);
  assert.equal(run.score,score);
});

test("idle decay and timer-based powerups are independent of clock minutes",()=>{
  const run=createRun(1,"express");
  tickRun(run,50,spawn,0);
  assert.equal(multiplier(run),.25);
  assert.equal(buy(run,"chai"),true);
  assert.equal(buy(run,"cool"),false);
  assert.equal(run.coins,0);
  assert.equal(useItem(run)?.id,"chai");
  tickRun(run,19,spawn,0);
  assert.equal(effectOn(run,"chai"),true);
  tickRun(run,1,spawn,0);
  assert.equal(effectOn(run,"chai"),false);
});

test("quest stages require proximity and rewards are granted once after restore",()=>{
  const run=createRun(2);
  assert.equal(workQuest(run,1),"");
  [quests[1].start,quests[1].pickup,quests[1].end].forEach(p=>{run.player=p;assert.notEqual(workQuest(run,1),"");});
  const restored=loadRun(JSON.stringify(run))!;
  assert.equal(restored.cred,10);
  assert.equal(restored.coins,44);
  assert.equal(workQuest(restored,1),"");
  assert.equal(restored.coins,44);
  assert.equal(loadRun(JSON.stringify({...run,version:999})),null);
  assert.equal(loadRun(JSON.stringify({...run,coins:-5})),null);
  assert.equal(loadRun(JSON.stringify({...run,player:{x:800,z:3}})),null);
});

test("Pulse cooldown survives reload and awards Flow for active work",()=>{
  const run=createRun(2);
  run.player=pulses[0];
  run.quest[1]=2;
  assert.equal(collect(run,0),17);
  const resumed=loadRun(JSON.stringify(run))!;
  assert.equal(collect(resumed,0),0);
  tickRun(resumed,89,resumed.player,0);
  assert.equal(collect(resumed,0),0);
  tickRun(resumed,1,resumed.player,0);
  assert.ok(collect(resumed,0)>0);
});

test("confrontation consumes part of a window and the run continues",()=>{
  const run=createRun(17);
  tickRun(run,15,spawn,0);
  const minute=run.minute;
  assert.equal(confront(run),7);
  assert.equal(run.score,22.5);
  assert.equal(run.heat,35);
  assert.equal(run.minute,minute+4);
  assert.deepEqual(run.player,recovery);
  tickRun(run,5,spawn,4);
  assert.ok(run.score>22.5);
  assert.equal(run.catches,1);
  assert.equal(confront(run),0);
});

test("situational roles and lunch social cover reduce suspicion",()=>{
  const run=createRun(1);
  const plain=exposure(run,0,false);
  run.quest[2]=2;
  run.player=quests[2].start;
  assert.ok(exposure(run,0,false)<plain);
  run.player={x:13,z:31};
  assert.ok(exposure(run,0,false)>plain);
  run.minute=780;
  assert.ok(exposure(run,2,false)<exposure(run,0,false));
});
