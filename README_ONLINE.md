# UAI Lab Examinations (ExamProctor v7) — Setup & Operations Guide

Secure, multi-slot laboratory examination platform for Universal AI University.
Students write and run code in a browser IDE (kiosk mode); faculty create exam
slots, monitor every workstation live, and collect HMAC-sealed answer scripts.

```
┌─────────────── LAB PCs (Windows) ───────────────┐        ┌──────────────── EXAM SERVER (Docker) ────────────────┐
│ launch_exam_kiosk.bat (Administrator)           │        │ uai-exam-server  FastAPI + React + polyglot sandbox   │
│  ├─ proctor_agent.py  ── heartbeat/5 s ─────────┼──────▶ │   • REST + WebSockets (/ws/student, /ws/run,          │
│  └─ Chrome/Edge --kiosk ── HTTPS/WS ────────────┼──────▶ │     /ws/faculty)                                      │
└─────────────────────────────────────────────────┘        │   • per-student sandbox UID + egress firewall          │
┌──────── Faculty laptop ────────┐                         │ uai-exam-mysql    MariaDB 11.4 (MySQL-compatible)      │
│ http://SERVER:8000/faculty     │ ─── realtime WS ──────▶ │ uai-exam-postgres PostgreSQL 16                        │
└────────────────────────────────┘                         └───────────────┬──────────────────────────────────────┘
                                                                           │ service-role key (server side only)
                                                              Supabase (project "EXAM PORTAL") — all exam data
```

## 1. Start the server (Docker — recommended)

```powershell
cd Online_Exam_Deployment
docker compose down              # stop the old v6 container if it is running
docker rm -f uai-exam-server     # only if an older container with this name still exists
docker compose up -d --build     # builds the image and starts server + MySQL + PostgreSQL
docker compose logs -f uai-exam-server
```

* Student portal: `http://<server-ip>:8000/`
* Faculty portal: `http://<server-ip>:8000/faculty`
* API docs: `http://<server-ip>:8000/docs`

All settings live in **`.env`** (keep it private — it contains the Supabase
service key). `DB_BACKEND=auto` uses Supabase and falls back to a local SQLite
store only if Supabase is unreachable **at start-up** (never mid-exam).

The Supabase schema is in `supabase_schema.sql` and has already been applied to
the EXAM PORTAL project. Every table has Row-Level Security enabled with no
public policies, so the publishable/anon key cannot read anything.

### Windows without Docker (fallback)
Run `run_server.bat`. Python 3.10+ is required; SQL labs need MySQL/PostgreSQL
on `127.0.0.1`, otherwise use the SQLite dialect.

## 2. Default accounts (change after first login)

| Role | Login | Password |
|---|---|---|
| Super admin (faculty) | `potnuru.sunay@universalai.in` | the value of `SUPER_ADMIN_PASSWORD` in `.env` (from `.env`) |
| Demo slot | `UAIEXAM-2026-CS101`, entry `exam2026`, viva `viva2026`, finish `finish2026` | slot id `slot-default` |
| Demo student | `UAI05BT12500` | `exam2026` |

Set `SEED_DEMO_DATA=false` in `.env` to stop seeding the demo slot.

## 3. Running an exam

1. **Settings → Subjects / Student Directory**: add subjects, then import students
   (Excel template, CSV or paste).
2. **Exam Slots → Create exam slot**: subject, *faculty in charge* (required),
   year, duration, number of sets, entry/viva/finish passwords, allowed languages,
   SQL engine, security policy. Students of the target year are enrolled and
   distributed across the sets automatically.
3. **Question Papers**: edit each set's questions, starter files (optionally
   read-only) and auto-graded test cases (visible or hidden). Use *Dry-run tests*.
4. **Launch exam** → papers and passwords are frozen; announce the entry password.
5. Lab PCs: students run the kiosk launcher (downloaded from the login briefing
   screen, or the generic `launch_exam_kiosk.bat`), sign in, press *Begin*.
6. **Live Monitor**: every candidate card shows browser/agent presence, timer,
   violations; open a card for live code, code timeline, anomalies, device info,
   and actions (lock/unlock, viva pause, time ±, message, reset session,
   force submit, evaluate).
7. **Conclude exam** → every unsubmitted workspace is sealed automatically.
8. **Submissions & Results**: evaluate all (hidden tests), enter faculty marks,
   download evidence, Excel/CSV results, and the full archive ZIP (answer scripts
   by set, SQL database dumps, telemetry, audit log, similarity report).

## 4. Lab PC requirements

* Windows 10/11, Google Chrome or Microsoft Edge, Python 3 (for the agent).
* Run the launcher **as Administrator** (it asks for elevation). It closes
  prohibited apps, disables DevTools/printing via browser policy, starts the
  agent, opens an isolated kiosk profile, re-opens it if closed early, and
  restores everything after the exam.
* If the slot has *Require Windows security agent* enabled, students cannot
  start (and are blocked mid-exam) unless the agent is sending heartbeats.

## 5. Tests

```bash
cd backend
python -m pytest ../tests -q                       # 34 end-to-end tests (isolated SQLite)
STRESS_STUDENTS=100 python -m pytest ../tests/test_stress_concurrency.py -q -s
# inside the container:
docker exec -it uai-exam-server python -m pytest /app/tests -q
```

## 6. Files

| Path | Purpose |
|---|---|
| `backend/main.py` | FastAPI app: REST, WebSockets, background proctoring monitor, exports |
| `backend/exam_service.py` | Exam rules: slots, sessions, timers, telemetry catalogue, sealing, grading |
| `backend/database.py` | Data layer (Supabase PostgREST or SQLite, one active backend) |
| `backend/polyglot_sandbox.py` | Code execution (14 targets, pty terminal, per-student UID, limits) |
| `backend/sql_engines.py` | Per-student MySQL / PostgreSQL / SQLite databases, dumps |
| `backend/grading.py` | Test-case comparison and winnowing similarity |
| `backend/security.py` | Password hashing, signed tokens, rate limiting |
| `backend/events.py`, `main_state.py` | Real-time event hub, presence tracking |
| `backend/evidence_packager.py` | Dual-layer HMAC evidence containers |
| `client_agent/proctor_agent.py` | Windows OS watchdog agent |
| `launch_exam_kiosk.bat` | Kiosk launcher template (server fills in candidate details) |
| `frontend-react/` | React UI (student IDE + faculty command center) |
| `docker-compose.yml`, `Dockerfile`, `docker-entrypoint.sh` | Deployment |
| `supabase_schema.sql` | Database schema (Supabase / PostgreSQL; also used for SQLite) |
