import { DateTime } from 'luxon';
import type { Participant, SelectedSlot, Theme } from './state';

export const FUN_MESSAGES = [
  'Insert coin, grab a drink, press start.',
  'No slides, no status updates, just vibes.',
  'Cameras optional, good mood mandatory.',
  'Player 2 has entered the chat. Bring snacks.',
  'Work is paused. Fun has respawned.',
];

/** 'Maya, Portland: Thu 12 Mar, 9:30 AM' in the participant's own time zone. */
export function participantLine(p: Participant, startUtc: string): string {
  const local = DateTime.fromISO(startUtc, { zone: 'utc' }).setZone(p.timeZone).setLocale('en-US');
  return `${p.name}, ${p.city ?? p.timeZone}: ${local.toFormat('ccc d LLL, h:mm a')}`;
}

export function buildInviteText(team: Participant[], slot: SelectedSlot, theme: Theme, funMessage: string): string {
  return [
    `After Hours: ${theme.name}`,
    theme.hype,
    '',
    funMessage,
    '',
    `When (${slot.durationMinutes} min, your local time):`,
    ...team.map((p) => participantLine(p, slot.startUtc)),
    '',
    'Agenda:',
    `- Icebreaker (${theme.icebreaker.minutes} min): ${theme.icebreaker.title}. ${theme.icebreaker.description}`,
    `- Main activity (${theme.mainActivity.minutes} min): ${theme.mainActivity.title}. ${theme.mainActivity.description}`,
    '',
    `Dress code / prop: ${theme.dressCode}`,
  ].join('\n');
}

// ---- iCalendar (RFC 5545) ----

function escapeText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Folds a content line so no physical line exceeds 75 octets, never splitting a UTF-8 character. */
function foldLine(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = '';
  let octets = 0;
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74; // continuation lines start with a space
    if (octets + size > limit) {
      parts.push(current);
      current = '';
      octets = 0;
    }
    current += ch;
    octets += size;
  }
  parts.push(current);
  return parts.join('\r\n ');
}

const icsDate = (dt: DateTime) => dt.toUTC().toFormat("yyyyMMdd'T'HHmmss'Z'");

export function buildIcs(slot: SelectedSlot, theme: Theme, inviteText: string, now: DateTime = DateTime.utc()): string {
  const start = DateTime.fromISO(slot.startUtc, { zone: 'utc' });
  const end = start.plus({ minutes: slot.durationMinutes });
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//After Hours//Invite Builder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${crypto.randomUUID()}@after-hours`,
    `DTSTAMP:${icsDate(now)}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${escapeText(`After Hours: ${theme.name}`)}`,
    `DESCRIPTION:${escapeText(inviteText)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

/** 'after-hours-2026-03-12.ics', dated in the downloader's own time zone. */
export function icsFileName(slot: SelectedSlot): string {
  return `after-hours-${DateTime.fromISO(slot.startUtc).toISODate()}.ics`;
}

// ---- Other formats ----

/** Chat flavoured with emoji: Slack bolds *text*, Teams and Discord bold **text**. */
export function buildChatText(
  team: Participant[],
  slot: SelectedSlot,
  theme: Theme,
  funMessage: string,
  style: 'slack' | 'teams',
): string {
  const b = (t: string) => (style === 'slack' ? `*${t}*` : `**${t}**`);
  return [
    `🕹️ ${b(`After Hours: ${theme.name}`)}`,
    `_${theme.hype}_`,
    '',
    funMessage,
    '',
    `⏰ ${b('When')} (${slot.durationMinutes} min, your local time)`,
    ...team.map((p) => `• ${participantLine(p, slot.startUtc)}`),
    '',
    `🧊 ${b('Icebreaker')} (${theme.icebreaker.minutes} min): ${theme.icebreaker.title}. ${theme.icebreaker.description}`,
    `🎮 ${b('Main activity')} (${theme.mainActivity.minutes} min): ${theme.mainActivity.title}. ${theme.mainActivity.description}`,
    `👕 ${b('Dress code / prop:')} ${theme.dressCode}`,
  ].join('\n');
}

/** One or two lines, for a quick nudge or an SMS. */
export function buildShortText(slot: SelectedSlot, theme: Theme): string {
  const start = DateTime.fromISO(slot.startUtc, { zone: 'utc' }).setLocale('en');
  return `After Hours: ${theme.name} 🎉 ${start.toFormat('ccc d LLL, HH:mm')} UTC (${slot.durationMinutes} min). ${theme.hype} Dress code: ${theme.dressCode}.`;
}

/** A link that opens Google Calendar's "new event" page already filled in. */
export function googleCalendarUrl(slot: SelectedSlot, theme: Theme, details: string): string {
  const start = DateTime.fromISO(slot.startUtc, { zone: 'utc' });
  const end = start.plus({ minutes: slot.durationMinutes });
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `After Hours: ${theme.name}`,
    dates: `${icsDate(start)}/${icsDate(end)}`,
    details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
