import {test} from 'node:test';
import assert from 'node:assert/strict';
import {beginCampusJob,campusJobs,campusJobAction,campusJobTarget,expireCampusJobs,offered,cleanContacts,campusJobExposure} from '../../src/campus-jobs.ts';
import {findPath} from '../../src/navigation.ts';
import {createRun,loadRun} from '../../src/rules.ts';
import {questMarkers} from '../../src/quest-markers.ts';
import {open} from '../../src/site.ts';

for(const job of campusJobs)test(`${job.title} uses reachable legs and survives a v1 reload without duplicating reward`,()=>{
  let r=createRun(17,'express');r.player={...job.anchor};
  assert.ok(beginCampusJob(r,job.id,0));assert.ok(!beginCampusJob(r,job.id,0));
  assert.equal(questMarkers(r).find(j=>j.title===job.title)?.state,'TRACKED');
  for(let i=0;i<(job.id==='relay'?3:2);i++){
    const t=campusJobTarget(r,job.id)!;assert.ok(open(t.p));assert.ok(findPath(r.player,t.p).length);
    r.player=t.p;assert.ok(campusJobAction(r,job.id));r=loadRun(JSON.stringify(r))!;assert.ok(r);
  }
  assert.ok(r.contacts?.[job.id]);assert.equal(r.cred,10);assert.equal(r.coins,20+job.reward+(job.id==='attendance'?8:0));
  assert.equal(campusJobAction(r,job.id),null);assert.equal(questMarkers(r).find(j=>j.title===job.title)?.state,'COMPLETED');
  assert.deepEqual(cleanContacts({...r.contacts,unexpected:true}),{[job.id]:true});
});

test('Lunch changes pickup, provides a contextual cue and preserves a recoverable warm-order expiry',()=>{
  const r=createRun(17);const j=campusJobs[1];r.player=j.anchor;r.minute=802;
  assert.ok(!offered(r,'attendance'));assert.ok(beginCampusJob(r,'rush',0));
  const lunch=campusJobTarget(r,'rush')!;assert.match(lunch.label,/Queue/);r.player=lunch.p;
  campusJobAction(r,'rush',3);assert.ok(campusJobExposure(r,3)<1);assert.equal(campusJobExposure(r,1),1);
  r.elapsed=r.campusJobs!.rush!.cargoDue!;r.nodes.forEach(n=>n.next=r.elapsed+30);
  assert.match(expireCampusJobs(r)[0],/expired/);assert.equal(loadRun(JSON.stringify(r))?.campusJobs?.rush?.outcome,'expired');
  assert.equal(r.coins,20);assert.equal(r.cred,0);assert.match(questMarkers(r).find(x=>x.title===j.title)!.state,/FAILED/);
});

test('relay and attendance expiry cannot be paid after reload; referral needs persistent network',()=>{
  for(const job of [campusJobs[0],campusJobs[2]]){
    const r=createRun(7,'express');r.player=job.anchor;
    if(job.id==='attendance'){
      assert.ok(!beginCampusJob(r,job.id,1));r.contacts={relay:true};
    }
    assert.ok(beginCampusJob(r,job.id,1));const target=campusJobTarget(r,job.id)!;assert.ok(findPath(r.player,target.p).length);
    r.player=target.p;r.elapsed=r.campusJobs![job.id]!.due;r.nodes.forEach(n=>n.next=r.elapsed+30);
    assert.equal(campusJobAction(r,job.id)?.cue,'fail');assert.equal(loadRun(JSON.stringify(r))?.campusJobs?.[job.id]?.outcome,'expired');
    assert.equal(r.coins,20);
  }
});