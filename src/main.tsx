import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/press-start-2p';
import './index.css';
import App from './App';
import { AppStateProvider } from './state';
import { planFromHash } from './share';

// A share link opened in a tab that already shows the app only changes the hash: reload so it's picked up.
window.addEventListener('hashchange', () => {
  if (planFromHash(window.location.hash)) window.location.reload();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppStateProvider>
      <App />
    </AppStateProvider>
  </StrictMode>,
);
