// Replayability: a seeded "event day" changes how a shift plays before the
// player takes a step. Rain shortens sightlines and masks footsteps; an
// inspection day tightens the DC and pays out for a clean sheet. Pure data and
// math only (no Babylon imports) so the rules are unit-tested.
import type { Daylight, RGB } from './daylight.ts';
import { zone } from './site.ts';
import type { Run } from './rules.ts';

export const eventDays = ['ordinary', 'rain', 'inspection'] as const;
export type EventDay = typeof eventDays[number];

const hash = (seed: number) => {
  let v = Math.imul((seed >>> 0) || 1, 2654435761) >>> 0;
  v ^= v >>> 15;
  v = Math.imul(v, 2246822519) >>> 0;
  v ^= v >>> 13;
  return v >>> 0;
};

/** Deterministic per-shift weather and inspection roll, so a reload plays the same day. */
export function eventDayFor(seed: number): EventDay {
  const roll = hash(seed) % 100;
  return roll < 34 ? 'ordinary' : roll < 67 ? 'rain' : 'inspection';
}

export interface DayModifiers {
  sight: number; hearing: number; suspicion: number; crowdPace: number;
  label: string; short: string; detail: string;
}

export function dayModifiers(day: EventDay): DayModifiers {
  if (day === 'rain') return {
    sight: .86, hearing: .6, suspicion: 1, crowdPace: 1.14,
    label: 'Rain day', short: 'RAIN',
    detail: 'Rain shortens sightlines and masks footsteps. Students hurry between buildings.',
  };
  if (day === 'inspection') return {
    sight: 1.05, hearing: 1, suspicion: 1.26, crowdPace: 1.06,
    label: 'Inspection day', short: 'INSPECTION',
    detail: 'The DC inspects corridors 12:10-12:50. Attention climbs faster; end it under 25 Heat for a clean sheet.',
  };
  return {
    sight: 1, hearing: 1, suspicion: 1, crowdPace: 1,
    label: 'Ordinary day', short: 'ORDINARY',
    detail: 'A normal campus day. No modifier.',
  };
}

export const inspection = { start: 730, end: 770, cleanHeat: 25, creep: .14, bonusCoins: 25, bonusCred: 10 };
export const inspectionActive = (minute: number) => minute >= inspection.start && minute < inspection.end;
/** Places the inspection accepts as "where you should be". */
export const shelteredZones = ['Classroom', 'Library', 'Canteen'];

/**
 * Runs the day's own clock: announces the inspection, applies its Heat creep and
 * settles the clean-sheet bonus once. Returns a line to show, or ''.
 */
export function eventTick(run: Run, dt: number) {
  if (run.eventDay !== 'inspection') return '';
  const stage = run.eventStage ?? 0;
  if (stage === 0 && run.minute >= inspection.start) {
    run.eventStage = 1;
    return 'Inspection under way · DC agents are checking corridors until 12:50. Keep Heat under 25.';
  }
  if (stage !== 1) return '';
  if (!shelteredZones.includes(zone(run.player))) run.heat = Math.min(100, run.heat + inspection.creep * dt);
  if (run.minute < inspection.end) return '';
  run.eventStage = 2;
  if (run.heat < inspection.cleanHeat) {
    run.coins += inspection.bonusCoins;
    run.cred += inspection.bonusCred;
    return `Clean inspection · +${inspection.bonusCoins} coins · +${inspection.bonusCred} Cred`;
  }
  return 'Inspection closed · Heat stayed too high for the clean-sheet bonus.';
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixRGB = (a: RGB, b: RGB, t: number): RGB => ({ r: mix(a.r, b.r, t), g: mix(a.g, b.g, t), b: mix(a.b, b.b, t) });
const grey: RGB = { r: .42, g: .46, b: .5 };

/** Overcast light for a wet shift: flat sun, grey sky, thicker haze. */
export function overcast(day: Daylight, wet: boolean): Daylight {
  if (!wet) return day;
  return {
    sunDirection: { ...day.sunDirection },
    sunColor: mixRGB(day.sunColor, { r: .78, g: .8, b: .84 }, .55),
    sunIntensity: day.sunIntensity * .34,
    ambientSky: mixRGB(day.ambientSky, grey, .4),
    ambientGround: mixRGB(day.ambientGround, { r: .3, g: .31, b: .3 }, .35),
    ambientIntensity: day.ambientIntensity * .96,
    fog: mixRGB(day.fog, { r: .58, g: .62, b: .66 }, .62),
    sky: mixRGB(day.sky, { r: .40, g: .44, b: .48 }, .66),
  };
}

/** One-line HUD label: the day, plus the inspection countdown while it is pending. */
export function dayLabel(run: Run) {
  const day = run.eventDay ?? 'ordinary';
  const modifiers = dayModifiers(day);
  if (day !== 'inspection') return { text: modifiers.short, detail: modifiers.detail };
  const stage = run.eventStage ?? 0;
  if (stage === 1) return { text: `${modifiers.short} NOW`, detail: modifiers.detail };
  if (stage === 2) return { text: `${modifiers.short} DONE`, detail: modifiers.detail };
  const left = Math.max(0, inspection.start - run.minute);
  return { text: `${modifiers.short} · ${left}m`, detail: modifiers.detail };
}
