import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

function renderFatalError(label: string, error: unknown): void {
  const details =
    error instanceof Error
      ? `${error.name}: ${error.message}\n${error.stack ?? ''}`
      : String(error);

  if (!document.body) return;
  document.body.style.background = '#ffffff';
  document.body.style.color = '#b91c1c';
  document.body.style.margin = '0';

  const container = document.createElement('div');
  container.style.cssText =
    'padding:24px;font-family:monospace;font-size:14px;line-height:1.5;color:#b91c1c;background:#ffffff;min-height:100vh;white-space:pre-wrap;word-break:break-word;';

  const heading = document.createElement('h1');
  heading.textContent = `[IQ UIS Error] ${label}`;
  heading.style.cssText = 'font-size:18px;font-weight:bold;margin:0 0 12px 0;color:#991b1b;';

  const pre = document.createElement('pre');
  pre.textContent = details;
  pre.style.cssText = 'margin:0;white-space:pre-wrap;word-break:break-word;';

  container.appendChild(heading);
  container.appendChild(pre);
  document.body.replaceChildren(container);
}

// Temporal: desregistrar Service Workers y limpiar cachés PWA antiguos en GitHub Pages
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((regs) => Promise.all(regs.map((r) => r.unregister())))
    .catch(() => {});
  if ('caches' in window) {
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .catch(() => {});
  }
}

window.addEventListener('error', (event) => {
  renderFatalError(
    event.filename ? `${event.message} (${event.filename}:${event.lineno}:${event.colno})` : event.message || 'Error en tiempo de ejecución',
    event.error ?? event.message
  );
});

window.addEventListener('unhandledrejection', (event) => {
  renderFatalError('Promesa rechazada no controlada', event.reason);
});

try {
  const rootEl = document.getElementById('root');
  if (!rootEl) {
    throw new Error('No se encontró el elemento #root en index.html');
  }
  createRoot(rootEl).render(<App />);
} catch (err) {
  renderFatalError('Fallo al montar React', err);
}

