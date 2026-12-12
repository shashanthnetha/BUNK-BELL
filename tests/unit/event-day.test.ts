import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, loadRun } from '../../src/rules.ts';
import { daylightAt } from '../../src/daylight.ts';
import {
  dayLabel, dayModifiers, eventDayFor, eventDays, eventTick, inspection, overcast,
} from '../../src/event-day.ts';
import { point } from '../../src/site.ts';

const classroom = point(-10, 31);
const courtyard = point(0, -14);

test('the event day is seeded, so a reload plays the same shift', () => {
  for (const seed of [1, 7, 6627, 13571, 99991]) {
    assert.equal(eventDayFor(seed), eventDayFor(seed));
    assert.ok(eventDays.includes(eventDayFor(seed)));
  }
  const days = new Set(Array.from({ length: 200 }, (_, i) => eventDayFor(i + 1)));
  assert.deepEqual([...days].sort(), [...eventDays].sort());
});

test('a fresh run carries its seeded day, and a save keeps or repairs it', () => {
  const run = createRun(6627);
  assert.equal(run.eventDay, eventDayFor(6627));
  assert.equal(run.eventStage, 0);
  assert.equal(loadRun(JSON.stringify(run))?.eventDay, run.eventDay);
  const broken = { ...run, eventDay: 'snow', eventStage: 9 };
  const repaired = loadRun(JSON.stringify(broken))!;
  assert.equal(repaired.eventDay, eventDayFor(6627));
  assert.equal(repaired.eventStage, 0);
});

test('rain dims sight, masks footsteps and hurries the crowd', () => {
  const rain = dayModifiers('rain');
  assert.ok(rain.sight < 1);
  assert.ok(rain.hearing < 1);
  assert.ok(rain.crowdPace > 1);
  assert.equal(rain.suspicion, 1);
  assert.equal(dayModifiers('ordinary').suspicion, 1);
  assert.ok(dayModifiers('inspection').suspicion > 1);
});

test('overcast keeps the clock but flattens the light', () => {
  const day = daylightAt(700);
  assert.equal(overcast(day, false), day);
  const wet = overcast(day, true);
  assert.ok(wet.sunIntensity < day.sunIntensity);
  assert.ok(wet.sky.r < day.sky.r && wet.sky.g < day.sky.g && wet.sky.b < day.sky.b);
  assert.ok(wet.fog.r < day.fog.r && wet.fog.b < day.fog.b);
});

test('the inspection announces itself, creeps Heat outdoors and shelters classrooms', () => {
  const run = createRun(1);
  run.eventDay = 'inspection';
  run.minute = inspection.start;
  assert.match(eventTick(run, 1 / 60), /Inspection under way/);
  assert.equal(run.eventStage, 1);
  assert.equal(eventTick(run, 1 / 60), '', 'the announcement only fires once');

  const outdoors = createRun(1);
  Object.assign(outdoors, { eventDay: 'inspection', eventStage: 1, minute: inspection.start + 5, player: { ...courtyard } });
  eventTick(outdoors, 1);
  assert.ok(outdoors.heat > 0);

  const indoors = createRun(1);
  Object.assign(indoors, { eventDay: 'inspection', eventStage: 1, minute: inspection.start + 5, player: { ...classroom } });
  eventTick(indoors, 1);
  assert.equal(indoors.heat, 0);
});

test('a clean inspection pays once, and a hot one does not', () => {
  const clean = createRun(1);
  Object.assign(clean, { eventDay: 'inspection', eventStage: 1, minute: inspection.end, heat: 4, coins: 20, cred: 0 });
  assert.match(eventTick(clean, 1 / 60), /Clean inspection/);
  assert.equal(clean.coins, 20 + inspection.bonusCoins);
  assert.equal(clean.cred, inspection.bonusCred);
  assert.equal(clean.eventStage, 2);
  assert.equal(eventTick(clean, 1 / 60), '', 'the bonus is settled once');
  assert.equal(clean.coins, 20 + inspection.bonusCoins);

  const hot = createRun(1);
  Object.assign(hot, { eventDay: 'inspection', eventStage: 1, minute: inspection.end, heat: 60, coins: 20, cred: 0 });
  assert.match(eventTick(hot, 1 / 60), /too high/);
  assert.equal(hot.coins, 20);
  assert.equal(hot.cred, 0);
});

test('ordinary and rain days run no inspection script', () => {
  const run = createRun(1);
  Object.assign(run, { eventDay: 'rain', minute: inspection.start + 1 });
  assert.equal(eventTick(run, 1), '');
  assert.equal(run.eventStage, 0);
});

test('the HUD chip counts down to an inspection and drops out on an ordinary day', () => {
  const run = createRun(1);
  Object.assign(run, { eventDay: 'inspection', minute: inspection.start - 10 });
  assert.match(dayLabel(run).text, /INSPECTION · 10m/);
  run.eventStage = 1;
  assert.match(dayLabel(run).text, /NOW/);
  run.eventStage = 2;
  assert.match(dayLabel(run).text, /DONE/);
  run.eventDay = 'ordinary';
  assert.equal(dayLabel(run).text, 'ORDINARY');
});
