import type { Point } from './site.ts';

// Stereo placement for sounds that come from somewhere in the world. The mix
// used to be mono, so a guard behind the player sounded exactly like a guard in
// front. Panning plus distance gain is what lets you hear someone coming.
export interface Listener { p: Point; yaw: number }
export interface SpatialSound { pan: number; gain: number; distance: number }

export const spatialTuning = { reach: 26, near: 2.2, curve: 1.55, width: .82 } as const;

export function spatialize(listener: Listener, source: Point, reach = spatialTuning.reach): SpatialSound {
  const dx = source.x - listener.p.x;
  const dz = source.z - listener.p.z;
  const distance = Math.hypot(dx, dz);
  if (distance > reach) return { pan: 0, gain: 0, distance };
  // Forward is (sin yaw, cos yaw); right is (cos yaw, -sin yaw).
  const right = (dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw)) / Math.max(distance, .001);
  const pan = Math.sign(right) * Math.pow(Math.abs(right), .72) * spatialTuning.width;
  const fade = Math.max(0, 1 - (distance - spatialTuning.near) / Math.max(.001, reach - spatialTuning.near));
  const gain = distance <= spatialTuning.near ? 1 : Math.pow(fade, spatialTuning.curve);
  return { pan: Math.max(-1, Math.min(1, pan)), gain, distance };
}
