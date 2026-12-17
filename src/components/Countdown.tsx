import { useEffect, useState } from 'react';
import { DateTime } from 'luxon';
import type { SelectedSlot } from '../state';

/** "in 2d 04:13:09", "LIVE NOW" for the hour of the party, "Ended" after. */
export function countdownText(slot: SelectedSlot, now: DateTime): { text: string; state: 'soon' | 'live' | 'over' } {
  const start = DateTime.fromISO(slot.startUtc, { zone: 'utc' });
  const end = start.plus({ minutes: slot.durationMinutes });
  if (now >= end) return { text: 'Party over. GG!', state: 'over' };
  if (now >= start) return { text: '● LIVE NOW', state: 'live' };
  const d = start.diff(now, ['days', 'hours', 'minutes', 'seconds']);
  const pad = (n: number) => String(Math.floor(n)).padStart(2, '0');
  const days = d.days > 0 ? `${d.days}d ` : '';
  return { text: `in ${days}${pad(d.hours)}:${pad(d.minutes)}:${pad(d.seconds)}`, state: 'soon' };
}

export default function Countdown({ slot }: { slot: SelectedSlot }) {
  const [now, setNow] = useState(() => DateTime.utc());
  useEffect(() => {
    const t = setInterval(() => setNow(DateTime.utc()), 1000);
    return () => clearInterval(t);
  }, []);
  const { text, state } = countdownText(slot, now);
  return <span className={`countdown countdown-${state}`}>{text}</span>;
}
