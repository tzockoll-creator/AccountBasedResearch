import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ToastProvider } from './components/Toast';
import { validateEnv } from './utils/validation';
import './index.css';

// Fail fast if required env vars are missing
const envCheck = validateEnv();
if (!envCheck.valid) {
  const root = document.getElementById('root')!;
  const wrapper = document.createElement('div');
  wrapper.style.cssText = 'display:flex;align-items:center;justify-content:center;min-height:100vh;padding:2rem;font-family:system-ui,sans-serif;';
  const box = document.createElement('div');
  box.style.cssText = 'max-width:480px;text-align:center;';
  const heading = document.createElement('h1');
  heading.style.cssText = 'font-size:1.5rem;font-weight:700;color:#f87171;margin-bottom:1rem;';
  heading.textContent = 'Configuration Error';
  const msg = document.createElement('p');
  msg.style.cssText = 'color:#94a3b8;line-height:1.6;';
  msg.textContent = envCheck.message || 'Application configuration error.';
  box.appendChild(heading);
  box.appendChild(msg);
  wrapper.appendChild(box);
  root.replaceChildren(wrapper);
} else {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <ToastProvider>
        <App />
      </ToastProvider>
    </React.StrictMode>,
  );
}
