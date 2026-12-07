import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, confront, loadRun } from '../../src/rules.ts';
import { findPath } from '../../src/navigation.ts';
import { distance, open, zone } from '../../src/site.ts';
import { abandonFest, actFest, arriveFestHelper, beginFest, fest, festClock, festDeadline, festOffer, proposedFestDeadline, festExposure, festSpeed, festTarget, markShortcut, type FestAction } from '../../src/tech-fest.ts';
const start=()=>{const r=createRun(12);r.minute=fest.opens;return r;};
function perform(r:ReturnType<typeof start>,action:FestAction){
  const target=action==='cable'?fest.cable:festTarget(r)?.p;
  assert.ok(target);r.player={...target};return actFest(r,action);
}
test('all Tech Fest points and routes are reachable including the physical helper delivery',()=>{
  const nodes=[fest.adapter,fest.serviceAdapter,fest.serviceRamp,fest.poster,fest.delivery,fest.helper,fest.cable];
  for(const p of nodes)assert.ok(open(p),JSON.stringify(p));
  for(const [a,b] of [[fest.adapter,fest.delivery],[fest.serviceAdapter,fest.serviceRamp],[fest.serviceRamp,fest.delivery],[fest.poster,fest.delivery],[fest.helper,fest.delivery],[fest.cable,fest.delivery]]){
    const path=findPath(a,b);assert.ok(path.length>0&&distance(path.at(-1)!,b)<.5,`${JSON.stringify(a)} to ${JSON.stringify(b)}`);
  }
});
test('volunteers use contextual cover, carry both props and earn the spare cable bonus only once after restore',()=>{
  const r=start();r.minute--;
  assert.equal(beginFest(r,'volunteer'),false);
  r.minute++;
  assert.equal(beginFest(r,'volunteer'),true);
  assert.match(perform(r,'adapter'),/packed/);
  assert.equal(festSpeed(r,0),.84);
  assert.equal(festExposure(r,0),.73);
  assert.match(perform(r,'cable'),/remember/);
  perform(r,'deliver');perform(r,'poster');
  assert.match(perform(r,'deliver'),/setup complete/);
  assert.equal(r.techRep,3);assert.equal(r.cred,16);assert.equal(r.coins,70);
  const restored=loadRun(JSON.stringify(r))!;
  assert.equal(restored.fest?.result,'full');assert.equal(actFest(restored,'deliver'),'');assert.equal(restored.coins,r.coins);
});
test('fast setup has a noisy ramp, survives confrontation, and pays partial at 14:00',()=>{
  const r=start();assert.equal(beginFest(r,'fast'),true);perform(r,'adapter');
  r.player={...fest.serviceRamp};assert.equal(markShortcut(r),true);assert.equal(r.heat,6);assert.equal(markShortcut(r),false);
  r.elapsed=r.graceUntil+1;confront(r);assert.equal(r.catches,1);assert.equal(r.fest?.cargo,'adapter');
  perform(r,'deliver');r.minute=780;r.player={...fest.poster};
  assert.equal(zone(r.player),'Canteen');assert.equal(festSpeed(r,3),.82);
  r.minute=840;assert.match(festClock(r),/partial delivery/);assert.equal(r.fest?.result,'partial');assert.equal(r.coins,28);
});
test('late Express offers price each route by a minimum play window and persist the agreed deadline',()=>{
  const r=createRun(4,'express');r.minute=809.99;r.cred=10;
  assert.ok(festOffer(r));
  assert.equal(proposedFestDeadline(r,'volunteer'),940);
  assert.equal(proposedFestDeadline(r,'fast'),905);
  assert.equal(proposedFestDeadline(r,'social'),915);
  assert.ok(beginFest(r,'volunteer'));perform(r,'adapter');
  const restored=loadRun(JSON.stringify(r))!;
  assert.equal(festDeadline(restored),940);
  restored.minute=fest.ends;assert.equal(festClock(restored),'');
  assert.equal(restored.fest?.cargo,'adapter');
  restored.minute=939;restored.elapsed=14;confront(restored);
  assert.equal(restored.fest?.cargo,'adapter');
  assert.match(festClock(restored),/no deliveries/);
  assert.equal(restored.fest?.cargo,null);assert.equal(festClock(restored),'');
  const tooLate=createRun(4,'express');tooLate.minute=810;
  assert.equal(beginFest(tooLate,'fast'),false);
});

test('legacy active job keeps the original deadline rather than gaining extra time on load',()=>{
  const r=start();beginFest(r,'volunteer');delete r.fest!.deadline;
  const restored=loadRun(JSON.stringify(r))!;
  assert.equal(festDeadline(restored),840);
  restored.minute=840;assert.match(festClock(restored),/no deliveries/);
});

test('social requires Cred, waits for helper arrival, and abandon is free',()=>{
  const r=start();assert.equal(beginFest(r,'social'),false);r.cred=10;assert.equal(beginFest(r,'social'),true);
  perform(r,'helper');perform(r,'poster');perform(r,'deliver');
  assert.equal(r.fest?.result,'active');assert.equal(r.fest?.delivered,2);
  assert.match(arriveFestHelper(r)??'',/setup complete/);assert.equal(r.techRep,2);
  const second=start();beginFest(second,'volunteer');assert.match(abandonFest(second),/No penalty/);assert.equal(second.coins,20);
});
