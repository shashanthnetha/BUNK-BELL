import type { Point } from './site.ts';

// Footstep cadence for patrolling guards. Their walk cycle already drives the
// rig; this converts distance travelled into audible boot steps so the player
// can hear a patrol approaching from behind.
export interface Walker { id: string; p: Point; speed: number }
export interface StepEvent { id: string; p: Point; level: number }

export const strideTuning = { stride: .92, maxPerTick: 2, loudest: 3.4 } as const;

export function strideSteps(
  progress: Map<string, number>,
  walkers: readonly Walker[],
  dt: number,
  stride = strideTuning.stride
): StepEvent[] {
  const events: StepEvent[] = [];
  for (const walker of walkers) {
    if (walker.speed < .25 || dt <= 0) {
      progress.set(walker.id, 0);
      continue;
    }
    const walked = (progress.get(walker.id) ?? 0) + walker.speed * dt;
    let count = Math.floor(walked / stride);
    progress.set(walker.id, walked - count * stride);
    if (count <= 0) continue;
    count = Math.min(count, strideTuning.maxPerTick);
    const level = Math.max(0, Math.min(1, walker.speed / strideTuning.loudest));
    for (let i = 0; i < count; i++) events.push({ id: walker.id, p: walker.p, level });
  }
  return events;
}
