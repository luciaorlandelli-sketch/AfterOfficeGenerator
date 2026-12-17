import { useCallback, useRef, useState } from 'react';
import { useAppState } from '../state';
import { FUN_MESSAGES, buildChatText, buildIcs, buildInviteText, buildShortText, googleCalendarUrl, icsFileName } from '../invite';
import { shareUrl } from '../share';
import { bleep } from '../sound';
import HostMode from './HostMode';

type Format = 'plain' | 'slack' | 'teams' | 'short';

const FORMATS: { id: Format; label: string }[] = [
  { id: 'plain', label: 'Email' },
  { id: 'slack', label: 'Slack' },
  { id: 'teams', label: 'Teams / Discord' },
  { id: 'short', label: 'Short' },
];

export default function InviteBuilder() {
  const { team, selectedSlot, theme, lockIn } = useAppState();
  const [funMessage] = useState(() => FUN_MESSAGES[Math.floor(Math.random() * FUN_MESSAGES.length)]);
  const [format, setFormat] = useState<Format>('plain');
  const [status, setStatusFor] = useState({ message: '', key: '' });
  const [hosting, setHosting] = useState(false);
  const closeHost = useCallback(() => setHosting(false), []);
  const previewRef = useRef<HTMLPreElement>(null);

  const missing = [!selectedSlot && 'a time (step 2)', !theme && 'a theme (step 3)'].filter(Boolean);
  const plain = selectedSlot && theme ? buildInviteText(team, selectedSlot, theme, funMessage) : '';
  const text =
    !selectedSlot || !theme
      ? ''
      : format === 'plain'
        ? plain
        : format === 'short'
          ? buildShortText(selectedSlot, theme)
          : buildChatText(team, selectedSlot, theme, funMessage, format);

  // A confirmation only applies to the invite it was shown for; it clears once the invite changes.
  const key = `${format}|${text}`;
  const setStatus = (message: string) => setStatusFor({ message, key });
  const shown = status.key === key ? status.message : '';

  function selectPreview() {
    const selection = window.getSelection();
    if (!previewRef.current || !selection) return;
    selection.selectAllChildren(previewRef.current);
  }

  async function copy(value: string, done: string) {
    try {
      await navigator.clipboard.writeText(value);
      setStatus(done);
      bleep('success');
      lockIn();
      return true;
    } catch {
      return false;
    }
  }

  async function copyInvite() {
    if (!(await copy(text, 'Invite copied! Paste it in your team chat.'))) {
      selectPreview();
      setStatus('Copy is blocked here: the invite is selected, press Ctrl+C (or ⌘C) to copy it.');
    }
  }

  async function copyShareLink() {
    if (!selectedSlot || !theme) return;
    const url = shareUrl({ team, slot: selectedSlot, theme });
    if (!(await copy(url, 'Share link copied! Anyone who opens it sees this exact plan.'))) {
      window.prompt('Copy this link:', url);
      lockIn();
    }
  }

  function downloadIcs() {
    if (!selectedSlot || !theme) return;
    const blob = new Blob([buildIcs(selectedSlot, theme, plain)], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = icsFileName(selectedSlot);
    a.click();
    URL.revokeObjectURL(url);
    setStatus('Calendar file downloaded. Open it to add the event.');
    bleep('success');
    lockIn();
  }

  const copied = shown.startsWith('Invite copied');

  return (
    <div className="invite-builder">
      <p className="step-intro">Everyone's local time is already in it. Pick where you'll post it, then copy, share or add it to a calendar.</p>

      {text ? (
        <>
          <div className="format-tabs" role="tablist" aria-label="Invite format">
            {FORMATS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={format === f.id}
                className="format-tab"
                onClick={() => setFormat(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
          <pre ref={previewRef} className="invite-preview" role="tabpanel" aria-label="Invite preview">{text}</pre>
        </>
      ) : (
        <p className="hint">Pick {missing.join(' and ')} to unlock the invite.</p>
      )}

      <div className="form-actions invite-actions">
        <button type="button" className="btn btn-primary" onClick={copyInvite} disabled={!text}>
          {copied ? '✓ Copied!' : '⧉ Copy invite'}
        </button>
        <button type="button" className="btn" onClick={copyShareLink} disabled={!text}>
          🔗 Copy share link
        </button>
      </div>
      <div className="form-actions invite-actions">
        <button type="button" className="btn btn-small" onClick={downloadIcs} disabled={!text}>
          📅 Download .ics
        </button>
        {selectedSlot && theme ? (
          <a
            className="btn btn-small"
            href={googleCalendarUrl(selectedSlot, theme, plain)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              lockIn();
              bleep('click');
            }}
          >
            📆 Google Calendar ↗
          </a>
        ) : (
          <button type="button" className="btn btn-small" disabled>
            📆 Google Calendar
          </button>
        )}
      </div>
      {shown && (
        <p className="invite-status" role="status">{shown}</p>
      )}

      <div className="host-cta">
        <div>
          <h3 className="subheading">On the day</h3>
          <p className="step-intro">Host mode runs the party for you: one screen per phase, with a timer.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setHosting(true)} disabled={!theme}>
          ▶ Host the party
        </button>
      </div>

      {hosting && theme && <HostMode theme={theme} onClose={closeHost} />}
    </div>
  );
}
