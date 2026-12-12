import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutFor, lookGain, renderScale, sheetScrolls, TOUCH_LOOK_GAIN, touchEnabled } from '../../src/touch-controls.ts';

test('touch controls follow a coarse pointer unless the player forces them',()=>{
  assert.equal(touchEnabled('auto',true),true);
  assert.equal(touchEnabled('auto',false),false);
  assert.equal(touchEnabled('on',false),true);
  assert.equal(touchEnabled('off',true),false);
});

test('a wide window keeps the desktop HUD and narrow ones pick a thumb side',()=>{
  assert.equal(layoutFor(1440,900),'desktop');
  assert.equal(layoutFor(1280,800),'desktop');
  assert.equal(layoutFor(390,760),'portrait');
  assert.equal(layoutFor(768,1024),'portrait');
  assert.equal(layoutFor(844,390),'landscape');
  assert.equal(layoutFor(900,560),'landscape');
  // A thumb-driven browser that reports a desktop-sized viewport still gets the
  // touch layout, or the pads land on top of the pause chip.
  assert.equal(layoutFor(1600,719,true),'landscape');
  assert.equal(layoutFor(1600,719,false),'desktop');
  assert.equal(layoutFor(820,1180,true),'portrait');
});

test('phones render below native device pixels, desktops keep their old rules',()=>{
  // Desktop is unchanged by this work.
  assert.equal(renderScale(2,false,'medium'),1);
  assert.equal(renderScale(2,false,'low'),1.5);
  assert.equal(renderScale(2,false,'high'),0.65);
  assert.equal(renderScale(1,false,'high'),1);
  // A 3x phone at medium renders at 1.5x CSS pixels, not 3x.
  assert.equal(renderScale(3,true,'medium'),2);
  assert.equal(renderScale(2,true,'medium'),1.33);
  assert.equal(renderScale(3,true,'high'),1.5);
  assert.equal(renderScale(3,true,'low'),2.61);
  // A 1x screen never renders below itself, and junk input stays sane.
  assert.equal(renderScale(1,true,'medium'),1);
  assert.equal(renderScale(Number.NaN,true,'medium'),1);
});

test('a thumb drag turns further per pixel than a mouse drag',()=>{
  assert.equal(lookGain('mouse',1),1);
  assert.equal(lookGain('pen',1),1);
  assert.equal(lookGain('touch',1),TOUCH_LOOK_GAIN);
  assert.equal(lookGain('touch',0.5),TOUCH_LOOK_GAIN*0.5);
});

test('short screens scroll the sheet instead of clipping it',()=>{
  assert.equal(sheetScrolls(900),false);
  assert.equal(sheetScrolls(390),true);
});
