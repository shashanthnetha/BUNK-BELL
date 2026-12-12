import type { Awareness } from './stealth.ts';

// Turns guard awareness transitions into one-shot audio events. Without this the
// only audible alert is the final confrontation, so a guard locking on from
// across the plaza is silent.
export type AlertCue = 'suspicion' | 'spotted' | 'lost';
export interface GuardAlert { id: string; state: Awareness; suspicion: number }
export interface AlertEvent { id: string; cue: AlertCue }

export const alertTuning = { cooldown: 2.6 } as const;

const rank: Record<Awareness, number> = {
  ROUTINE: 0, COOLDOWN: 0, RETURN_ROUTE: 0,
  NOTICE: 1, VERIFY: 2, SEARCH: 2, APPROACH: 3, CONFRONT: 4
};

export function escalations(
  previous: Map<string, Awareness>,
  lastCue: Map<string, number>,
  guards: readonly GuardAlert[],
  time: number
): AlertEvent[] {
  const events: AlertEvent[] = [];
  const seen = new Set<string>();
  for (const guard of guards) {
    seen.add(guard.id);
    const was = previous.get(guard.id);
    previous.set(guard.id, guard.state);
    if (!was || was === guard.state) continue;
    const from = rank[was], to = rank[guard.state];
    if (to > from) {
      if (time - (lastCue.get(guard.id) ?? -1e6) < alertTuning.cooldown) continue;
      events.push({ id: guard.id, cue: to >= 2 ? 'spotted' : 'suspicion' });
      lastCue.set(guard.id, time);
    } else if (to === 0 && from >= 2) {
      events.push({ id: guard.id, cue: 'lost' });
      lastCue.set(guard.id, time);
    }
  }
  for (const id of [...previous.keys()]) {
    if (seen.has(id)) continue;
    previous.delete(id);
    lastCue.delete(id);
  }
  return events;
}
