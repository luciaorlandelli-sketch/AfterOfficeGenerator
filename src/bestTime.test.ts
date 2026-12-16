import { describe, expect, it } from 'vitest';
import { DateTime } from 'luxon';
import { evaluateParticipant, rankSlots, scoreSlot, summarize, toSelectedSlot } from './bestTime';
import { DEMO_TEAM, type Participant } from './state';

const utc = (iso: string) => DateTime.fromISO(iso, { zone: 'utc' });
const localTimes = (startUtc: string) =>
  scoreSlot(DEMO_TEAM, startUtc).fits.map((f) => [f.participant.city, f.local.toFormat('ccc HH:mm'), f.status, f.reason]);

describe('rankSlots on the demo team (no DST change that week)', () => {
  const now = utc('2026-12-14T00:00:00Z'); // Monday
  const [best, ...alternatives] = rankSlots(DEMO_TEAM, now, 4);

  it('picks the earliest slot with the most perfect participants', () => {
    // NY 17:00 and Buenos Aires 19:00 is the only overlap of two windows.
    expect(best.startUtc).toBe('2026-12-14T22:00:00.000Z');
    const all = rankSlots(DEMO_TEAM, now, Infinity);
    expect(all).toHaveLength(7 * 48);
    expect(Math.max(...all.map((s) => s.perfect))).toBe(best.perfect);
    expect(alternatives).toHaveLength(3);
  });

  it('gives each participant the correct local time and status', () => {
    expect(localTimes(best.startUtc)).toEqual([
      ['Portland', 'Mon 14:00', 'sacrificing', 'too early'],
      ['New York', 'Mon 17:00', 'perfect', undefined],
      ['Buenos Aires', 'Mon 19:00', 'perfect', undefined],
      ['Madrid', 'Mon 23:00', 'sacrificing', 'too late'],
      ['Bangalore', 'Tue 03:30', 'sacrificing', 'too late'],
    ]);
    expect(summarize(best)).toBe('Mon 14 Dec, 22:00 UTC: 2 perfect, 0 ok, 3 heroes sacrificing');
  });

  it('ranks by perfect, then ok, then distance, then earliest start', () => {
    const all = rankSlots(DEMO_TEAM, now, Infinity);
    for (let i = 1; i < all.length; i++) {
      const [a, b] = [all[i - 1], all[i]];
      const key = (s: typeof a) => [-s.perfect, -s.ok, s.distance, Date.parse(s.startUtc)];
      const [ka, kb] = [key(a), key(b)];
      const cmp = ka.map((v, j) => v - kb[j]).find((d) => d !== 0) ?? 0;
      expect(cmp).toBeLessThan(0);
    }
  });

  it('starts at the next half hour from now', () => {
    expect(rankSlots(DEMO_TEAM, utc('2026-12-14T10:10:00Z'), Infinity).map((s) => s.startUtc).sort()[0]).toBe(
      '2026-12-14T10:30:00.000Z',
    );
  });
});

describe('daylight saving time', () => {
  // US moves clocks on Sun 14 Mar 2027, Europe only on Sun 28 Mar 2027.
  it('uses the real offsets of each date, not a fixed one', () => {
    const before = '2027-03-12T22:00:00.000Z'; // Friday, NY still UTC-5
    const after = '2027-03-15T22:00:00.000Z'; // Monday, NY now UTC-4, Madrid still UTC+1
    expect(localTimes(before)).toEqual([
      ['Portland', 'Fri 14:00', 'sacrificing', 'too early'],
      ['New York', 'Fri 17:00', 'perfect', undefined],
      ['Buenos Aires', 'Fri 19:00', 'perfect', undefined],
      ['Madrid', 'Fri 23:00', 'sacrificing', 'too late'],
      ['Bangalore', 'Sat 03:30', 'sacrificing', 'weekend'],
    ]);
    expect(localTimes(after)).toEqual([
      ['Portland', 'Mon 15:00', 'sacrificing', 'too early'],
      ['New York', 'Mon 18:00', 'perfect', undefined],
      ['Buenos Aires', 'Mon 19:00', 'perfect', undefined],
      ['Madrid', 'Mon 23:00', 'sacrificing', 'too late'],
      ['Bangalore', 'Tue 03:30', 'sacrificing', 'too late'],
    ]);
    for (const iso of [before, after]) {
      for (const f of scoreSlot(DEMO_TEAM, iso).fits) {
        expect(f.local.toISO()).toBe(utc(iso).setZone(f.participant.timeZone).toISO());
      }
    }
  });

  it('picks the best slot with the shifted US offset', () => {
    const [best] = rankSlots(DEMO_TEAM, utc('2027-03-15T00:00:00Z'), 1);
    // NY window is now 21:00–00:00 UTC; 21:00 also keeps Portland and Madrid closest.
    expect(best.startUtc).toBe('2027-03-15T21:00:00.000Z');
    expect(localTimes(best.startUtc)[1]).toEqual(['New York', 'Mon 17:00', 'perfect', undefined]);
  });
});

describe('evaluateParticipant', () => {
  const kai: Participant = { id: 'k', name: 'Kai', city: 'Tokyo', timeZone: 'Asia/Tokyo' };

  it('marks a weekend slot as sacrificing even inside 17:00–20:00', () => {
    const sat = evaluateParticipant(kai, '2026-12-19T09:00:00.000Z'); // Sat 18:00 Tokyo
    expect(sat.local.toFormat('ccc HH:mm')).toBe('Sat 18:00');
    expect([sat.status, sat.reason]).toEqual(['sacrificing', 'weekend']);
    const sun = evaluateParticipant(kai, '2026-12-20T08:00:00.000Z'); // Sun 17:00 Tokyo
    expect([sun.status, sun.reason]).toEqual(['sacrificing', 'weekend']);
  });

  it.each([
    ['16:00', 'ok', undefined],
    ['16:30', 'ok', undefined],
    ['17:00', 'perfect', undefined],
    ['19:00', 'perfect', undefined],
    ['19:30', 'ok', undefined],
    ['20:00', 'ok', undefined],
    ['15:30', 'sacrificing', 'too early'],
    ['20:30', 'sacrificing', 'too late'],
    ['08:00', 'sacrificing', 'too early'],
    ['02:00', 'sacrificing', 'too late'],
  ])('Wednesday %s local is %s', (time, status, reason) => {
    const startUtc = DateTime.fromISO(`2026-12-16T${time}`, { zone: kai.timeZone }).toUTC().toISO()!;
    const fit = evaluateParticipant(kai, startUtc);
    expect([fit.status, fit.reason]).toEqual([status, reason]);
  });

  it('gives a stable label for the same person and slot', () => {
    const iso = '2026-12-16T09:00:00.000Z';
    expect(evaluateParticipant(kai, iso).label).toBe(evaluateParticipant(kai, iso).label);
    expect(evaluateParticipant(kai, iso).label).toBeTruthy();
  });
});

describe('team edge cases', () => {
  it('a team of one gets a perfect slot', () => {
    const [best] = rankSlots([{ id: 'x', name: 'Solo', timeZone: 'Asia/Tokyo' }], utc('2026-12-14T00:00:00Z'), 1);
    expect(best.fits[0].status).toBe('perfect');
  });

  it('writes the slot in the shared SelectedSlot shape', () => {
    const [best] = rankSlots(DEMO_TEAM, utc('2026-12-14T00:00:00Z'), 1);
    expect(toSelectedSlot(best)).toEqual({ startUtc: '2026-12-14T22:00:00.000Z', durationMinutes: 60 });
  });
});
