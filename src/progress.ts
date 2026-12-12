import type { Run } from './rules.ts';
import type { EventDay } from './event-day.ts';

// Between-shift progression: what a finished shift is worth, what it unlocks,
// and what a later shift starts with. Pure functions over plain data so the
// unlock rules are unit-tested rather than trusted.

export type UnlockId = 'warm_start' | 'extra_pocket' | 'quiet_soles' | 'chai_credit' | 'shift_veteran';

export interface ShiftResult {
  pace: 'standard' | 'express';
  day: EventDay;
  score: number; coins: number; cred: number; windows: number; catches: number;
  bestHeat: number; jobs: number; pages: number; places: number; contacts: number;
}

export interface Progress {
  version: 1; shifts: number; best: number; totalScore: number; unlocks: UnlockId[];
}

export const progressKey = 'bunk-bell.progress.v1';
export const emptyProgress = (): Progress => ({ version: 1, shifts: 0, best: 0, totalScore: 0, unlocks: [] });

export const unlockOrder: UnlockId[] = ['warm_start', 'extra_pocket', 'quiet_soles', 'chai_credit', 'shift_veteran'];

export const unlocks: {
  id: UnlockId; name: string; detail: string;
  earned: (result: ShiftResult, progress: Progress) => boolean;
}[] = [
  { id: 'warm_start', name: 'Canteen tab', detail: 'Every shift starts with 30 coins instead of 20.', earned: () => true },
  { id: 'extra_pocket', name: 'Extra pocket', detail: 'The bag holds five boosts instead of four.', earned: result => result.jobs >= 3 },
  { id: 'quiet_soles', name: 'Quiet soles', detail: 'Footsteps carry 12% less, all shift.', earned: result => result.catches === 0 && result.windows >= 2 },
  { id: 'chai_credit', name: 'Chai credit', detail: 'Every shift starts with a Chai Rush in the bag.', earned: result => result.pages >= 5 },
  { id: 'shift_veteran', name: 'Shift veteran', detail: 'Every shift starts with 10 Campus Cred, so the Commons is open from the first bell.', earned: (_, progress) => progress.shifts >= 3 },
];

/** Snapshot of a finished shift, taken before the day summary is drawn. */
export function shiftResult(run: Run, pages: number): ShiftResult {
  const jobs = run.quest.filter(step => step === 3).length +
    Object.values(run.campusJobs ?? {}).filter(job => job?.outcome === 'complete').length;
  return {
    pace: run.pace, day: run.eventDay ?? 'ordinary', score: Math.floor(run.score), coins: run.coins, cred: run.cred,
    windows: run.windows, catches: run.catches, bestHeat: Math.floor(run.bestHeat),
    jobs, pages, places: run.discovered?.length ?? 0, contacts: Object.keys(run.contacts ?? {}).length,
  };
}

/** Fold a finished shift into the saved profile and report what it unlocked. */
export function recordShift(progress: Progress, result: ShiftResult) {
  const next: Progress = {
    version: 1,
    shifts: progress.shifts + 1,
    best: Math.max(progress.best, result.score),
    totalScore: progress.totalScore + result.score,
    unlocks: [...progress.unlocks],
  };
  const earned = unlocks
    .filter(unlock => !next.unlocks.includes(unlock.id) && unlock.earned(result, next))
    .map(unlock => unlock.id);
  next.unlocks.push(...earned);
  return { progress: next, earned };
}

/** The next unlock a second run is playing toward, or null when all are in. */
export function nextUnlock(progress: Progress) {
  return unlocks.find(unlock => !progress.unlocks.includes(unlock.id)) ?? null;
}

/** Starting state for a shift, from what earlier shifts unlocked. */
export function applyProgress(run: Run, progress: Progress) {
  const has = (id: UnlockId) => progress.unlocks.includes(id);
  run.unlocks = [...progress.unlocks];
  run.bag = has('extra_pocket') ? 5 : 4;
  if (has('warm_start')) run.coins = Math.max(run.coins, 30);
  if (has('shift_veteran')) run.cred = Math.max(run.cred, 10);
  if (has('chai_credit') && run.inventory.length === 0) run.inventory = ['chai'];
  return run;
}

export function readProgress(raw: string | null): Progress {
  try {
    const saved = JSON.parse(raw ?? '{}') as Partial<Progress>;
    if (!saved || saved.version !== 1) return emptyProgress();
    const shifts = Number.isInteger(saved.shifts) && (saved.shifts as number) >= 0 ? (saved.shifts as number) : 0;
    const best = Number.isFinite(saved.best) && (saved.best as number) >= 0 ? Math.floor(saved.best as number) : 0;
    const totalScore = Number.isFinite(saved.totalScore) && (saved.totalScore as number) >= 0 ? Math.floor(saved.totalScore as number) : 0;
    const unlocks = Array.isArray(saved.unlocks)
      ? unlockOrder.filter(id => (saved.unlocks as string[]).includes(id))
      : [];
    return { version: 1, shifts, best, totalScore, unlocks };
  } catch { return emptyProgress(); }
}
