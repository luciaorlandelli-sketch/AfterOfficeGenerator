import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAppState } from '../state';
import { API_KEY_STORAGE_KEY, NO_LOCKS, applyLocks, builtInTheme, generateTheme, type ThemeLocks, type ThemePart } from '../themeGenerator';
import { bleep } from '../sound';

function loadKey(): string | null {
  try {
    return localStorage.getItem(API_KEY_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

function LockButton({ part, locks, onToggle }: { part: ThemePart; locks: ThemeLocks; onToggle: (p: ThemePart) => void }) {
  const names: Record<ThemePart, string> = { icebreaker: 'icebreaker', mainActivity: 'main activity', dressCode: 'dress code' };
  return (
    <button
      type="button"
      className={`lock${locks[part] ? ' lock-on' : ''}`}
      onClick={() => onToggle(part)}
      aria-pressed={locks[part]}
      title={locks[part] ? 'Locked: Shuffle keeps this' : 'Lock to keep this when you shuffle'}
    >
      <span aria-hidden="true">{locks[part] ? '🔒' : '🔓'}</span>
      <span className="visually-hidden">Lock the {names[part]}</span>
    </button>
  );
}

export default function ThemeGenerator() {
  const { team, theme, setTheme } = useAppState();
  const [apiKey, setApiKey] = useState<string | null>(loadKey);
  const [keyInput, setKeyInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [locks, setLocks] = useState<ThemeLocks>(NO_LOCKS);
  const allLocked = locks.icebreaker && locks.mainActivity && locks.dressCode;
  const toggleLock = (part: ThemePart) => {
    setLocks((l) => ({ ...l, [part]: !l[part] }));
    bleep('click');
  };
  const busy = useRef(false);

  useEffect(() => {
    if (!theme) setTheme(builtInTheme());
  }, []);

  async function shuffle() {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setNotice('');
    bleep('shuffle');
    const result = await generateTheme(apiKey, team.length, theme);
    setTheme(applyLocks(result.theme, theme, locks));
    if (result.fellBack) setNotice("The AI couldn't make a theme this time, so here's one from the built-in library.");
    setLoading(false);
    busy.current = false;
  }

  function saveKey(e: FormEvent) {
    e.preventDefault();
    const key = keyInput.trim();
    if (!key) return;
    try {
      localStorage.setItem(API_KEY_STORAGE_KEY, key);
    } catch {
      // storage unavailable: keep the key for this session only
    }
    setApiKey(key);
    setKeyInput('');
  }

  function clearKey() {
    try {
      localStorage.removeItem(API_KEY_STORAGE_KEY);
    } catch {
      // storage unavailable: nothing to remove
    }
    setApiKey(null);
    setNotice('');
  }

  return (
    <div className="theme-generator">
      <p className="step-intro">A ready-made 40-minute plan: a quick icebreaker, one main game and a dress code. Not feeling it? Shuffle.</p>
      {theme && (
        <article key={theme.name} className={`theme-card${loading ? ' theme-card-loading' : ''}`} aria-live="polite">
          <div className="theme-card-head">
            <h3 className="theme-name">{theme.name}</h3>
            <span className={`theme-source theme-source-${theme.source}`}>
              {theme.source === 'ai' ? 'AI' : 'Built-in'}
            </span>
          </div>
          <p className="theme-hype">{theme.hype}</p>
          <dl className="theme-details">
            <dt>
              <span>Icebreaker · {theme.icebreaker.minutes} min</span>
              <LockButton part="icebreaker" locks={locks} onToggle={toggleLock} />
            </dt>
            <dd>
              <strong>{theme.icebreaker.title}</strong> — {theme.icebreaker.description}
            </dd>
            <dt>
              <span>Main activity · {theme.mainActivity.minutes} min</span>
              <LockButton part="mainActivity" locks={locks} onToggle={toggleLock} />
            </dt>
            <dd>
              <strong>{theme.mainActivity.title}</strong> — {theme.mainActivity.description}
            </dd>
            <dt>
              <span>Dress code / prop</span>
              <LockButton part="dressCode" locks={locks} onToggle={toggleLock} />
            </dt>
            <dd>{theme.dressCode}</dd>
          </dl>
        </article>
      )}

      <div className="theme-actions">
        <button type="button" className="btn btn-primary btn-shuffle" onClick={shuffle} disabled={loading || allLocked} aria-busy={loading}>
          <span className={`dice${loading ? ' dice-rolling' : ''}`} aria-hidden="true">🎲</span>
          {loading ? (apiKey ? 'Asking Claude…' : 'Rolling…') : 'Shuffle theme'}
        </button>
        {apiKey && <span className="hint-muted">AI themes on</span>}
        <span className="hint-muted">{allLocked ? 'Everything is locked: unlock something to shuffle.' : 'Tip: 🔓 lock the parts you like, shuffle the rest.'}</span>
      </div>
      {notice && <p className="hint" role="status">{notice}</p>}

      <details className="ai-settings">
        <summary>⚙ AI themes (optional)</summary>
        <p className="hint">
          Optional: paste your own Anthropic API key to get themes from Claude. It is stored only in this browser
          (localStorage key <code>{API_KEY_STORAGE_KEY}</code>) and sent only to Anthropic.
        </p>
        {apiKey ? (
          <div className="form-actions">
            <span className="hint">Key saved in this browser.</span>
            <button type="button" className="btn btn-small" onClick={clearKey}>Clear key</button>
          </div>
        ) : (
          <form className="participant-form" onSubmit={saveKey}>
            <label>
              Anthropic API key
              <input
                type="password"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="sk-ant-…"
                autoComplete="off"
              />
            </label>
            <div className="form-actions">
              <button type="submit" className="btn">Save key</button>
            </div>
          </form>
        )}
      </details>
    </div>
  );
}
