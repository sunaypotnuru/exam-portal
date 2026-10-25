# UAI Lab Examinations v7 — Feature Manual

## Student portal (kiosk IDE)

| Area | What it does |
|---|---|
| Login | Exam Lab ID + entry password + roll number + personal password. Lab ID and roll are pre-filled when opened by the kiosk launcher. Rate-limited. |
| Briefing | Exam, subject, faculty in charge, set, duration, instructions, rules, security-agent status, personalised kiosk launcher download. |
| IDE | Monaco editor (VS Code engine) with per-file undo history, tabs, file create / rename / delete, read-only starter files, Error Lens diagnostics from the compiler, JellyFish theme, snippets. |
| Languages | Python 3, C, C++, Java, JavaScript, TypeScript, Go, Rust, PHP, Ruby, R, Bash, SQL. Faculty can restrict per slot. |
| Terminal | Real pseudo-terminal over WebSocket: `input()`, `scanf`, prompts without newline, Ctrl+C, resize. Compile errors become editor markers. |
| SQL labs | `.sql` files run on the student's **private** MySQL (MariaDB 11) / PostgreSQL 16 / SQLite database — procedures, triggers, `DELIMITER` supported. Programs get `EXAM_DB_*` env vars (e.g. Python + MySQL labs). "Reset my database" button. |
| Tests | Run the visible sample tests of the paper; hidden tests run only on the server. |
| HTML labs | Live sandboxed preview; linked `.css`/`.js` workspace files are inlined. |
| Autosave | Every 4 s + before each run, with a local backup of unsaved edits that is re-uploaded after a reload or network drop. |
| Timer | Kept by the server (start time, extra minutes, viva pauses). Reload never resets it. 30/10/5/1-minute voice warnings, auto-submit at the deadline. |
| Viva / submit | Viva pause/resume needs the slot's viva password; final submission needs the finish password (checked server-side together with sealing). |
| Messages | Invigilator messages pop up and are read aloud; history panel. |

## Anti-malpractice layers

**Browser:** fullscreen enforcement, tab/window switch, focus loss, blocked
browser shortcuts, DevTools shortcuts and docked-DevTools detection, multi-monitor
detection (`screen.isExtended`), paste/drag-drop blocking (copy/paste works only
inside the editor through a private clipboard), bulk-insert detection (large code
appearing at once), print, page close/reload, offline events, keystroke counting.

**Windows agent:** low-level keyboard hook (Alt+Tab, Win key, Alt+F4, Ctrl+Esc,
PrintScreen, Win+Shift+S, F12/Ctrl+Shift+I, Ctrl+V/X, Shift+Insert), kills ~150
prohibited apps (AI tools, IDEs, remote desktop, recorders, chat, other browsers,
VMs, debuggers), clipboard flush, foreground-application watch, multi-monitor,
Remote Desktop and virtual-machine detection, USB storage detection, voice alerts,
5-second heartbeats, exits and releases all hooks automatically after submission.

**Server:** single active session per candidate (a second login revokes the
first and raises CONCURRENT_LOGIN), IP and device-fingerprint change detection,
browser and agent heartbeat loss, actions attempted while locked, wrong
invigilator passwords, severity catalogue with weighted strike points decided by
the server (clients cannot downgrade), auto-lock at the slot threshold,
append-only telemetry (unlocking resets the counter but keeps the evidence),
audit log of every faculty action and login.

**Sandbox:** per-student Linux UID (students cannot read each other's files),
private workspace, CPU / memory / process / file-size / output limits, wall-clock
timeouts, no server secrets in the environment, egress firewall that only allows
the SQL lab servers.

## Faculty Command Center

* Vertical sidebar: Dashboard · Exam Slots · Live Anomalies · Student Directory ·
  Subjects · Audit Log, with **Settings at the bottom-left** above the signed-in user.
* **Exam Slots**: every slot shown as a card with subject code & name, exam title,
  Lab ID, **faculty in charge**, year, room, duration, enrolled / writing /
  submitted counts and anomalies; filter by status / year, search.
* **Slot page** tabs: Live Monitor, Candidates & Sets, Question Papers, Anomalies,
  Submissions & Results, Similarity, Activity.
* Real-time WebSocket feed: anomalies, presence, status changes and submissions
  update instantly; HIGH/CRITICAL alerts pop up on every page (optional beep).
* Candidate drawer: live code (refreshes every 5 s), code timeline slider, anomaly
  history, session & device details, and every control action.
* Results: auto-evaluation with hidden tests, faculty marks & remarks, evidence
  download, HMAC verification of any evidence file, CSV/Excel export, full archive
  ZIP, similarity (winnowing fingerprints with side-by-side diff).
* Settings: profile, password change (signs out other sessions), alert sound,
  faculty / invigilator accounts (roles: SUPER_ADMIN, FACULTY, INVIGILATOR),
  evidence verifier, system health (database, SQL engines, every toolchain).

## Evidence container

`final_exam_submission_<ROLL>.py` — human-readable sources (layer 1), base64 ZIP of
the workspace (layer 2), metadata JSON with per-file SHA-256, timing, violation
log and submit mode (layer 3), HMAC-SHA256 signature over everything. Any change
to the file fails verification.

## Credential Security Boundary & Access Governance

* **Slot Passwords (`entry_password`, `viva_password`, `finish_password`)**:
  - Strictly stripped from all student endpoints, public APIs, client telemetry, and slot list overviews (`/api/faculty/slots`).
  - Accessible only to authenticated faculty/admin users on the slot detail view and auditable via `POST /api/faculty/slots/{slot_id}/passwords/reveal` (recording `PASSWORDS_REVEALED` in `audit_log`).
  - Rotating slot clones automatically generate fresh random cryptographically secure secrets (`E...`, `V...`, `F...`) to prevent credential replay across examinations.
* **Server Secrets (`HMAC_SECRET_KEY`, `APP_SECRET_KEY`)**:
  - Stored strictly in local container/host files (`.runtime_hmac_secret`, `.runtime_app_secret`) with restricted permissions (`0o600`).
  - Never printed to standard output or docker logs; only the storage location is logged.
* **Agent Registration Rate-Limiting**:
  - Employs strict non-destructive inspection (`peek()`) on NAT IP addresses, charging rate-limit penalties only on invalid credentials (`agent_bad_ip|{ip}`) to guarantee high-density lab NAT environments are never blocked by single client typos.
* **Large Archive Exports**:
  - Asynchronously streamed from a secured disk temporary file using Starlette `FileResponse` and FastAPI background unlinking, preventing memory exhaustion and proxy client timeouts during full-batch archival.
