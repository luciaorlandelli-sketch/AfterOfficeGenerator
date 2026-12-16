import { describe, expect, it } from 'vitest';
import { DateTime } from 'luxon';
import type { Participant, SelectedSlot, Theme } from './state';
import { buildIcs, buildInviteText, participantLine } from './invite';

const team: Participant[] = [
  { id: '1', name: 'Maya', city: 'Portland', timeZone: 'America/Los_Angeles' },
  { id: '2', name: 'Belén', city: 'Buenos Aires', timeZone: 'America/Argentina/Buenos_Aires' },
  { id: '3', name: 'Marta', city: 'Madrid', timeZone: 'Europe/Madrid' },
  { id: '4', name: 'Kai', timeZone: 'Pacific/Auckland' },
];

const theme: Theme = {
  name: 'Retro Arcade, Night; Edition',
  hype: 'High scores, low stakes.',
  icebreaker: { title: 'Two Truths, One Lie', description: 'Guess the fib; fastest wins.', minutes: 10 },
  mainActivity: { title: 'Pixel Pictionary', description: 'Draw in 8-bit, guess in real time, laugh a lot.', minutes: 30 },
  dressCode: 'Your loudest hoodie',
  source: 'built-in',
};

// 2026-03-10: the US has switched to daylight time (8 Mar), Europe has not (29 Mar),
// New Zealand is still on daylight time and Argentina has none.
const dstSlot: SelectedSlot = { startUtc: '2026-03-10T16:30:00.000Z', durationMinutes: 60 };

describe('participant lines', () => {
  it.each([
    [team[0], 'Maya, Portland: Tue 10 Mar, 9:30 AM'], // PDT, UTC-7
    [team[1], 'Belén, Buenos Aires: Tue 10 Mar, 1:30 PM'], // UTC-3
    [team[2], 'Marta, Madrid: Tue 10 Mar, 5:30 PM'], // still CET, UTC+1
    [team[3], 'Kai, Pacific/Auckland: Wed 11 Mar, 5:30 AM'], // NZDT, UTC+13
  ])('shows %s.name in their own local time in a mixed-DST week', (p, expected) => {
    expect(participantLine(p, dstSlot.startUtc)).toBe(expected);
  });

  it('matches what Luxon gives for each time zone, on both sides of the DST switches', () => {
    for (const startUtc of ['2026-01-15T17:00:00Z', dstSlot.startUtc, '2026-04-02T16:00:00Z', '2026-10-30T15:00:00Z']) {
      for (const p of team) {
        const local = DateTime.fromISO(startUtc).setZone(p.timeZone).setLocale('en-US');
        expect(participantLine(p, startUtc)).toBe(
          `${p.name}, ${p.city ?? p.timeZone}: ${local.toFormat('ccc')} ${local.day} ${local.toFormat('LLL')}, ${local.toFormat('h:mm a')}`,
        );
      }
    }
  });

  it('builds the invite with title, hype, message, one line per participant, agenda and dress code', () => {
    const text = buildInviteText(team, dstSlot, theme, 'Press start.');
    expect(text.split('\n')[0]).toBe('After Hours: Retro Arcade, Night; Edition');
    expect(text).toContain('High scores, low stakes.');
    expect(text).toContain('Press start.');
    for (const p of team) expect(text).toContain(participantLine(p, dstSlot.startUtc));
    expect(text).toContain('Icebreaker (10 min): Two Truths, One Lie');
    expect(text).toContain('Main activity (30 min): Pixel Pictionary');
    expect(text).toContain('Dress code / prop: Your loudest hoodie');
  });
});

describe('.ics file', () => {
  const invite = buildInviteText(team, dstSlot, theme, 'Press start.');
  const ics = buildIcs(dstSlot, theme, invite, DateTime.fromISO('2026-03-01T08:00:00Z'));
  const unfolded = ics.replace(/\r\n /g, '').split('\r\n');
  const prop = (name: string) => unfolded.find((l) => l.startsWith(`${name}:`))?.slice(name.length + 1);

  it('uses CRLF line endings only and no line longer than 75 octets', () => {
    expect(ics.endsWith('\r\n')).toBe(true);
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
    const lines = ics.split('\r\n');
    for (const line of lines) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(lines.some((l) => l.startsWith(' '))).toBe(true); // the long description really was folded
  });

  it('has a single VEVENT with UID, DTSTAMP and start/end in UTC', () => {
    expect(unfolded.filter((l) => l === 'BEGIN:VEVENT')).toHaveLength(1);
    expect(prop('UID')).toMatch(/.+@after-hours$/);
    expect(prop('DTSTAMP')).toBe('20260301T080000Z');
    expect(prop('DTSTART')).toBe('20260310T163000Z');
    expect(prop('DTEND')).toBe('20260310T173000Z');
  });

  it('escapes commas, semicolons and newlines in SUMMARY and DESCRIPTION', () => {
    expect(prop('SUMMARY')).toBe('After Hours: Retro Arcade\\, Night\\; Edition');
    const description = prop('DESCRIPTION')!;
    expect(description).toContain('Retro Arcade\\, Night\\; Edition');
    expect(description).toContain('\\n');
    expect(description).not.toMatch(/(^|[^\\])[,;]/);
    // Unescaping gives back exactly the invite text
    expect(description.replace(/\\(.)/g, (_, c) => (c === 'n' ? '\n' : c))).toBe(invite);
  });
});
