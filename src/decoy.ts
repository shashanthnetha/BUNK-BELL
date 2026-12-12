// Throwable paper-ball decoy: pure targeting and flight math, unit-tested under plain node.
import type { Point } from './site.ts';
export const decoyTuning = { range: 8.5, cooldown: 24, flightSeconds: .55, arcHeight: 1.7 } as const;
export function decoyCooldownLeft(lastToss: number, elapsed: number) {
  return Math.max(0, decoyTuning.cooldown - (elapsed - lastToss));
}
// hitFraction is how far along the aim ray a wall sits (1 = clear). Keep a short minimum toss
// so the ball still leaves your hands when a wall is point-blank.
export function decoyTarget(from: Point, heading: number, hitFraction = 1): Point {
  const clamped = Math.min(1, Math.max(.15, hitFraction));
  const reach = decoyTuning.range * clamped;
  return { x: from.x + Math.sin(heading) * reach, z: from.z + Math.cos(heading) * reach };
}
export type Point3 = { x: number; y: number; z: number };
export function decoyArc(from: Point3, to: Point3, t: number): Point3 {
  const clamped = Math.min(1, Math.max(0, t));
  const mix = (a: number, b: number) => a + (b - a) * clamped;
  return { x: mix(from.x, to.x), y: mix(from.y, to.y) + Math.sin(Math.PI * clamped) * decoyTuning.arcHeight, z: mix(from.z, to.z) };
}
