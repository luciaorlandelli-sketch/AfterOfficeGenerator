import type { Participant } from './state';

/** Which players took a bad slot, per locked-in event: { [startUtc]: participantIds }. */
export type SacrificeLog = Record<string, string[]>;

export const SACRIFICE_STORAGE_KEY = 'afterhours.sacrifices.v1';

export function loadSacrifices(): SacrificeLog {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(SACRIFICE_STORAGE_KEY) ?? '{}');
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return {};
    const log: SacrificeLog = {};
    for (const [k, v] of Object.entries(data)) if (Array.isArray(v)) log[k] = v.filter((x) => typeof x === 'string');
    return log;
  } catch {
    return {};
  }
}

export function saveSacrifices(log: SacrificeLog): void {
  try {
    localStorage.setItem(SACRIFICE_STORAGE_KEY, JSON.stringify(log));
  } catch {
    // storage unavailable: the tracker just won't remember
  }
}

/** Records one event; logging the same slot again replaces it, so re-copying never double-counts. */
export function recordSacrifice(log: SacrificeLog, startUtc: string, ids: string[]): SacrificeLog {
  return { ...log, [startUtc]: [...ids] };
}

/** How many times each player has taken one for the team. */
export function sacrificeCounts(log: SacrificeLog, team: Participant[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const p of team) counts[p.id] = 0;
  for (const ids of Object.values(log)) for (const id of ids) if (id in counts) counts[id] += 1;
  return counts;
}
