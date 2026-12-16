import { useEffect, useMemo } from 'react';
import { DateTime } from 'luxon';
import { useAppState } from '../state';
import { formatUtc, rankSlots, scoreSlot, summarize, toSelectedSlot, SLOT_MINUTES, type ParticipantFit } from '../bestTime';

// The timeline is a common UTC axis: 12 hours either side of the slot start.
const AXIS_HOURS = 24;
const TICKS = [6, 12, 18];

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

  return (
    <div className="best-time">
      <div className="slot-options" role="group" aria-label="Best slots">
        {options.map((o, i) => (
          <button
            key={o.startUtc}
            type="button"
            className="btn btn-small slot-option"
            aria-pressed={o.startUtc === current.startUtc}
            onClick={() => setSelectedSlot(toSelectedSlot(o))}
          >
            {i === 0 ? '★ Best' : `Alt ${i}`} · {formatUtc(o.startUtc)}
          </button>
        ))}
      </div>

      <p className="slot-summary">{summarize(current)}</p>

      <div className="timeline">
        <div className="timeline-row timeline-axis" aria-hidden="true">
          <span className="axis-caption">UTC</span>
          <div className="track track-axis">
            {TICKS.map((h) => (
              <span key={h} className="axis-tick" style={{ left: `${(h / AXIS_HOURS) * 100}%` }}>
                {axisStart.plus({ hours: h }).toFormat('HH:mm')}
              </span>
            ))}
          </div>
        </div>
        <ul className="timeline-rows">
          {current.fits.map((fit) => (
            <li key={fit.participant.id} className="timeline-row">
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
