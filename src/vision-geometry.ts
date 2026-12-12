import { tuning } from './data/tuning.ts';

// Pure helpers behind the guard sight cones. Kept free of Babylon imports so the
// simulation tests can check the shape, the range and the colour ramp without a
// renderer.
export type ConeState = 'ROUTINE' | 'NOTICE' | 'VERIFY' | 'APPROACH' | 'SEARCH' | 'CONFRONT' | 'COOLDOWN' | 'RETURN_ROUTE';
export interface ConeStyle { color: [number, number, number]; alpha: number; pulse: number }

export const coneSegments = 18;
// Radial brightness profile from the guard's feet to the tip of the cone. The
// fill is faint right at the apex, peaks around a third of the way out and dies
// at the tip, so the shape reads as a beam instead of a flat wash of colour.
export const coneProfile = { rings: [0, .3, .6, .85, 1], alpha: [.1, .5, 1, .48, 0] } as const;
export const coneTuning = { fadeNear: 3, fadeFar: 34, lift: 0.035, minRadius: 0.7 } as const;

export function coneRange(indoor: boolean, bonus = 0) {
  return (indoor ? tuning.vision.indoor : tuning.vision.outdoor) + bonus;
}

// Rim angles relative to the guard's heading, apex-forward. The whole fan spans
// the peripheral field of view, which is the widest angle a guard can register.
export function coneAngles(segments = coneSegments, degrees = tuning.vision.peripheral) {
  const half = degrees * Math.PI / 360;
  return Array.from({ length: segments + 1 }, (_, i) => -half + (i / segments) * 2 * half);
}

// Brightness and hue by awareness state. Red means "caught you", amber means
// "looking", steel blue means "on patrol".
export function coneStyle(state: ConeState, suspicion: number, liveSight: boolean): ConeStyle {
  const heat = Math.max(0, Math.min(1, suspicion / 100));
  const base: Record<ConeState, ConeStyle> = {
    ROUTINE: { color: [.40, .74, .95], alpha: .30, pulse: 0 },
    RETURN_ROUTE: { color: [.40, .74, .95], alpha: .24, pulse: 0 },
    COOLDOWN: { color: [.52, .64, .74], alpha: .22, pulse: 0 },
    NOTICE: { color: [1.00, .78, .26], alpha: .44, pulse: .35 },
    VERIFY: { color: [1.10, .58, .18], alpha: .56, pulse: .6 },
    SEARCH: { color: [1.00, .48, .20], alpha: .50, pulse: .8 },
    APPROACH: { color: [1.15, .32, .18], alpha: .66, pulse: 1 },
    CONFRONT: { color: [1.25, .18, .16], alpha: .78, pulse: 1 }
  };
  const style = base[state];
  const alert = state !== 'ROUTINE' && state !== 'RETURN_ROUTE' && state !== 'COOLDOWN';
  const alpha = alert ? Math.min(.9, style.alpha + heat * .18) : style.alpha;
  return { color: style.color, alpha: liveSight ? alpha : alpha * .82, pulse: style.pulse };
}

// Cones fade out with distance so a far patrol never becomes visual noise.
export function coneVisibility(distance: number) {
  if (distance >= coneTuning.fadeFar) return 0;
  if (distance <= coneTuning.fadeNear) return 1;
  return 1 - (distance - coneTuning.fadeNear) / (coneTuning.fadeFar - coneTuning.fadeNear);
}

// A sight ray that hits a wall shortens that slice of the fan, so the cone
// bends around cover instead of shining through it.
export function clippedRadius(range: number, fraction: number) {
  const reach = Math.max(0, Math.min(1, fraction)) * range;
  return Math.max(Math.min(coneTuning.minRadius, range), reach - .28);
}
