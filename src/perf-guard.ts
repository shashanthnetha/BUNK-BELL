// Adaptive quality. Pure decision logic so it can be unit tested: the render
// loop feeds it a measured frame rate and the current preset, and it says
// whether to step down or back up. Downgrades need a sustained low frame rate;
// upgrades need sustained headroom and never pass the preset the player picked.
export type Quality = 'low' | 'medium' | 'high';
export const qualityOrder: Quality[] = ['low', 'medium', 'high'];
export const downFps = 42;
export const upFps = 58;
export const minSampleSeconds = 2.5;

export function stepQuality(current: Quality, ceiling: Quality, fps: number, seconds: number): Quality | null {
  if (!(seconds >= minSampleSeconds) || !Number.isFinite(fps) || fps <= 0) return null;
  const index = qualityOrder.indexOf(current);
  const top = qualityOrder.indexOf(ceiling);
  if (fps < downFps && index > 0) return qualityOrder[index - 1];
  if (fps > upFps && index < top) return qualityOrder[index + 1];
  return null;
}

// Auto adjustment is only useful while the game is actually on screen.
export function canAutoAdjust(hidden: boolean, artView: boolean, userTouched: boolean) {
  return !hidden && !artView && !userTouched;
}
