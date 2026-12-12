import test from 'node:test';
import assert from 'node:assert/strict';
import { approachSpeed, crowdAvoidance, rampSpeed, turnToward, type Mover } from '../../src/steering.ts';
import { point } from '../../src/site.ts';

const walker = (x: number, z: number, speed = 1.8, heading = 0, activity?: string): Mover => ({
  p: point(x, z), heading, speed, activity,
});

test('a walker slows into the goal instead of snapping to a stop', () => {
  assert.equal(approachSpeed(0, 2), 0);
  assert.ok(approachSpeed(.3, 2) < approachSpeed(1.5, 2));
  assert.equal(approachSpeed(40, 2), 2);
  assert.ok(approachSpeed(.6, 2, 9) > approachSpeed(.6, 2, 4));
});

test('speed ramps up gently and brakes hard', () => {
  const accelerated = rampSpeed(0, 2, .1, 7, 14);
  assert.ok(accelerated > 0 && accelerated < .75);
  const braked = rampSpeed(2, 0, .1, 7, 14);
  assert.ok(braked < 2 && braked > 0);
  assert.equal(rampSpeed(2, 2, .1), 2);
});

test('turning is rate limited and takes the short way round', () => {
  const step = turnToward(0, Math.PI / 2, .1, 3);
  assert.ok(Math.abs(step - .3) < 1e-9);
  const across = turnToward(3, -3, .1, 3);
  assert.ok(across > 3, 'crosses the wrap point forward instead of unwinding backwards');
  assert.equal(turnToward(1, 1, .1, 3), 1);
});

test('an empty corridor asks for no bend and no braking', () => {
  const self = walker(0, 0);
  assert.deepEqual(crowdAvoidance(self, { x: 0, z: 1 }, [], point(30, 30), 8), { bend: 0, limit: 1 });
});

test('someone standing in the way bends the walk around them and slows it', () => {
  const self = walker(0, 0);
  const ahead = walker(.1, .7, 0);
  const { bend, limit } = crowdAvoidance(self, { x: 0, z: 1 }, [self, ahead], point(30, 30), 8);
  assert.ok(bend > 0, 'steps aside');
  assert.ok(limit < 1, 'and slows down');
  const behind = walker(.1, -.7, 0);
  assert.deepEqual(crowdAvoidance(self, { x: 0, z: 1 }, [self, behind], point(30, 30), 8), { bend: 0, limit: 1 });
});

test('the player always gets more room than another student', () => {
  const self = walker(0, 0);
  const student = crowdAvoidance(self, { x: 0, z: 1 }, [self, walker(0, 1, 0)], point(30, 30), 8);
  const player = crowdAvoidance(self, { x: 0, z: 1 }, [self], point(0, 1), 8);
  assert.ok(player.limit < student.limit);
  assert.ok(player.bend > student.bend);
  const behind = crowdAvoidance(self, { x: 0, z: 1 }, [self], point(0, -1), 8);
  assert.deepEqual(behind, { bend: 0, limit: 1 });
});

test('a queue keeps its line instead of sidestepping itself', () => {
  const self = walker(0, 0, 0, 0, 'queue');
  const ahead = walker(0, .5, 0, 0, 'queue');
  const { bend, limit } = crowdAvoidance(self, { x: 0, z: 1 }, [self, ahead], point(30, 30), 8);
  assert.equal(bend, 0);
  assert.ok(limit < 1, 'still keeps a gap');
});
