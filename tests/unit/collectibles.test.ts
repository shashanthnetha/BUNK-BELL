import test from 'node:test';
import assert from 'node:assert/strict';
import { createPages, grabPages, lostPages, pagesLeft } from '../../src/collectibles.ts';

test('lost pages auto-collect on contact, once each, and track the set',()=>{
  const pages=createPages();
  assert.equal(pagesLeft(pages),5);
  assert.deepEqual(grabPages(pages,{x:lostPages[0].p.x+4,z:lostPages[0].p.z}),[]);
  assert.deepEqual(grabPages(pages,lostPages[0].p),[0]);
  assert.deepEqual(grabPages(pages,lostPages[0].p),[]);
  assert.equal(pagesLeft(pages),4);
  for(const page of lostPages)grabPages(pages,page.p);
  assert.equal(pagesLeft(pages),0);
  assert.equal(grabPages(pages,lostPages[2].p).length,0);
});
