// Sky and atmosphere math. Pure functions only (no Babylon imports) so the
// unit tests run under plain node, the same way daylight.ts does.
import type { Daylight, RGB } from './daylight.ts';

export type CloudPuff = { dx: number; dy: number; dz: number; scale: number; spin: number; shade: number };
export type CloudBank = { x: number; y: number; z: number; speed: number; puffs: CloudPuff[] };
export type SkyGradient = { zenith: RGB; horizon: RGB; haze: RGB };

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixRGB = (a: RGB, b: RGB, t: number): RGB => ({ r: mix(a.r, b.r, t), g: mix(a.g, b.g, t), b: mix(a.b, b.b, t) });
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// Tiny deterministic generator so the cloud layout is identical on every load.
export function cloudSeed(seed: number) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// Flat banks of puffs: each bank drifts as one body, puffs overlap into a ragged
// cumulus silhouette instead of reading as separate spheres.
export function cloudBanks(seed = 7, count = 8): CloudBank[] {
  const rnd = cloudSeed(seed);
  const banks: CloudBank[] = [];
  for (let i = 0; i < count; i++) {
    const puffs: CloudPuff[] = [];
    const n = 6 + Math.floor(rnd() * 3);
    for (let p = 0; p < n; p++) {
      const spread = (p - (n - 1) / 2) / ((n - 1) / 2);
      const mound = 1 - Math.abs(spread) * .55;
      puffs.push({
        dx: spread * (6.4 + rnd() * 1.6),
        dy: (mound - .62) * 2.1 + (rnd() - .5) * 1.1,
        dz: (rnd() - .5) * 3.2,
        scale: (5.4 + rnd() * 3.2) * mound + 2.2,
        spin: (rnd() - .5) * .4,
        shade: .84 + rnd() * .16,
      });
    }
    banks.push({ x: -75 + rnd() * 150, y: 22 + rnd() * 13, z: -40 + rnd() * 105, speed: .45 + rnd() * .85, puffs });
  }
  return banks;
}

// Banks travel along +X and wrap around the campus footprint.
export function cloudX(baseX: number, elapsed: number, speed: number, span = 75) {
  const width = span * 2;
  return (((baseX + elapsed * speed + span) % width) + width) % width - span;
}

// The flat daylight sky colour is the mid sky. The dome deepens toward the
// zenith and picks up the haze colour at the horizon so distant geometry fades
// into the sky instead of ending on a hard band.
export function skyGradient(day: Daylight): SkyGradient {
  const zenith = { r: day.sky.r * .84, g: day.sky.g * .9, b: day.sky.b * .98 };
  const haze = mixRGB(day.sky, day.fog, .5);
  const horizon = mixRGB(day.sky, day.fog, .66);
  return { zenith, horizon, haze };
}

// Cloud bodies take a little of the sky colour so they sit in the light instead
// of glowing flat white, and warm slightly with the sun.
export function cloudTint(day: Daylight): RGB {
  const lit = mixRGB({ r: 1, g: 1, b: 1 }, day.sunColor, .22);
  return mixRGB(lit, day.sky, .18);
}

export function rgbCSS(c: RGB) {
  const byte = (v: number) => Math.round(clamp01(v) * 255);
  return `rgb(${byte(c.r)},${byte(c.g)},${byte(c.b)})`;
}

// Vertical sky gradient stops, top of the dome first, for the canvas texture.
export function skyStops(day: Daylight): { zenith: string; horizon: string } {
  const g = skyGradient(day);
  return { zenith: rgbCSS(g.zenith), horizon: rgbCSS(g.horizon) };
}
