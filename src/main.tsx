import React from 'react';
import ReactDOM from 'react-dom/client';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import App from './App';
import './index.css';

try {
  if (window.localStorage.getItem('ai-frontier-large-text') === '1') {
    document.documentElement.classList.add('large-text-mode');
  }
} catch {
  // ignore
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
