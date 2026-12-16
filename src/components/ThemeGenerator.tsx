import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAppState } from '../state';
import { API_KEY_STORAGE_KEY, builtInTheme, generateTheme } from '../themeGenerator';

function loadKey(): string | null {
  try {
    return localStorage.getItem(API_KEY_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export default function ThemeGenerator() {
  const { team, theme, setTheme } = useAppState();
  const [apiKey, setApiKey] = useState<string | null>(loadKey);
  const [keyInput, setKeyInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const busy = useRef(false);

  useEffect(() => {
    if (!theme) setTheme(builtInTheme());
  }, []);

  async function shuffle() {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setNotice('');
    const result = await generateTheme(apiKey, team.length, theme);
    setTheme(result.theme);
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
      {theme && (
        <article className="theme-card" aria-live="polite">
          <div className="theme-card-head">
            <h3 className="theme-name">{theme.name}</h3>
            <span className={`theme-source theme-source-${theme.source}`}>
              {theme.source === 'ai' ? 'AI' : 'Built-in'}
            </span>
          </div>
          <p className="theme-hype">{theme.hype}</p>
          <dl className="theme-details">
            <dt>Icebreaker · {theme.icebreaker.minutes} min</dt>
            <dd>
              <strong>{theme.icebreaker.title}</strong> — {theme.icebreaker.description}
            </dd>
            <dt>Main activity · {theme.mainActivity.minutes} min</dt>
            <dd>
              <strong>{theme.mainActivity.title}</strong> — {theme.mainActivity.description}
            </dd>
            <dt>Dress code / prop</dt>
            <dd>{theme.dressCode}</dd>
          </dl>
        </article>
      )}

      <button type="button" className="btn btn-primary" onClick={shuffle} disabled={loading} aria-busy={loading}>
        {loading ? 'Thinking…' : 'Shuffle'}
      </button>
      {notice && <p className="hint" role="status">{notice}</p>}

      <details className="ai-settings">
        <summary>AI themes</summary>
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
