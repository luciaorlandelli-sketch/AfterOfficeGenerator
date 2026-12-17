import { useEffect, useMemo, useRef } from 'react';
import { DateTime } from 'luxon';
import { useAppState } from '../state';
import { sacrificeCounts } from '../sacrifices';
import { bleep, celebrate } from '../sound';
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
  const { team, selectedSlot, setSelectedSlot, sacrificeLog, clearSacrifices } = useAppState();
  const debts = sacrificeCounts(sacrificeLog, team);
  // Rank with the tracker as it was when the squad last changed, so logging a sacrifice never reshuffles the cards.
  const debtsRef = useRef(debts);
  const options = useMemo(() => {
    debtsRef.current = debts;
    return rankSlots(team, DateTime.now(), 4, debtsRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [team]);

  // Pick the best slot whenever the squad changes, but keep a slot that came with a share link.
  const teamKey = team.map((p) => `${p.id}@${p.timeZone}`).join('|');
  const lastTeamKey = useRef<string | null>(null);
  useEffect(() => {
    if (lastTeamKey.current === teamKey) return;
    const firstRun = lastTeamKey.current === null;
    lastTeamKey.current = teamKey;
    if (firstRun && selectedSlot) return;
    setSelectedSlot(team.length > 0 ? toSelectedSlot(options[0]) : null);
  }, [teamKey, options, team.length, selectedSlot, setSelectedSlot]);

  const current = scoreSlot(team, selectedSlot?.startUtc ?? options[0]?.startUtc ?? DateTime.utc().toISO()!);

  // A flawless slot (nobody sacrificing, more than one player) earns confetti, once per slot.
  const celebrated = useRef<string | null>(null);
  useEffect(() => {
    if (team.length > 1 && current.sacrificing === 0 && celebrated.current !== current.startUtc) {
      if (celebrated.current !== null) celebrate();
      celebrated.current = current.startUtc;
    } else if (current.sacrificing > 0) {
      celebrated.current = '';
    }
  }, [current.startUtc, current.sacrificing, team.length]);

  if (team.length === 0) {
    return <p className="hint">Add at least one player in step 1 and we'll find your golden hour.</p>;
  }

  const axisStart = DateTime.fromISO(current.startUtc, { zone: 'utc' }).minus({ hours: AXIS_HOURS / 2 });
  const isCustom = !options.some((o) => o.startUtc === current.startUtc);
  const customValue = inMyZone(current.startUtc).toFormat("yyyy-LL-dd'T'HH:mm");
  const anyDebt = Object.values(debts).some((n) => n > 0);

  function pick(startUtc: string) {
    setSelectedSlot({ startUtc, durationMinutes: SLOT_MINUTES });
    bleep('click');
  }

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
              onClick={() => pick(o.startUtc)}
            >
              <span className="slot-rank">{i === 0 ? '★ Best' : `Option ${i + 1}`}</span>
              <span className="slot-when">{t.toFormat('ccc d LLL')}</span>
              <span className="slot-time">{t.toFormat('HH:mm')}</span>
              <Score s={o} />
            </button>
          );
        })}
        <label className={`slot-option slot-custom${isCustom ? ' slot-custom-active' : ''}`}>
          <span className="slot-rank">{isCustom ? '✎ Your pick' : '✎ Pick your own'}</span>
          <input
            type="datetime-local"
            value={customValue}
            step={1800}
            onChange={(e) => {
              const t = DateTime.fromISO(e.target.value);
              if (t.isValid) pick(t.toUTC().toISO()!);
            }}
            aria-label="Pick your own date and time (your time zone)"
          />
          {isCustom && <Score s={current} />}
        </label>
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

      <p className="fair-play">
        🛡 <strong>Fair play:</strong> when you copy, download or share the invite we remember who sacrificed, and
        next time we favour slots that go easier on them.
        {anyDebt && (
          <button type="button" className="link-button" onClick={clearSacrifices}>
            Forget history
          </button>
        )}
      </p>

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
                {debts[fit.participant.id] > 0 && (
                  <span className="sacrifice-chip" title="Times this player already took a bad slot">
                    🛡×{debts[fit.participant.id]}
                  </span>
                )}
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
