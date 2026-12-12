// Crowd steering math. Kept pure (no Babylon, no scene) so the node tests can
// exercise the same numbers the actors use at runtime.
import { distance, type Point } from './site.ts';

export interface Mover { p: Point; heading: number; speed: number; activity?: string }

/** Speed that still lets a walker stop inside `gap`, so nobody snaps to a halt. */
export function approachSpeed(gap: number, max: number, ease = 5.5) {
  return Math.min(max, Math.sqrt(2 * ease * Math.max(0, gap - .12)));
}

/** Frame-rate independent turn with a real rate limit: people do not pivot. */
export function turnToward(heading: number, target: number, dt: number, rate = 2.9) {
  let delta = target - heading;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  const step = rate * dt;
  return heading + Math.max(-step, Math.min(step, delta));
}

/** Accelerate toward a target speed, braking harder than accelerating. */
export function rampSpeed(current: number, target: number, dt: number, accel = 6.5, brake = 12) {
  const rate = target > current ? accel : brake;
  return current + Math.max(-rate * dt, Math.min(rate * dt, target - current));
}

export interface Avoidance { bend: number; limit: number }

/**
 * How much to curve around the people ahead (bend) and how much to slow down
 * (limit, 1 = free). Only walkers in a narrow corridor ahead of us count, so a
 * crowd crossing behind never drags the whole line sideways.
 */
export function crowdAvoidance(
  self: Mover, dir: { x: number; z: number },
  neighbors: readonly Mover[], player: Point, remaining: number,
): Avoidance {
  let bend = 0, limit = 1;
  for (const other of neighbors) {
    if (other === self) continue;
    const ox = other.p.x - self.p.x, oz = other.p.z - self.p.z;
    const ahead = ox * dir.x + oz * dir.z, side = ox * dir.z - oz * dir.x;
    if (ahead < .03 || ahead > 1.45 || Math.abs(side) > .72) continue;
    const sameLane = self.activity === 'queue' && other.activity === 'queue';
    const toward = other.speed > .3 && Math.sin(other.heading) * dir.x + Math.cos(other.heading) * dir.z < -.35;
    if (!sameLane && (toward || (other.speed < .17 && remaining > 1.6))) {
      bend = Math.max(bend, Math.min(.6, (1.45 - ahead) * .78));
    }
    if (Math.abs(side) < .58) limit = Math.min(limit, Math.max(.24, (ahead - .26) * 1.08));
  }
  const gap = distance(self.p, player);
  const blocking = (player.x - self.p.x) * dir.x + (player.z - self.p.z) * dir.z > 0;
  // Give the player room earlier and more firmly than another student: they are
  // the one person in the scene who cannot be walked through.
  if (blocking && gap < 1.45) {
    bend = Math.max(bend, gap < .9 ? .62 : .45);
    limit = Math.min(limit, gap < .9 ? .42 : .68);
  }
  return { bend, limit };
}
