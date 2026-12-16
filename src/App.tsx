import type { ReactNode } from 'react';
import TeamSetup from './components/TeamSetup';
import BestTimeFinder from './components/BestTimeFinder';
import ThemeGenerator from './components/ThemeGenerator';
import InviteBuilder from './components/InviteBuilder';

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="step" aria-labelledby={`step-${n}`}>
      <h2 id={`step-${n}`} className="step-title">
        <span className="step-number">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function App() {
  return (
    <>
      <header className="site-header">
        <h1 className="logo">After Hours</h1>
        <p className="tagline">The Remote After-Office Generator — get your global squad partying in under a minute.</p>
      </header>
      <main className="steps">
        <Step n={1} title="Assemble your squad">
          <TeamSetup />
        </Step>
        <Step n={2} title="Find the golden hour">
          <BestTimeFinder />
        </Step>
        <Step n={3} title="Pick the vibe & send the invite">
          <ThemeGenerator />
          <InviteBuilder />
        </Step>
      </main>
    </>
  );
}
