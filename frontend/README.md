# UAI Lab Examinations — React Frontend

Single-page Vite + React application bundled locally with Monaco Editor, xterm.js, and Lucide icons (zero external CDN requirements on exam LANs).

## Application Routes

- `/` — Student Examination Portal (`src/components/Student`): login, device/platform kiosk bundle downloads, pre-exam briefing, live Coding/SQL IDE (`StudentView.jsx`), and TCS iON-style MCQ/MSQ view (`StudentMCQView.jsx`).
- `/unlock` (or `/#/unlock`) — Workstation Self-Recovery Portal (`UnlockPortal.jsx`): authenticates student UUID/Roll Number, email, and password against the backend to serve recovery scripts.
- `/faculty` (or `/#/faculty`) — Faculty, Invigilator & Super Admin Command Center (`src/components/Faculty`): slot creation and lifecycle management, live webcam/anomaly monitoring (`MonitorTab.jsx`), paper & MCQ authoring (`PapersTab.jsx`), similarity analysis, CSV/XLSX exports, and `SUPER_ADMIN`-gated settings/governance (`SettingsPage.jsx`).

## Key Implemented Capabilities

- **Desktop-Only Enforcement**: Mobile phones and tablets are blocked in the UI alongside HTTP/WebSocket enforcement on the backend.
- **Offline Multi-Language IntelliSense**: Local completion, hover, signatures, diagnostics, and formatting across 13 languages (`src/services/intellisense/`), dynamically gated by `allow_code_completion` (including Monaco built-in language workers).
- **Live Proctoring & Webcam Pipeline**: Fullscreen, focus, DevTools trap, multi-monitor (`screen.isExtended`), clipboard burst telemetry (`useProctoring.js`), and automatic webcam blackout/face/voice activity snapshots (`WebcamCapture.jsx`).
- **Role-Scoped Faculty Controls**: Matches backend `SUPER_ADMIN`, slot-owner `FACULTY`, assigned non-owner `FACULTY`, and `INVIGILATOR` permissions across Settings, Slots, Candidates, Papers, Results, and Candidate Drawer views.
- **Resilient Error Recovery**: Top-level `ErrorBoundary`, `lazyRetry` dynamic chunk loading, high-contrast Light/Dark themes, and WebSocket auto-reconnect (`useStudentSocket.js`, `useFacultySocket.js`).

## Development & Verification

```bash
cd frontend
npm ci --legacy-peer-deps   # or: npm install
npm run dev                  # Vite dev server
npm run lint                 # Run oxlint across src/
npm run build                # Build production bundle into frontend/dist/
```
