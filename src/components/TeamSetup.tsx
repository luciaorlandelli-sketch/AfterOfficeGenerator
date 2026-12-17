import { useEffect, useRef, useState, type FormEvent } from 'react';
import { DateTime } from 'luxon';
import { useAppState, type Participant } from '../state';
import { CITIES, cityLabel, resolveLocation } from '../data/cities';
import { parsePlayerList } from '../importList';
import { sacrificeCounts } from '../sacrifices';
import { bleep } from '../sound';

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
  const nameRef = useRef<HTMLInputElement>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError('Every player needs a name.');
    const location = resolveLocation(where);
    if (!location) return setError('Pick a city from the list, or a time zone like Pacific/Auckland.');
    onSubmit({ name: name.trim(), ...location });
    if (!initial) {
      setName('');
      setWhere('');
      nameRef.current?.focus();
    }
    setError('');
  }

  return (
    <form className="participant-form" onSubmit={handleSubmit} noValidate>
      <label>
        Name
        <input
          ref={nameRef}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Player name"
          autoFocus={!!initial}
          aria-invalid={error === 'Every player needs a name.'}
        />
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

function ImportList() {
  const { addParticipants } = useAppState();
  const [text, setText] = useState('');
  const [problems, setProblems] = useState<string[]>([]);
  const [added, setAdded] = useState(0);
  const preview = parsePlayerList(text);

  function submit(e: FormEvent) {
    e.preventDefault();
    const { players, problems } = parsePlayerList(text);
    if (players.length) {
      addParticipants(players);
      bleep('success');
    }
    setAdded(players.length);
    setProblems(problems);
    // Keep only the lines that need fixing in the box.
    setText(problems.length ? text.split(/[\n;]/).filter((l) => l.trim() && !parsePlayerList(l).players.length).join('\n') : '');
  }

  return (
    <details className="import-list">
      <summary>📋 Paste a whole list</summary>
      <form onSubmit={submit} className="import-form">
        <label>
          One player per line: name, then city or time zone
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setAdded(0);
              setProblems([]);
            }}
            rows={4}
            placeholder={'Ana, Madrid\nTom - Tokyo\nKai: Pacific/Auckland'}
          />
        </label>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={preview.players.length === 0}>
            Add {preview.players.length || ''} {preview.players.length === 1 ? 'player' : 'players'}
          </button>
        </div>
        {added > 0 && <p className="invite-status" role="status">Added {added} {added === 1 ? 'player' : 'players'}!</p>}
        {problems.length > 0 && (
          <ul className="form-error import-problems" role="alert">
            {problems.map((p) => <li key={p}>{p}</li>)}
          </ul>
        )}
      </form>
    </details>
  );
}

/** ☀ daytime, 🍹 inside the 17:00–20:00 after-office window, ☾ night. */
function timeIcon(hour: number): { icon: string; label: string } {
  if (hour >= 17 && hour < 20) return { icon: '🍹', label: 'after-office time' };
  if (hour >= 7 && hour < 17) return { icon: '☀', label: 'daytime' };
  return { icon: '☾', label: 'night' };
}

export default function TeamSetup() {
  const { team, addParticipant, updateParticipant, removeParticipant, restoreParticipant, resetToDemoTeam, sacrificeLog } =
    useAppState();
  const debts = sacrificeCounts(sacrificeLog, team);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [removed, setRemoved] = useState<{ p: Participant; index: number } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const now = useNow();
  const lastOne = team.length === 1;

  // The undo offer and the reset confirmation both expire on their own.
  useEffect(() => {
    if (!removed) return;
    const t = setTimeout(() => setRemoved(null), 8000);
    return () => clearTimeout(t);
  }, [removed]);
  useEffect(() => {
    if (!confirmReset) return;
    const t = setTimeout(() => setConfirmReset(false), 4000);
    return () => clearTimeout(t);
  }, [confirmReset]);

  function remove(p: Participant) {
    setRemoved({ p, index: team.findIndex((x) => x.id === p.id) });
    removeParticipant(p.id);
    bleep('click');
  }

  function reset() {
    if (!confirmReset) return setConfirmReset(true);
    resetToDemoTeam();
    setConfirmReset(false);
    setRemoved(null);
    setEditingId(null);
  }

  return (
    <div className="team-setup">
      <datalist id="location-options">
        {CITIES.map((c) => <option key={cityLabel(c)} value={cityLabel(c)} />)}
        {TIME_ZONES.map((tz) => <option key={tz} value={tz} />)}
      </datalist>

      <p className="step-intro">
        Who's coming? Add everyone's city: the clock shows what time it is for them right now.
      </p>

      <ul className="team-list">
        {team.map((p) => {
          const local = now.setZone(p.timeZone);
          const { icon, label } = timeIcon(local.hour);
          return (
            <li key={p.id} className={`team-member${editingId === p.id ? ' team-member-editing' : ''}`}>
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
                  <span className="member-avatar" aria-hidden="true">
                    {p.name.trim().charAt(0).toUpperCase()}
                  </span>
                  <div className="member-info">
                    <span className="member-name">{p.name}</span>
                    <span className="member-place">
                      {p.city ?? p.timeZone}
                      {debts[p.id] > 0 && (
                        <span
                          className="sacrifice-chip"
                          title={`Took a bad slot ${debts[p.id]}× for the team: we'll go easier on them next time`}
                        >
                          🛡×{debts[p.id]}
                        </span>
                      )}
                    </span>
                  </div>
                  <span className="member-clock" title={`${p.timeZone}: ${label}`}>
                    <span className="member-clock-icon" aria-hidden="true">{icon}</span>
                    <span className="member-time">{local.toFormat('HH:mm')}</span>
                    <span className="visually-hidden">local time, {label}</span>
                  </span>
                  <div className="member-actions">
                    <button
                      type="button"
                      className="btn btn-icon"
                      onClick={() => setEditingId(p.id)}
                      aria-label={`Edit ${p.name}`}
                      title="Edit"
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      className="btn btn-icon btn-danger"
                      onClick={() => remove(p)}
                      disabled={lastOne}
                      aria-label={`Remove ${p.name}`}
                      title={lastOne ? 'A squad needs at least one player' : 'Remove'}
                    >
                      ✕
                    </button>
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>

      {removed && (
        <p className="undo-bar" role="status">
          <span>{removed.p.name} left the squad.</span>
          <button
            type="button"
            className="btn btn-small"
            onClick={() => {
              restoreParticipant(removed.p, removed.index);
              setRemoved(null);
            }}
          >
            Undo
          </button>
        </p>
      )}
      {lastOne && <p className="hint">A squad needs at least one player. Add someone before removing the last one.</p>}

      <div className="add-player">
        <h3 className="subheading">+ Add a player</h3>
        <ParticipantForm
          submitLabel="Add player"
          onSubmit={(p) => {
            addParticipant(p);
            bleep('success');
          }}
        />
        <ImportList />
      </div>

      <button
        type="button"
        className={`btn btn-ghost${confirmReset ? ' btn-ghost-warn' : ''}`}
        onClick={reset}
      >
        {confirmReset ? 'Replace your squad with the demo team? Click again' : 'Reset to demo team'}
      </button>
    </div>
  );
}
