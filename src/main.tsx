import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

const isGasEnvironment =
  typeof window !== 'undefined' &&
  Boolean((window as unknown as { __IS_GOOGLE_APPS_SCRIPT__?: boolean }).__IS_GOOGLE_APPS_SCRIPT__);

if (typeof window !== 'undefined' && !isGasEnvironment && 'serviceWorker' in navigator) {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
