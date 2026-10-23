import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';
import './index.css';
import App from './App.jsx';

// Bundle Monaco + its web workers locally (the exam network has no CDN access).
self.MonacoEnvironment = {
  // Language workers (json/css/html/ts) are bundled by monaco itself via new URL();
  // the core editor worker is provided explicitly so it is never inlined as a data: URL.
  getWorker() {
    return new EditorWorker();
  },
};
loader.config({ monaco });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
