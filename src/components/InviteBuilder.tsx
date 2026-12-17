import { useRef, useState } from 'react';
import { useAppState } from '../state';
import { FUN_MESSAGES, buildIcs, buildInviteText, icsFileName } from '../invite';

export default function InviteBuilder() {
  const { team, selectedSlot, theme } = useAppState();
  const [funMessage] = useState(() => FUN_MESSAGES[Math.floor(Math.random() * FUN_MESSAGES.length)]);
  const [status, setStatusFor] = useState({ message: '', text: '' });
  const previewRef = useRef<HTMLPreElement>(null);

  const missing = [!selectedSlot && 'a time (step 2)', !theme && 'a theme'].filter(Boolean);
  const text = selectedSlot && theme ? buildInviteText(team, selectedSlot, theme, funMessage) : '';

  // A confirmation only applies to the invite it was shown for; it clears once the invite changes.
  const setStatus = (message: string) => setStatusFor({ message, text });

  function selectPreview() {
    const selection = window.getSelection();
    if (!previewRef.current || !selection) return;
    selection.selectAllChildren(previewRef.current);
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Invite copied! Paste it in your team chat.');
    } catch {
      selectPreview();
      setStatus('Copy is blocked here: the invite is selected, press Ctrl+C (or ⌘C) to copy it.');
    }
  }

  function downloadIcs() {
    if (!selectedSlot || !theme) return;
    const blob = new Blob([buildIcs(selectedSlot, theme, text)], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = icsFileName(selectedSlot);
    a.click();
    URL.revokeObjectURL(url);
    setStatus('Calendar file downloaded. Open it to add the event.');
  }

  return (
    <div className="invite-builder">
      <p className="step-intro">Everyone's local time is already in it. Copy it into your team chat, or add it to a calendar.</p>
      {text ? (
        <pre ref={previewRef} className="invite-preview" aria-label="Invite preview">{text}</pre>
      ) : (
        <p className="hint">Pick {missing.join(' and ')} to unlock the invite.</p>
      )}
      <div className="form-actions">
        <button type="button" className="btn btn-primary" onClick={copyInvite} disabled={!text}>
          {status.text === text && status.message.startsWith('Invite copied') ? '✓ Copied!' : '⧉ Copy invite'}
        </button>
        <button type="button" className="btn" onClick={downloadIcs} disabled={!text}>
          📅 Add to calendar (.ics)
        </button>
      </div>
      {status.message && status.text === text && (
        <p className="invite-status" role="status">{status.message}</p>
      )}
    </div>
  );
}
