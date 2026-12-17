import { useEffect, useRef, useState } from 'react';
import type { Theme } from '../state';
import { bleep, celebrate } from '../sound';

interface Phase {
  label: string;
  title: string;
  text: string;
  minutes: number; // 0 = no timer
}

function phasesFor(theme: Theme): Phase[] {
  return [
    { label: 'Welcome', title: theme.name, text: `${theme.hype} Dress code: ${theme.dressCode}.`, minutes: 0 },
    { label: 'Icebreaker', title: theme.icebreaker.title, text: theme.icebreaker.description, minutes: theme.icebreaker.minutes },
    { label: 'Main activity', title: theme.mainActivity.title, text: theme.mainActivity.description, minutes: theme.mainActivity.minutes },
    { label: 'Wrap-up', title: 'GG, everyone!', text: 'Vote for the MVP, share one highlight, and pick a date for the rematch.', minutes: 0 },
  ];
}

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/** Full-screen run-of-show for the host: one phase at a time with a timer. */
export default function HostMode({ theme, onClose }: { theme: Theme; onClose: () => void }) {
  const phases = phasesFor(theme);
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(phases[0].minutes * 60);
  const [running, setRunning] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const phase = phases[index];

  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [running]);

  useEffect(() => {
    if (running && left === 0) {
      setRunning(false);
      bleep('alarm');
    }
  }, [left, running]);

  function go(to: number) {
    setIndex(to);
    setLeft(phases[to].minutes * 60);
    setRunning(phases[to].minutes > 0);
    if (to === phases.length - 1) celebrate();
    else bleep('click');
  }

  const total = phase.minutes * 60;
  const progress = total ? ((total - left) / total) * 100 : 0;

  return (
    <div className="host-overlay" role="dialog" aria-modal="true" aria-labelledby="host-title" tabIndex={-1} ref={dialogRef}>
      <div className="host-top">
        <ol className="host-steps">
          {phases.map((p, i) => (
            <li key={p.label} className={i === index ? 'host-step-current' : i < index ? 'host-step-done' : ''}>
              {p.label}
            </li>
          ))}
        </ol>
        <button type="button" className="btn btn-small" onClick={onClose}>
          Exit ✕
        </button>
      </div>

      <div className="host-body">
        <p className="host-label">{phase.label}{phase.minutes > 0 && ` · ${phase.minutes} min`}</p>
        <h2 id="host-title" className="host-title">{phase.title}</h2>
        <p className="host-text">{phase.text}</p>

        {phase.minutes > 0 && (
          <div className="host-timer-wrap">
            <p className={`host-timer${left === 0 ? ' host-timer-done' : ''}`} role="timer" aria-live="off">
              {left === 0 ? "TIME'S UP!" : mmss(left)}
            </p>
            <div className="host-progress" aria-hidden="true">
              <span style={{ width: `${progress}%` }} />
            </div>
            <div className="form-actions host-timer-actions">
              <button type="button" className="btn" onClick={() => setRunning((r) => !r)} disabled={left === 0}>
                {running ? '❚❚ Pause' : '▶ Start'}
              </button>
              <button type="button" className="btn" onClick={() => setLeft((s) => s + 60)}>
                +1 min
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => { setLeft(total); setRunning(false); }}>
                Restart timer
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="host-nav">
        <button type="button" className="btn" onClick={() => go(index - 1)} disabled={index === 0}>
          ◂ Back
        </button>
        {index < phases.length - 1 ? (
          <button type="button" className="btn btn-primary" onClick={() => go(index + 1)}>
            Next: {phases[index + 1].label} ▸
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Finish
          </button>
        )}
      </div>
    </div>
  );
}
