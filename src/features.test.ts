import { describe, expect, it } from 'vitest';
import { DateTime } from 'luxon';
import type { Participant, SelectedSlot, Theme } from './state';
import { decodePlan, encodePlan, planFromHash, shareUrl } from './share';
import { recordSacrifice, sacrificeCounts } from './sacrifices';
import { parsePlayerList } from './importList';
import { buildChatText, buildShortText, googleCalendarUrl } from './invite';
import { NO_LOCKS, applyLocks } from './themeGenerator';
import { rankSlots, scoreSlot } from './bestTime';
import { countdownText } from './components/Countdown';

const team: Participant[] = [
  { id: 'a', name: 'Belén 🎉', city: 'Buenos Aires', timeZone: 'America/Argentina/Buenos_Aires' },
  { id: 'b', name: 'Kai', timeZone: 'Pacific/Auckland' },
  { id: 'c', name: 'Marta', city: 'Madrid', timeZone: 'Europe/Madrid' },
];
const theme: Theme = {
  name: 'Retro Arcade',
  hype: 'High scores, low stakes.',
  icebreaker: { title: 'Two Truths', description: 'Guess the fib.', minutes: 10 },
  mainActivity: { title: 'Pixel Pictionary', description: 'Draw in 8-bit.', minutes: 30 },
  dressCode: 'Loud hoodie',
  source: 'ai',
};
const slot: SelectedSlot = { startUtc: '2026-03-10T16:30:00.000Z', durationMinutes: 60 };

describe('share links', () => {
  it('round-trips team, slot and theme, including non-ASCII names', () => {
    const plan = decodePlan(encodePlan({ team, slot, theme }));
    expect(plan).toEqual({ team, slot, theme });
  });

  it('keeps the encoded plan URL-safe', () => {
    expect(encodePlan({ team, slot, theme })).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('builds a hash link and reads it back', () => {
    const url = shareUrl({ team, slot, theme }, 'https://example.com/AfterOfficeGenerator/#old');
    expect(url.startsWith('https://example.com/AfterOfficeGenerator/#plan=')).toBe(true);
    expect(planFromHash(new URL(url).hash)?.team).toEqual(team);
  });

  it.each(['', 'not-base64!', 'e30', encodePlan({ team: [], slot: null, theme: null })])('rejects a bad plan: %j', (s) => {
    expect(decodePlan(s)).toBeNull();
  });

  it('drops an invalid time zone link instead of loading it', () => {
    const bad = btoa(JSON.stringify({ v: 1, t: [['X', '', 'Mars/Olympus', 'x']], s: null, th: null }));
    expect(decodePlan(bad)).toBeNull();
  });
});

describe('sacrifice tracker', () => {
  it('counts per player and never double-counts the same event', () => {
    let log = recordSacrifice({}, 's1', ['a', 'b']);
    log = recordSacrifice(log, 's1', ['a', 'b']);
    log = recordSacrifice(log, 's2', ['a']);
    expect(sacrificeCounts(log, team)).toEqual({ a: 2, b: 1, c: 0 });
  });

  it('ranks slots that spare past sacrificers first when everything else ties', () => {
    const now = DateTime.fromISO('2026-03-09T00:00:00Z');
    const [best] = rankSlots(team, now, 1);
    const kaiSacrificed = best.fits.find((f) => f.participant.id === 'b')!.status === 'sacrificing';
    const fair = rankSlots(team, now, 1, { b: 5 })[0];
    expect(fair.perfect).toBe(best.perfect);
    if (kaiSacrificed) expect(fair.debt).toBeLessThanOrEqual(scoreSlot(team, best.startUtc, { b: 5 }).debt);
  });
});

describe('list import', () => {
  it('reads common separators', () => {
    const { players, problems } = parsePlayerList('Ana, Madrid\nTom - Tokyo\nKai: Pacific/Auckland; Lee\tSeoul, South Korea');
    expect(problems).toEqual([]);
    expect(players).toEqual([
      { name: 'Ana', city: 'Madrid', timeZone: 'Europe/Madrid' },
      { name: 'Tom', city: 'Tokyo', timeZone: 'Asia/Tokyo' },
      { name: 'Kai', timeZone: 'Pacific/Auckland' },
      { name: 'Lee', city: 'Seoul', timeZone: 'Asia/Seoul' },
    ]);
  });

  it('keeps hyphenated names and reports lines it cannot read', () => {
    const { players, problems } = parsePlayerList('Mario-ish Marta, Madrid\nJust A Name\nZed, Atlantis\n\n');
    expect(players).toEqual([{ name: 'Mario-ish Marta', city: 'Madrid', timeZone: 'Europe/Madrid' }]);
    expect(problems).toHaveLength(2);
  });
});

describe('invite formats', () => {
  it('uses single-star bold for Slack and double-star for Teams', () => {
    expect(buildChatText(team, slot, theme, 'Hi', 'slack')).toContain('*After Hours: Retro Arcade*');
    expect(buildChatText(team, slot, theme, 'Hi', 'slack')).not.toContain('**');
    expect(buildChatText(team, slot, theme, 'Hi', 'teams')).toContain('**After Hours: Retro Arcade**');
  });

  it('writes a one-line short version in UTC', () => {
    const s = buildShortText(slot, theme);
    expect(s).toContain('Tue 10 Mar, 16:30 UTC');
    expect(s).not.toContain('\n');
  });

  it('fills Google Calendar dates in UTC', () => {
    const url = new URL(googleCalendarUrl(slot, theme, 'details'));
    expect(url.searchParams.get('dates')).toBe('20260310T163000Z/20260310T173000Z');
    expect(url.searchParams.get('text')).toBe('After Hours: Retro Arcade');
  });
});

describe('theme locks', () => {
  const next: Theme = { ...theme, name: 'New', icebreaker: { ...theme.icebreaker, title: 'New IB' }, dressCode: 'Hat' };
  it('keeps only the locked parts', () => {
    const t = applyLocks(next, theme, { ...NO_LOCKS, dressCode: true });
    expect(t.name).toBe('New');
    expect(t.icebreaker.title).toBe('New IB');
    expect(t.dressCode).toBe('Loud hoodie');
  });
  it('passes through without a previous theme', () => {
    expect(applyLocks(next, null, { icebreaker: true, mainActivity: true, dressCode: true })).toBe(next);
  });
});

describe('countdown', () => {
  const start = DateTime.fromISO(slot.startUtc, { zone: 'utc' });
  it.each([
    [start.minus({ days: 2, hours: 4, minutes: 13, seconds: 9 }), 'in 2d 04:13:09', 'soon'],
    [start.minus({ minutes: 5 }), 'in 00:05:00', 'soon'],
    [start.plus({ minutes: 10 }), '● LIVE NOW', 'live'],
    [start.plus({ minutes: 60 }), 'Party over. GG!', 'over'],
  ])('%s', (now, text, state) => {
    expect(countdownText(slot, now)).toEqual({ text, state });
  });
});
