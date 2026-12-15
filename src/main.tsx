import React from 'react';
import ReactDOM from 'react-dom/client';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { setBgmVolume, setSfxVolume } from '@/engine/audio/pixelSfx';
import { applyDocumentPrefs, loadPlayerPrefs } from '@/engine/game/playerPrefs';
import { withBase } from '@/engine/world/assetUrl';
import App from './App';
import './index.css';

const initialPrefs = loadPlayerPrefs();
applyDocumentPrefs(initialPrefs);
setBgmVolume(initialPrefs.bgmVolume, false);
setSfxVolume(initialPrefs.sfxVolume, false);

try {
  document.documentElement.style.setProperty(
    '--isle-cafe-bg',
    `url("${withBase('/scenes/interior_cafe.webp')}")`
  );
} catch {
  // ignore in non-DOM environments
}

// Register offline-first PWA Service Worker in production builds
if (
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  import.meta.env.PROD
) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(withBase('/sw.js')).catch(() => {});
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary scope="app">
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
