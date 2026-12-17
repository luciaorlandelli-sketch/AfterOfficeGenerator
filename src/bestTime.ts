import { DateTime } from 'luxon';
import type { Participant, SelectedSlot } from './state';

// Rules from the work order: 60-minute event, 30-minute steps over the next 7 days,
// after-office window 17:00–20:00 local on weekdays, "ok" within 16:00–21:00.
export const SLOT_MINUTES = 60;
const STEP_MINUTES = 30;
const SEARCH_DAYS = 7;
const WINDOW_START = 17 * 60;
const WINDOW_END = 20 * 60;
const OK_START = 16 * 60;
const OK_END = 21 * 60;
const DAY = 24 * 60;

export type Status = 'perfect' | 'ok' | 'sacrificing';
export type Reason = 'too early' | 'too late' | 'weekend';

export interface ParticipantFit {
  participant: Participant;
  local: DateTime; // slot start in the participant's zone
  status: Status;
  reason?: Reason; // only when sacrificing
  distance: number; // minutes away from the 17:00–20:00 window
  label: string;
}

export interface SlotScore {
  startUtc: string;
  perfect: number;
  ok: number;
  sacrificing: number;
  /** Past sacrifices of the people sacrificing in this slot (0 without a tracker). */
  debt: number;
  distance: number;
  fits: ParticipantFit[];
}

const LABELS: Record<Exclude<Status, 'sacrificing'> | Reason, string[]> = {
  perfect: ['Happy-hour hero', 'Golden-hour legend', 'Right on cue'],
  ok: ['Still on coffee #3', 'Squeezing it in', 'Close enough!'],
  'too early': ['Breakfast cocktail?', 'Lunch-break raver', 'Pajama-party pioneer'],
  'too late': ['Night-owl mode', 'Past-bedtime boss', 'Midnight snacker'],
  weekend: ['Weekend warrior', 'Brunch bailout', 'Sofa sacrifice'],
};

/** Same person + same slot always gets the same label. */
function pickLabel(options: string[], key: string): string {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return options[h % options.length];
}

const mod = (n: number) => ((n % DAY) + DAY) % DAY;

export function evaluateParticipant(participant: Participant, startUtc: string): ParticipantFit {
  const local = DateTime.fromISO(startUtc, { zone: 'utc' }).setZone(participant.timeZone);
  const start = local.hour * 60 + local.minute;
  const end = start + SLOT_MINUTES;
  const weekday = local.weekday <= 5;

  // Minutes the slot must move later (early) or earlier (late) to fit the window; 0 when inside.
  const inside = start >= WINDOW_START && end <= WINDOW_END;
  const early = mod(WINDOW_START - start);
  const late = mod(end - WINDOW_END);
  const distance = inside ? 0 : Math.min(early, late);

  let status: Status;
  let reason: Reason | undefined;
  if (weekday && inside) status = 'perfect';
  else if (weekday && start >= OK_START && end <= OK_END) status = 'ok';
  else {
    status = 'sacrificing';
    reason = !weekday ? 'weekend' : early <= late ? 'too early' : 'too late';
  }

  const label = pickLabel(LABELS[status === 'sacrificing' ? reason! : status], `${participant.id}|${startUtc}`);
  return { participant, local, status, reason, distance, label };
}

export function scoreSlot(team: Participant[], startUtc: string, debts: Record<string, number> = {}): SlotScore {
  const fits = team.map((p) => evaluateParticipant(p, startUtc));
  const count = (s: Status) => fits.filter((f) => f.status === s).length;
  return {
    startUtc,
    perfect: count('perfect'),
    ok: count('ok'),
    sacrificing: count('sacrificing'),
    debt: fits.reduce((sum, f) => sum + (f.status === 'sacrificing' ? debts[f.participant.id] ?? 0 : 0), 0),
    distance: fits.reduce((sum, f) => sum + f.distance, 0),
    fits,
  };
}

/**
 * Every 30-minute start in the next 7 days, best first: most perfect, most ok, then (with a sacrifice
 * tracker) the slot that asks least of people who already sacrificed, least distance, earliest.
 */
export function rankSlots(team: Participant[], now: DateTime, count: number, debts: Record<string, number> = {}): SlotScore[] {
  const from = now.toUTC();
  const until = from.plus({ days: SEARCH_DAYS });
  let t = from.startOf('hour');
  while (t < from) t = t.plus({ minutes: STEP_MINUTES });

  const slots: SlotScore[] = [];
  for (; t < until; t = t.plus({ minutes: STEP_MINUTES })) slots.push(scoreSlot(team, t.toISO()!, debts));

  return slots
    .sort((a, b) => b.perfect - a.perfect || b.ok - a.ok || a.debt - b.debt || a.distance - b.distance || a.startUtc.localeCompare(b.startUtc))
    .slice(0, count);
}

export const toSelectedSlot = (score: SlotScore): SelectedSlot => ({
  startUtc: score.startUtc,
  durationMinutes: SLOT_MINUTES,
});

export const formatUtc = (startUtc: string) =>
  `${DateTime.fromISO(startUtc, { zone: 'utc' }).setLocale('en').toFormat('ccc d LLL, HH:mm')} UTC`;

/** e.g. "Thu 17 Dec, 17:30 UTC: 3 perfect, 1 ok, 1 hero sacrificing" */
export function summarize(score: SlotScore): string {
  const heroes = score.sacrificing === 1 ? 'hero' : 'heroes';
  return `${formatUtc(score.startUtc)}: ${score.perfect} perfect, ${score.ok} ok, ${score.sacrificing} ${heroes} sacrificing`;
}
