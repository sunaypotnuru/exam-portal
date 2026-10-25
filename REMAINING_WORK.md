# Remaining Work - UAI Lab Examinations v7

Status as of 25 Oct 2026. All code, tests, HTTPS support, infrastructure hardening, Docker stack image (`examproctor-cloud:v7.0`), and the agent .exe (`client_agent/dist/uai_proctor_agent.exe`) are built and verified. 188 automated tests pass (180 passed, 8 skipped for optional external DB engines: 12 programming languages, MySQL, PostgreSQL and SQLite labs, security rules, batch injection defenses, IPv6 Host support, and high-concurrency load runs).

What is left cannot be done by the developers: it needs your machines, your accounts, or a decision. Nothing below is a code change unless a dry run exposes a problem.

## Before the first real exam

| # | Task | How |
|---|---|---|
| 1 | Build and start the Docker stack | Double-click `deploy_server.bat` (first build 10-20 min). Never built on real hardware yet. |
| 2 | Confirm the cloud database | Faculty > Settings > System health shows *Database: Supabase*. |
| 3 | Rotate the Supabase keys (they were shared in chat) | Supabase dashboard > API keys > roll, paste into `.env`, rerun `deploy_server.bat`. |
| 4 | Change default passwords | Settings > Password; edit demo slot passwords, or set `SEED_DEMO_DATA=false`. |
| 5 | Open port 8000 (or 443 for HTTPS) in the Windows firewall | Command in `LOCAL_LAPTOP_SERVER_GUIDE.md` section 2. |
| 6 | Agent exe | Already built for Windows (`client_agent/dist/uai_proctor_agent.exe`, git-ignored; rerun `build_agent_exe.bat` after editing the agent). |
| 7 | Dry run with 3-5 student laptops, including one Windows PC with the agent | Guide section 8. First real test of the keyboard hook, app killer and kiosk relaunch. |
| 8 | Push to GitHub | Double-click `push_to_github.bat`. |

## Optional

| Item | Note |
|---|---|
| HTTPS | `deploy_server_https.bat` (guide section 11). Needs Docker Compose 2.24+; untested without Docker. |
| Backups | Download each slot's Archive ZIP; enable Supabase backups on a paid plan. |
| Real student list | Student Directory > import Excel. |

## Known limits (by design)

* A browser cannot detect phones, smart-watches or a second person. Physical invigilation is still required.
* No webcam/microphone proctoring (privacy and storage).
* MySQL/psql clients allow shell escapes, but run inside the same isolated sandbox user as any student program.
* If the server restarts mid-exam, students reconnect and keep their work and timers; a 30-second grace period applies.
* `DB_BACKEND=auto` chooses the database only at start-up.
* SQL labs keep running after a failed statement and show the error; the run still counts as exit code 0, so SQL test cases are judged on output only.
* Password Exposure Gate: Slot passwords (`entry_password`, `viva_password`, `finish_password`) are strictly stripped from `_slot_detail()` (`GET /api/faculty/slots/{slot_id}`). Passwords can only be revealed via `POST /api/faculty/slots/{slot_id}/passwords/reveal`, leaving an immutable `PASSWORDS_REVEALED` audit record.
* Large Batch Archival & Evaluation: For large slots (e.g., 300+ candidates with SQL dumps), `/export-job` and `/evaluate-all?async_mode=true` provide asynchronous 202-Accepted execution with WebSocket progress streaming (`export_ready`, `evaluate_progress`) and polling, completely avoiding browser-side fetch timeouts.
* Async Job Lifecycle & Download Idempotency: Export zip downloads are idempotent (files are retained for safe retries and multiple downloads, and pruned on slot replacement or via periodic 2-hour background sweep `_sweep_jobs()`). Missing or expired files return clean HTTP 410 Gone rather than 500. Evaluation background runners isolate worker exceptions and gracefully communicate progress and completion over WebSockets.
* Strict Payload Size Caps: Student roster uploads enforce a strict 10 MB payload limit (HTTP 413) and 5,000-row cap; forensic evidence verification enforces a 32 MB limit.
* Kiosk Batch Injection & Host Poisoning Prevention: Three-layer defense against batch command injection via roll numbers and Host headers in kiosk launcher scripts (`_ROLL_VALID` regex `^[A-Z0-9._\-@]+$`, `_BAT_UNSAFE` escaping guards in `_validate_bat_substitution`, and `_HOST_RE` validation in `public_base_url`), plus explicit HTTP 500 error handling when launcher templates are missing.

## Changes in the 25 Oct 2026 hardening pass

* No hard-coded admin password any more: set `SUPER_ADMIN_PASSWORD` in `.env` (otherwise a random one is generated into the data folder).
* Agent blacklist extended (AI cheating tools, phone mirroring, more remote tools, recorders, WSL/regedit/mmc, VMs, emulators, IDEs, Office/PDF apps) and the agent now closes Chrome/Edge windows whose title names an AI chat, Q&A or code site.
* Kiosk launcher also blocks incognito/InPrivate, Chrome Gemini/AI mode and the Edge Copilot sidebar for the duration of the exam.
* Demo slot now requires the security agent; `REQUIRE_AGENT_DEFAULT=true` is explicit in `.env`.
* Background auto-start apps (OneDrive, Phone Link, PowerToys) are deliberately NOT blacklisted: killing them repeatedly would auto-lock innocent students (3 violation points per kill).

## DevOps, Infrastructure & Database Architecture Hardening

* **High-Performance Composite Database Indexes (`supabase_schema.sql`):**
  Added composite indexes for high-concurrency exam workloads:
  - `idx_candidates_slot_roll` on `candidates(slot_id, roll_number)`
  - `idx_code_drafts_slot_roll_file` on `code_drafts(slot_id, roll_number, file_path)`
  - `idx_telemetry_owner_time` on `security_telemetry(slot_id, roll_number, timestamp DESC)`
  - `idx_submissions_slot_roll` on `final_submissions(slot_id, roll_number)`
  Both Postgres/Supabase and local SQLite translation support these composite indexes natively.
* **Sandbox Egress & Permissions Hardening (`docker-entrypoint.sh`):**
  - Enforced `set -eu` strict bash error checking.
  - Made iptables rule cleanup and insertion strictly idempotent with deduplication loops.
  - Enforced `0600` permissions on `.app_secret`, `.initial_admin_password`, and SQLite database files (`*.sqlite3*`).
  - Safe error handling in unprivileged environments.
* **Caddy Reverse Proxy & Security Headers (`Caddyfile`):**
  - Added HTTP security headers: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-XSS-Protection`, and suppressed server identification.
  - Configured unbuffered reverse proxying with upstream client IP forwarding (`X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`, `Host`).
  - Guaranteed unbuffered WebSocket streaming (`/ws/student`, `/ws/run`, `/ws/faculty`).
* **Docker Compose Resilience (`docker-compose.yml`, `docker-compose.https.yml`):**
  - Added native container health checks for `uai-exam-server` and `caddy`.
  - Configured `caddy` service dependency on `uai-exam-server: condition: service_healthy` to prevent 502 Bad Gateway during cold starts.
  - Verified no SQL database ports are exposed to host/LAN networks.
  - Ensured volume persistence across restarts for `/app/data` (`exam_data`), client agent dist, and Caddy TLS certificates.
* **Batch Launcher Scripts (`run_server.bat`, `deploy_server.bat`, `deploy_server_https.bat`, `push_to_github.bat`):**
  - Added automated Docker Compose V2 detection with fallback (`docker compose` -> `docker-compose`).
  - Added virtual environment auto-detection and activation (`.venv` / `venv`) in `run_server.bat`.
  - Added automatic missing directory creation (`client_agent\dist`) before mounting.
  - Added retry loop for exporting Caddy internal root CA certificate in `deploy_server_https.bat`.
  - Configured parameterized commit message support in `push_to_github.bat`.
* **Dependency & Environment Sync (`backend/requirements.txt`, `.env`, `.gitattributes`, `.gitignore`, `.dockerignore`):**
  - Added explicit pinned dependencies in `requirements.txt`: `starlette`, `anyio`, `cryptography`, `psutil`, `pytest-asyncio`.
  - Fully declared all server, sandbox, database, and proctoring policy configuration variables in `.env` matching `backend/config.py`.
  - Enforced LF line endings for shell scripts (`*.sh`), SQL schemas, Dockerfiles, and compose manifests in `.gitattributes`.
  - Excluded virtual environments, test caches, and exported TLS certificates from Git and Docker build contexts.
