import test from 'node:test';
import assert from 'node:assert/strict';
import { inside, worldLandmarks, footprints } from '../../src/data/world.ts';
import { findPath, clearPath, navigationSurface } from '../../src/navigation.ts';
import { spawn, open, quests, zone } from '../../src/site.ts';
import { createRun, loadRun, tickRun } from '../../src/rules.ts';
import { questMarkers } from '../../src/quest-markers.ts';

test('connected topology has distinct roofs, two public links, lawns and outdoor routes',()=>{
  assert.ok(footprints.block2.z+footprints.block2.d/2<footprints.block1.z-footprints.block1.d/2);
  assert.ok(footprints.library.x+footprints.library.w/2<footprints.block1.x-footprints.block1.w/2+.5);
  assert.ok(footprints.northLawn.z>footprints.southLawn.z);
  assert.ok(footprints.ground.x>footprints.block1.x&&footprints.ground.z>footprints.basketball.z);
  for(const landmark of worldLandmarks)assert.ok(landmark.mapShape.every(p=>inside(landmark.worldBounds,p)));
  for(const target of [footprints.block1,footprints.ground,{x:22,z:76.8},{x:-16,z:56},{x:-19,z:43},...quests.flatMap(q=>[q.start,q.pickup,q.end])]){
    assert.ok(open(target),JSON.stringify(target));
    for(const [from,to] of [[spawn,target],[target,spawn]]){
      const path=findPath(from,to);
      assert.ok(path.length,`${JSON.stringify(from)} -> ${JSON.stringify(to)}`);
      assert.ok(path.every((p,i)=>clearPath(path[i-1]??from,p)));
    }
  }
  assert.ok(clearPath({x:29.5,z:57.5},{x:29.5,z:77}),'two-sided fictional Block 1 gallery');
  assert.ok(!clearPath({x:19,z:57.4},{x:19,z:65}),'Block 1 wing walls are solid');
  assert.ok(clearPath({x:29,z:16.4},{x:40,z:16.4}),'forecourt to outdoor connection');
  assert.ok(clearPath({x:29,z:38.5},{x:41,z:38.5}),'rear to outdoor connection');
  assert.equal(zone(footprints.ground),'Large Ground');
  const mesh=navigationSurface();
  assert.ok(mesh.triangles.length>5000);
  assert.ok(mesh.triangles.every(i=>open(mesh.vertices[i],.4)));
});

test('discovery and job tracking round-trip without changing legacy save requirements',()=>{
  const run=createRun(2);
  delete run.discovered;
  assert.deepEqual(loadRun(JSON.stringify(run))?.discovered,[]);
  tickRun(run,1/60,footprints.ground,1);
  assert.ok(run.discovered?.includes('LARGE_GROUND'));
  run.quest=[1,2,3];run.trackedQuest=1;
  const restored=loadRun(JSON.stringify(run));
  assert.ok(restored);
  assert.deepEqual(questMarkers(restored).filter(m=>m.index<3).map(m=>m.state),['ACTIVE','TRACKED','COMPLETED']);
  assert.ok(restored.discovered?.includes('LARGE_GROUND'));
});
