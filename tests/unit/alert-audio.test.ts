import test from 'node:test';
import assert from 'node:assert/strict';
import { alertTuning, escalations } from '../../src/alert-audio.ts';
import type { Awareness } from '../../src/stealth.ts';

const guard=(state:Awareness,suspicion=30)=>({id:'Patroller',state,suspicion});

test('a first sighting ticks, then the lock-on sting fires as it escalates',()=>{
  const previous=new Map<string,Awareness>(), cues=new Map<string,number>();
  assert.deepEqual(escalations(previous,cues,[guard('ROUTINE',0)],1),[]);
  assert.deepEqual(escalations(previous,cues,[guard('NOTICE',24)],2).map(e=>e.cue),['suspicion']);
  assert.deepEqual(escalations(previous,cues,[guard('VERIFY',46)],2.5).map(e=>e.cue),[]);
  assert.deepEqual(escalations(previous,cues,[guard('APPROACH',70)],5).map(e=>e.cue),['spotted']);
  assert.deepEqual(escalations(previous,cues,[guard('CONFRONT',100)],8).map(e=>e.cue),['spotted']);
});

test('holding a state stays silent and the cooldown throttles rapid changes',()=>{
  const previous=new Map<string,Awareness>(), cues=new Map<string,number>();
  escalations(previous,cues,[guard('NOTICE',22)],1);
  for(let i=0;i<6;i++)assert.deepEqual(escalations(previous,cues,[guard('NOTICE',22)],1+i*.1),[]);
  assert.deepEqual(escalations(previous,cues,[guard('APPROACH',70)],1.4).map(e=>e.cue),['spotted']);
  // A further jump inside the cooldown is dropped, not queued: holding the
  // state afterwards must not fire a delayed duplicate.
  assert.deepEqual(escalations(previous,cues,[guard('CONFRONT',100)],1.8),[]);
  assert.deepEqual(escalations(previous,cues,[guard('CONFRONT',100)],1.4+alertTuning.cooldown+.05),[]);
});

test('losing the player releases one quiet cue and re-arms the sting',()=>{
  const previous=new Map<string,Awareness>(), cues=new Map<string,number>();
  escalations(previous,cues,[guard('APPROACH',80)],1);
  const lost=escalations(previous,cues,[guard('ROUTINE',0)],4);
  assert.deepEqual(lost.map(e=>e.cue),['lost']);
  assert.deepEqual(escalations(previous,cues,[guard('ROUTINE',0)],5),[]);
  // The release cue also starts the cooldown, so a fresh tick waits its turn.
  assert.deepEqual(escalations(previous,cues,[guard('NOTICE',21)],6),[]);
  assert.deepEqual(escalations(previous,cues,[guard('VERIFY',48)],6.5),[]);
  assert.deepEqual(escalations(previous,cues,[guard('APPROACH',72)],4+alertTuning.cooldown+.05).map(e=>e.cue),['spotted']);
});

test('guards are tracked separately and dropped when they leave the roster',()=>{
  const previous=new Map<string,Awareness>(), cues=new Map<string,number>();
  escalations(previous,cues,[{id:'A',state:'ROUTINE',suspicion:0},{id:'B',state:'ROUTINE',suspicion:0}],1);
  const both=escalations(previous,cues,[{id:'A',state:'NOTICE',suspicion:22},{id:'B',state:'VERIFY',suspicion:40}],2);
  assert.deepEqual(both.map(e=>`${e.id}:${e.cue}`),['A:suspicion','B:spotted']);
  escalations(previous,cues,[{id:'A',state:'NOTICE',suspicion:22}],3);
  assert.equal(previous.size,1);
  assert.equal(cues.has('B'),false);
});

test('a guard appearing for the first time never fires on entry',()=>{
  const previous=new Map<string,Awareness>(), cues=new Map<string,number>();
  assert.deepEqual(escalations(previous,cues,[{id:'Floater',state:'CONFRONT',suspicion:100}],9),[]);
});
