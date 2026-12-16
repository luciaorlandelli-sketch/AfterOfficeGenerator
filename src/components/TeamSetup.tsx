import { useEffect, useState, type FormEvent } from 'react';
import { DateTime } from 'luxon';
import { useAppState, type Participant } from '../state';
import { CITIES, cityLabel, resolveLocation } from '../data/cities';

const TIME_ZONES = Intl.supportedValuesOf('timeZone');

function ParticipantForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Participant;
  submitLabel: string;
  onSubmit: (p: Omit<Participant, 'id'>) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [where, setWhere] = useState(initial ? (initial.city ?? initial.timeZone) : '');
  const [error, setError] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError('Every player needs a name.');
    const location = resolveLocation(where);
    if (!location) return setError('Pick a city from the list, or a time zone like Pacific/Auckland.');
    onSubmit({ name: name.trim(), ...location });
    if (!initial) {
      setName('');
      setWhere('');
    }
    setError('');
  }

  return (
    <form className="participant-form" onSubmit={handleSubmit} noValidate>
      <label>
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Player name" />
      </label>
      <label>
        City or time zone
        <input
          value={where}
          onChange={(e) => setWhere(e.target.value)}
          list="location-options"
          placeholder="Tokyo or Pacific/Auckland"
          autoComplete="off"
        />
      </label>
      <div className="form-actions">
        <button type="submit" className="btn btn-primary">{submitLabel}</button>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>Cancel</button>
        )}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  );
}

function useNow() {
  const [now, setNow] = useState(() => DateTime.now());
  useEffect(() => {
    const t = setInterval(() => setNow(DateTime.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export default function TeamSetup() {
  const { team, addParticipant, updateParticipant, removeParticipant, resetToDemoTeam } = useAppState();
  const [editingId, setEditingId] = useState<string | null>(null);
  const now = useNow();
  const lastOne = team.length === 1;

  return (
    <div className="team-setup">
      <datalist id="location-options">
        {CITIES.map((c) => <option key={cityLabel(c)} value={cityLabel(c)} />)}
        {TIME_ZONES.map((tz) => <option key={tz} value={tz} />)}
      </datalist>

      <ul className="team-list">
        {team.map((p) => (
          <li key={p.id} className="team-member">
            {editingId === p.id ? (
              <ParticipantForm
                initial={p}
                submitLabel="Save"
                onSubmit={(changes) => {
                  updateParticipant(p.id, { city: undefined, ...changes });
                  setEditingId(null);
                }}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <>
                <div className="member-info">
                  <span className="member-name">{p.name}</span>
                  <span className="member-place">{p.city ?? p.timeZone}</span>
                </div>
                <span className="member-time" title={p.timeZone}>
                  {now.setZone(p.timeZone).toFormat('HH:mm')}
                </span>
                <div className="member-actions">
                  <button type="button" className="btn btn-small" onClick={() => setEditingId(p.id)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-small"
                    onClick={() => removeParticipant(p.id)}
                    disabled={lastOne}
                    aria-label={`Remove ${p.name}`}
                  >
                    Remove
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
      {lastOne && <p className="hint">A squad needs at least one player — add someone before removing the last one.</p>}

      <h3 className="subheading">Add a player</h3>
      <ParticipantForm submitLabel="+ Add player" onSubmit={addParticipant} />

      <button type="button" className="btn btn-ghost" onClick={resetToDemoTeam}>
        Reset to demo team
      </button>
    </div>
  );
}
