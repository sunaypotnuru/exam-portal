# UAI Lab Examinations — React Frontend

* `/` — Student Examination Kiosk IDE (`src/components/Student`)
* `/#/unlock` or `/unlock` — Workstation Self-Recovery Portal (database credential verification)
* `/#/faculty` — Faculty & Invigilator Command Center (`src/components/Faculty`)
* `/#/super-admin` — Super Admin Console (Settings, Branding, Faculty Designation & Roles)

## Key Features & UI Enhancements
- **TCS iON Style MCQ Candidate Experience**: 5-state question palette (🟢 Answered, 🔴 Not Answered, 🟣 Review Only, 🟣🟢 Answered & Marked for Review, ⚪ Not Visited), section navigation tabs with live progress, quick filter pills, real-time auto-saving, and clear choice capability.
- **Multi-Choice (MSQ) Zero-Friction Authoring**: Natural option checkboxes supporting single or multiple correct answers directly without mode toggles, accompanied by dynamic candidate badges.
- **Internal Choice & Best-N Evaluation**: Section `max_attempt` boundaries and question pairings ("OR" groups) with automatic top-N scoring.
- **Academic School & Department Selection**: Synchronized dropdown menu during exam slot creation populated directly from Super Admin governance (`Computer Science & Engineering`, `Information Technology`, `School of Design`, `Computer Science & AI`, etc.).
- **Offline Multi-Language IntelliSense Suite**: AST/regex symbol-aware completion, signature help, hover tooltips, client-side diagnostics/quick fixes, and formatting across 13 languages (`src/services/intellisense/`) gated cleanly by `allowCodeCompletion` (including Monaco built-in language workers).
- **Zero-Error Runtime Stability**: Pure state telemetry tracking with zero unhandled hook exceptions, clean `0`-warning `oxlint` compliance, white/high-contrast `ExamLogo` rendering on dark login/briefing cards, clean slot deletion without post-delete `404` polling, and resilient WebSocket reconnects.
- **Theme Exclusivity**: High-contrast Light and Dark themes (Jellyfish theme removed).
- **Password Visibility**: Eye toggle on all student, faculty, and assistant login modals.
- **Concluded Action Banning**: Visual banned cursors and button locks on submitted candidates.
- **Non-Native Confirmations**: Modern modals for deletions with persistent "Don't show this again" preferences.
- **Responsive Layout & Scaling**: Scaled student IDE (`zoom: 0.90`) and compact header layout preventing UI collisions on laptop screens.

```bash
npm ci
npm run dev     # http://localhost:5173 (proxies /api and /ws to :8080)
npm run build   # outputs dist/ served by the FastAPI backend
npm run lint    # fast oxlint verification (0 warnings, 0 errors)
```
Monaco editor and its web workers are bundled locally (no external CDN needed in offline exam network).
