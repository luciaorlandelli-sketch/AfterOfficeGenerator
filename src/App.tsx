import type { ReactNode } from 'react';
import { DateTime } from 'luxon';
import TeamSetup from './components/TeamSetup';
import BestTimeFinder from './components/BestTimeFinder';
import ThemeGenerator from './components/ThemeGenerator';
import InviteBuilder from './components/InviteBuilder';
import { useAppState } from './state';

function Step({ n, title, done, children }: { n: number; title: string; done: boolean; children: ReactNode }) {
  return (
    <section id={`step-${n}-section`} className="step" aria-labelledby={`step-${n}`}>
      <h2 id={`step-${n}`} className="step-title">
        <span className={`step-number${done ? ' step-number-done' : ''}`} aria-hidden="true">
          {done ? '✓' : n}
        </span>
        <span>{title}</span>
      </h2>
      {children}
    </section>
  );
}

/** Sticky "mission status" bar: what's chosen so far, with a jump to the invite. */
function StatusBar() {
  const { team, selectedSlot, theme } = useAppState();
  const when = selectedSlot
    ? DateTime.fromISO(selectedSlot.startUtc).setLocale('en').toFormat('ccc d LLL, HH:mm')
    : '—';
  return (
    <nav className="status-bar" aria-label="Your after-office so far">
      <a href="#step-1-section" className="status-item">
        <span className="status-label">Squad</span>
        <span className="status-value">{team.length} {team.length === 1 ? 'player' : 'players'}</span>
      </a>
      <a href="#step-2-section" className="status-item">
        <span className="status-label">When · your time</span>
        <span className="status-value">{when}</span>
      </a>
      <a href="#step-3-section" className="status-item status-item-theme">
        <span className="status-label">Vibe</span>
        <span className="status-value">{theme?.name ?? '—'}</span>
      </a>
      <a href="#step-4-section" className="btn btn-primary btn-small status-cta">
        Invite ▸
      </a>
    </nav>
  );
}

export default function App() {
  const { team, selectedSlot, theme } = useAppState();
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="site-header">
        <h1 className="logo">After Hours</h1>
        <p className="tagline">
          The Remote After-Office Generator. Add your squad, we find the hour that works for everyone,
          pick a vibe and write the invite.
        </p>
      </header>
      <StatusBar />
      <main id="main" className="steps">
        <Step n={1} title="Assemble your squad" done={team.length > 1}>
          <TeamSetup />
        </Step>
        <Step n={2} title="Find the golden hour" done={!!selectedSlot}>
          <BestTimeFinder />
        </Step>
        <Step n={3} title="Pick the vibe" done={!!theme}>
          <ThemeGenerator />
        </Step>
        <Step n={4} title="Send the invite" done={false}>
          <InviteBuilder />
        </Step>
      </main>
      <footer className="site-footer">
        <p>No login, no backend: your squad is saved only in this browser.</p>
        <p>Game over? Press start again tomorrow.</p>
      </footer>
    </>
  );
}
