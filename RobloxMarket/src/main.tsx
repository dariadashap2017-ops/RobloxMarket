import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Suppress Vite WebSocket errors in console
const originalConsoleError = console.error;
console.error = function(...args) {
  if (args[0] && typeof args[0] === 'string' && (args[0].includes('WebSocket closed without opened') || args[0].includes('failed to connect to websocket'))) {
    return;
  }
  originalConsoleError.apply(console, args);
};

// Also suppress unhandled rejections for the same error
window.addEventListener('unhandledrejection', (event) => {
  if (event.reason && (event.reason.toString().includes('WebSocket closed without opened') || event.reason.toString().includes('failed to connect to websocket'))) {
    event.preventDefault();
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
