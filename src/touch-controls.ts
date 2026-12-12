// Pure decisions behind the phone build: which controls to show, how the HUD
// is laid out, how far a thumb drag turns the camera, and how many device
// pixels the renderer is allowed to spend. No DOM and no Babylon, so the
// numbers are unit-tested instead of eyeballed on a device.

export type TouchSetting = 'auto' | 'on' | 'off';
export type Layout = 'desktop' | 'portrait' | 'landscape';

/** Touch controls follow a coarse pointer unless the player forces them on or off. */
export function touchEnabled(setting: TouchSetting, coarsePointer: boolean) {
  return setting === 'on' || (setting === 'auto' && coarsePointer);
}

/**
 * Body layout class. A wide window keeps the desktop HUD; anything narrower
 * picks a side for the thumbs, which is what decides where the pads sit.
 * A coarse pointer is a thumb-driven device whatever the window reports: an
 * Android browser can hand us a 1600x719 viewport at dpr 1, and the desktop
 * rules then put the pads on top of the pause chip.
 */
export function layoutFor(width: number, height: number, coarsePointer = false): Layout {
  if (!coarsePointer && width > 900 && height > 560) return 'desktop';
  return height >= width ? 'portrait' : 'landscape';
}

/**
 * Babylon hardware scaling level (1 = full native resolution). A phone with a
 * 3x screen would otherwise render nine times the pixels of a 1x screen, which
 * is what makes a 3D game crawl on a handset. Touch devices render below native
 * pixels; a mouse-driven desktop keeps the existing resolution rules.
 */
export function renderScale(dpr: number, coarsePointer: boolean, quality: string) {
  const ratio = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  if (!coarsePointer) return quality === 'low' ? 1.5 : quality === 'high' ? Math.max(0.65, 1 / ratio) : 1;
  const cap = quality === 'high' ? 2 : quality === 'low' ? 1.15 : 1.5;
  const target = Math.min(ratio, cap);
  return Math.max(1, Math.round((ratio / target) * 100) / 100);
}

/**
 * A thumb drag across half a phone is far shorter than a mouse drag across a
 * desk, so touch look needs more turn per pixel or the camera feels stuck.
 */
export const TOUCH_LOOK_GAIN = 1.85;

export function lookGain(pointerType: string, base: number) {
  return pointerType === 'touch' ? base * TOUCH_LOOK_GAIN : base;
}

/** A shift summary can be long: on a phone the sheet scrolls, never clips. */
export function sheetScrolls(height: number) {
  return height < 620;
}
