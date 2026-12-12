// Dynamic time-of-day: keyframed sun, sky, fog and ambient across the 09:10-16:00 game day.
// Pure math (no Babylon imports) so the unit tests can run under plain node.
export type RGB = { r: number; g: number; b: number };
export type Daylight = {
  sunDirection: { x: number; y: number; z: number };
  sunColor: RGB; sunIntensity: number;
  ambientSky: RGB; ambientGround: RGB; ambientIntensity: number;
  fog: RGB; sky: RGB;
};
const hex = (value: string): RGB => {
  const n = parseInt(value.slice(1), 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
};
type Key = { minute: number; day: Daylight };
const keys: Key[] = [
  { minute: 550, day: { sunDirection: { x: .58, y: -1, z: .41 }, sunColor: hex('#ffeccb'), sunIntensity: 2.55, ambientSky: hex('#e5f2ff'), ambientGround: hex('#a48e72'), ambientIntensity: .67, fog: hex('#c2d1d8'), sky: hex('#8cb8db') } },
  { minute: 700, day: { sunDirection: { x: .22, y: -1.18, z: .28 }, sunColor: hex('#fff4e0'), sunIntensity: 2.72, ambientSky: hex('#ecf6ff'), ambientGround: hex('#ac957a'), ambientIntensity: .7, fog: hex('#ccd9dd'), sky: hex('#7aaedd') } },
  { minute: 840, day: { sunDirection: { x: -.32, y: -1, z: .34 }, sunColor: hex('#ffedcb'), sunIntensity: 2.5, ambientSky: hex('#e8f1fa'), ambientGround: hex('#a48e72'), ambientIntensity: .66, fog: hex('#cfd6d3'), sky: hex('#83b3dd') } },
  { minute: 960, day: { sunDirection: { x: -.8, y: -.55, z: .28 }, sunColor: hex('#ffb469'), sunIntensity: 2.42, ambientSky: hex('#f6e3c8'), ambientGround: hex('#9c846c'), ambientIntensity: .64, fog: hex('#e4c6a5'), sky: hex('#a3b8d4') } },
];
const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixRGB = (a: RGB, b: RGB, t: number): RGB => ({ r: mix(a.r, b.r, t), g: mix(a.g, b.g, t), b: mix(a.b, b.b, t) });
const clone = (d: Daylight): Daylight => ({
  sunDirection: { ...d.sunDirection },
  sunColor: { ...d.sunColor }, sunIntensity: d.sunIntensity,
  ambientSky: { ...d.ambientSky }, ambientGround: { ...d.ambientGround }, ambientIntensity: d.ambientIntensity,
  fog: { ...d.fog }, sky: { ...d.sky },
});
export function daylightAt(minute: number): Daylight {
  if (minute <= keys[0].minute) return clone(keys[0].day);
  const last = keys[keys.length - 1];
  if (minute >= last.minute) return clone(last.day);
  let a = keys[0], b = keys[1];
  for (let i = 0; i < keys.length - 1; i++) if (minute >= keys[i].minute && minute < keys[i + 1].minute) { a = keys[i]; b = keys[i + 1]; break; }
  const t = smooth((minute - a.minute) / (b.minute - a.minute));
  return {
    sunDirection: { x: mix(a.day.sunDirection.x, b.day.sunDirection.x, t), y: mix(a.day.sunDirection.y, b.day.sunDirection.y, t), z: mix(a.day.sunDirection.z, b.day.sunDirection.z, t) },
    sunColor: mixRGB(a.day.sunColor, b.day.sunColor, t),
    sunIntensity: mix(a.day.sunIntensity, b.day.sunIntensity, t),
    ambientSky: mixRGB(a.day.ambientSky, b.day.ambientSky, t),
    ambientGround: mixRGB(a.day.ambientGround, b.day.ambientGround, t),
    ambientIntensity: mix(a.day.ambientIntensity, b.day.ambientIntensity, t),
    fog: mixRGB(a.day.fog, b.day.fog, t),
    sky: mixRGB(a.day.sky, b.day.sky, t),
  };
}
