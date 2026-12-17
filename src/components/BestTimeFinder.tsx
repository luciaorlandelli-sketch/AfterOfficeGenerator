import { useEffect, useMemo } from 'react';
import { DateTime } from 'luxon';
import { useAppState } from '../state';
import { formatUtc, rankSlots, scoreSlot, toSelectedSlot, SLOT_MINUTES, type ParticipantFit, type SlotScore } from '../bestTime';

// The timeline is a common UTC axis: 12 hours either side of the slot start.
const AXIS_HOURS = 24;
const TICKS = [4, 8, 12, 16, 20];

const inMyZone = (startUtc: string) => DateTime.fromISO(startUtc, { zone: 'utc' }).toLocal().setLocale('en');

function Score({ s }: { s: SlotScore }) {
  return (
    <span className="score">
      <span className="score-perfect">{s.perfect} perfect</span>
      {s.ok > 0 && <span className="score-ok">{s.ok} ok</span>}
      {s.sacrificing > 0 && <span className="score-sacrificing">{s.sacrificing} sacrificing</span>}
    </span>
  );
}

function Track({ fit, axisStart }: { fit: ParticipantFit; axisStart: DateTime }) {
  const pct = (t: DateTime) =>
    Math.min(100, Math.max(0, (t.diff(axisStart, 'hours').hours / AXIS_HOURS) * 100));
  const span = (from: DateTime, to: DateTime) => ({ left: `${pct(from)}%`, width: `${pct(to) - pct(from)}%` });

  // The person's weekday 17:00–20:00 windows that fall on the axis.
  const day = fit.local.startOf('day');
  const windows = [-1, 0, 1]
    .map((d) => day.plus({ days: d }))
    .filter((d) => d.weekday <= 5)
    .map((d) => span(d.set({ hour: 17 }), d.set({ hour: 20 })));

  return (
    <div className="track" aria-hidden="true">
      {windows.map((style, i) => (
        <span key={i} className="track-window" style={style} />
      ))}
      <span className="track-slot" style={span(fit.local, fit.local.plus({ minutes: SLOT_MINUTES }))} />
    </div>
  );
}

export default function BestTimeFinder() {
  const { team, selectedSlot, setSelectedSlot } = useAppState();
  const options = useMemo(() => rankSlots(team, DateTime.now(), 4), [team]);

  useEffect(() => {
    setSelectedSlot(team.length > 0 ? toSelectedSlot(options[0]) : null);
  }, [options, team.length, setSelectedSlot]);

  if (team.length === 0) {
    return <p className="hint">Add at least one player in step 1 and we'll find your golden hour.</p>;
  }

  const current = scoreSlot(team, selectedSlot?.startUtc ?? options[0].startUtc);
  const axisStart = DateTime.fromISO(current.startUtc, { zone: 'utc' }).minus({ hours: AXIS_HOURS / 2 });

  const mine = inMyZone(current.startUtc);
  const allHappy = current.sacrificing === 0;

  return (
    <div className="best-time">
      <p className="step-intro">
        We scanned the next 7 days for the hour that lands closest to 17:00–20:00 on a weekday for everyone.
        Times below are in <strong>your</strong> time zone.
      </p>

      <div className="slot-options" role="group" aria-label="Best slots">
        {options.map((o, i) => {
          const t = inMyZone(o.startUtc);
          return (
            <button
              key={o.startUtc}
              type="button"
              className={`slot-option${i === 0 ? ' slot-option-best' : ''}`}
              aria-pressed={o.startUtc === current.startUtc}
              onClick={() => setSelectedSlot(toSelectedSlot(o))}
            >
              <span className="slot-rank">{i === 0 ? '★ Best' : `Option ${i + 1}`}</span>
              <span className="slot-when">{t.toFormat('ccc d LLL')}</span>
              <span className="slot-time">{t.toFormat('HH:mm')}</span>
              <Score s={o} />
            </button>
          );
        })}
      </div>

      <div className={`slot-summary${allHappy ? ' slot-summary-happy' : ''}`} role="status">
        <span className="slot-summary-when">
          {mine.toFormat('cccc d LLLL, HH:mm')} your time <span className="slot-summary-utc">({formatUtc(current.startUtc)})</span>
        </span>
        <span>
          {allHappy
            ? 'Everyone is in their after-office window. Flawless victory!'
            : `${current.perfect} of ${team.length} in their ideal window, ${current.sacrificing} ${current.sacrificing === 1 ? 'hero' : 'heroes'} taking one for the team.`}
        </span>
      </div>

      <ul className="legend" aria-label="Timeline legend">
        <li><span className="legend-swatch legend-slot" /> The after-office</li>
        <li><span className="legend-swatch legend-window" /> Their 17:00–20:00 weekday window</li>
      </ul>

      <div className="timeline">
        <div className="timeline-row timeline-axis" aria-hidden="true">
          <span className="axis-caption">Your time</span>
          <div className="track track-axis">
            {TICKS.map((h) => (
              <span key={h} className="axis-tick" style={{ left: `${(h / AXIS_HOURS) * 100}%` }}>
                {axisStart.plus({ hours: h }).toLocal().toFormat('HH:mm')}
              </span>
            ))}
          </div>
        </div>
        <ul className="timeline-rows">
          {current.fits.map((fit) => (
            <li key={fit.participant.id} className={`timeline-row timeline-row-${fit.status}`}>
              <div className="row-info">
                <span className="member-name">{fit.participant.name}</span>
                <span className="member-place">{fit.participant.city ?? fit.participant.timeZone}</span>
                <span className="row-time">{fit.local.setLocale('en').toFormat('ccc HH:mm')}</span>
                <span className={`badge badge-${fit.status}`}>
                  {fit.status}
                  {fit.reason && ` · ${fit.reason}`}
                </span>
                <span className="row-label">{fit.label}</span>
              </div>
              <Track fit={fit} axisStart={axisStart} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
