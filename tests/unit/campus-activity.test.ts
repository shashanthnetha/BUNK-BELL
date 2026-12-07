import assert from 'node:assert/strict';
import test from 'node:test';
import { activityAnchors, newCampusActivity, queueAnchors } from '../../src/campus-activity.ts';
import { findPath } from '../../src/navigation.ts';
import { open, point } from '../../src/site.ts';

const positions=()=>Array.from({length:14},()=>point(0,-14));

test('activity anchors have unique IDs and accessible paths from the academic approach',()=>{
  const nodes=activityAnchors();
  assert.equal(new Set(nodes.map(n=>n.id)).size,nodes.length);
  for(const node of nodes){
    assert.ok(open(node.p,.42),node.id);
    assert.ok(findPath(point(0,24),node.p).length,node.id);
  }
});

test('the bells stagger arrivals, lunch departures and afternoon returns without changing the timetable',()=>{
  const plan=newCampusActivity(),p=positions();
  assert.equal(plan.update(550,0,p).filter(a=>a.activity==='arrive').length,7);
  assert.equal(plan.update(600,58,p).filter(a=>a.activity==='lecture').length,12);
  const lunch=plan.update(781,271,p);
  assert.equal(lunch.filter(a=>a.activity==='queue').length,1);
  assert.ok(lunch.some(a=>a.activity==='lecture'));
  const later=plan.update(803,295,p);
  assert.equal(later.filter(a=>a.activity==='queue').length,7);
  assert.equal(new Set(later.map(a=>a.id)).size,14);
  const returning=plan.update(843,343,p);
  assert.ok(returning.some(a=>a.activity==='queue')&&returning.some(a=>a.activity==='wait'));
  assert.equal(plan.update(880,385,p).filter(a=>a.activity==='lecture').length,12);
});

test('queue reservations advance only after service dwell and never share the same slot',()=>{
  const plan=newCampusActivity(),p=positions();
  p[0]=queueAnchors[0].p;
  assert.equal(plan.update(801,20,p)[0].id,'service:0');
  assert.equal(plan.update(801,24,p)[1].id,'service:1');
  const moved=plan.update(802,25,p);
  assert.equal(moved[0].activity,'canteen');
  assert.equal(moved[1].id,'service:0');
  assert.equal(moved[2].id,'service:1');
});
