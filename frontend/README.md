# UAI Lab Examinations — React Frontend

* `/` — Student Examination Kiosk IDE (`src/components/Student`)
* `/#/unlock` or `/unlock` — Workstation Self-Recovery Portal (database credential verification)
* `/#/faculty` — Faculty & Invigilator Command Center (`src/components/Faculty`)
* `/#/super-admin` — Super Admin Console (Settings, Branding, Faculty Designation & Roles)

## Key UI Enhancements
- **Theme Exclusivity**: High-contrast Light and Dark themes (Jellyfish theme removed).
- **Password Visibility**: Eye toggle on all student, faculty, and assistant login modals.
- **Concluded Action Banning**: Visual banned cursors and button locks on submitted candidates.
- **Non-Native Confirmations**: Modern modals for deletions with persistent "Don't show this again" preferences.

```bash
npm ci
npm run dev     # http://localhost:5173 (proxies /api and /ws to :8000)
npm run build   # outputs dist/ served by the FastAPI backend
```
Monaco editor and its web workers are bundled locally (no external CDN needed in offline exam network).
