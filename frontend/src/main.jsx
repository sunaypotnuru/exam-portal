import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';
import JsonWorker from 'monaco-editor/language/json/json.worker?worker';
import CssWorker from 'monaco-editor/language/css/css.worker?worker';
import HtmlWorker from 'monaco-editor/language/html/html.worker?worker';
import TsWorker from 'monaco-editor/language/typescript/ts.worker?worker';
import './index.css';
import App from './App.jsx';
import { BrandingProvider } from './context/BrandingContext.jsx';
import ErrorBoundary from './components/Common/ErrorBoundary.jsx';

// Polyfill crypto.randomUUID for insecure HTTP environments (e.g. LAN access http://<IP>:8000)
if (typeof window !== 'undefined') {
  if (!window.crypto) {
    window.crypto = {};
  }
  if (typeof window.crypto.randomUUID !== 'function') {
    window.crypto.randomUUID = function () {
      return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
        (+c ^ ((window.crypto?.getRandomValues ? window.crypto.getRandomValues(new Uint8Array(1))[0] : Math.floor(Math.random() * 256)) & (15 >> (+c / 4)))).toString(16)
      );
    };
  }
}

// Initialize default theme: Daylight White ('light')
let initialTheme = 'light';
try {
  if (typeof window !== 'undefined') {
    initialTheme = localStorage.getItem('uai_theme') || 'light';
  }
} catch {
  initialTheme = 'light';
}
if (typeof document !== 'undefined') {
  document.body.classList.remove('theme-dark', 'theme-light', 'theme-contrast');
  document.body.classList.add(`theme-${initialTheme}`);
  document.documentElement.setAttribute('data-theme', initialTheme);
}

// Bundle Monaco + its web workers locally (the exam network has no CDN access).
self.MonacoEnvironment = {
  getWorker(_, label) {
    if (label === 'json') return new JsonWorker();
    if (label === 'css' || label === 'scss' || label === 'less') return new CssWorker();
    if (label === 'html' || label === 'handlebars' || label === 'razor') return new HtmlWorker();
    if (label === 'typescript' || label === 'javascript') return new TsWorker();
    return new EditorWorker();
  },
};
loader.config({ monaco });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <BrandingProvider>
        <App />
      </BrandingProvider>
    </ErrorBoundary>
  </StrictMode>,
);
