import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Recover once automatically if a browser holding cached HTML requests a stale lazy chunk hash after deployment
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    const key = 'codex_chunk_reload_ts';
    try {
      const last = Number(sessionStorage.getItem(key) || '0');
      if (Date.now() - last > 15_000) {
        sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  });
}

declare global {
  interface Window {
    __codexDismissLoader?: () => void;
  }
}

createRoot(document.getElementById('root')!).render(<App />);
window.__codexDismissLoader?.();
