# UAI Lab Examinations v7 - Audit, Fixes and Project Guide

Oct 25, 2026

## Status

The code is finished and committed, but the system has not yet run on your own hardware: all 68 automated tests pass in a Linux test environment, while the Docker build and the Windows lab PCs are still untested.

Nothing is left for the developers to build. What remains must be done by you, because it needs your machines or accounts:

| # | Step | How |
| --- | --- | --- |
| 1 | Build and start the Docker stack | Double-click `deploy_server.bat` (first build 10-20 min) |
| 2 | Confirm the cloud database | Faculty > Settings > System health shows Database: Supabase |
| 3 | Rotate the Supabase keys (they were shared in chat) | Supabase dashboard, then update `.env`, rerun `deploy_server.bat` |
| 4 | Change default passwords | Faculty password, demo slot passwords, or set `SEED_DEMO_DATA=false` |
| 5 | Open port 8000 in the Windows firewall on the server laptop | Command in `LOCAL_LAPTOP_SERVER_GUIDE.md` |
| 6 | Dry run with 3-5 student laptops, including one Windows PC with the agent | Checklist in section 8 of the guide |
| 7 | Push to GitHub | Double-click `push_to_github.bat` |

One more step was added with the extras: run `build_agent_exe.bat` once on a Windows PC with Python, so student PCs need no Python. HTTPS (`deploy_server_https.bat`), the load test and the agent .exe build script are done; the optional items still open are backups (download each slot's Archive ZIP) and importing the real student list. Physical invigilation is still required; software cannot see phones or a second person.

## What the project is

UAI Lab Examinations is a web platform for running proctored programming lab exams at Universal AI University: students write and run code in a locked-down browser IDE, while faculty watch every student live and receive signed evidence afterwards.

**Student side.** A kiosk browser opens a Monaco editor (the VS Code engine) with a real terminal. Students log in with the Exam Lab ID, an entry password, their roll number and a personal password. Work autosaves every 4 seconds, and the timer is kept by the server, so reloading never resets it. Viva pauses need the viva password, and final submission needs the finish password.

**Faculty side.** A command center with a left navigation bar and Settings at the bottom. It shows every exam slot with subject, faculty in charge and live counts. Inside a slot: live monitor, candidates and sets, question papers, anomalies, submissions and results, similarity checking and activity. Anomalies arrive in real time over a WebSocket, and faculty can lock, unlock, message, add time or pause any student.

**Languages offered.** Python, C, C++, Java, JavaScript, TypeScript, Go, Rust, PHP, Ruby, R, Bash and SQL. SQL labs run on a private MySQL (MariaDB), PostgreSQL or SQLite database per student.

**How the pieces fit.**

| Part | Technology | Job |
| --- | --- | --- |
| Backend | FastAPI (Python) | API, WebSockets, timers, grading, sealing evidence |
| Database | Supabase (PostgREST), with an offline SQLite fallback | Slots, candidates, drafts, telemetry, submissions |
| Sandbox | Per-student Linux user, resource limits, egress firewall | Runs student code safely inside Docker |
| SQL engines | MariaDB 11 and PostgreSQL 16 containers | One private database per student |
| Frontend | React 19, Vite, Monaco, xterm | Student IDE and faculty portal |
| Windows agent | Python with ctypes | Keyboard hook, blocks banned apps, heartbeats |
| Kiosk launcher | `launch_exam_kiosk.bat` | Elevates, locks browser policies, starts the agent and the exam |

**Anti-malpractice layers.** The browser blocks shortcuts, tab and window switching, paste and DevTools, and detects multiple monitors. The Windows agent blocks Alt+Tab, the Windows key and screenshots, and kills about 150 prohibited apps. The server decides every event's severity and points, so a client cannot downgrade them, auto-locks at a threshold, and keeps an append-only log. At submission each student's work is sealed in an evidence file signed with HMAC-SHA256; any later change fails verification.

**Where things are.** Code lives in `C:\PROJECTS\Online_Exam_Deployment` with `backend/`, `frontend-react/`, `client_agent/` and `tests/`. `docker-compose.yml` starts three containers: the app, MySQL and PostgreSQL.

## Work done

The existing v6 project was upgraded in place (file names kept) rather than rewritten. The work fell into three rounds.

**Round 1: upgrade and audit.** Connected the new Supabase project (EXAM PORTAL) and updated `.env`. Audited every batch, Python and frontend file. Added multi-slot exams, server-authoritative timers, a severity catalogue with weighted strikes and auto-lock, real-time anomaly feed, evidence sealing, similarity checking, a per-student SQL lab on MariaDB and PostgreSQL, more languages, and the redesigned faculty portal (vertical navigation, Settings at bottom-left, slot list with subject and faculty in charge). Added a Docker Compose stack, an offline SQLite mode, deploy and push scripts, a laptop-server testing guide and a cleaned-up folder.

**Round 2: the 14-finding audit report.** All 14 were confirmed in the code and fixed:

| # | Problem | Fix |
| --- | --- | --- |
| 1.1 | C compile failed on old MinGW (`-std=c17`) | Probe the compiler and fall back to c11, gnu11, c99 |
| 1.2 | Java runtime not found on Windows (`java.exe`) | Look for the runtime next to `javac`, with `.exe` on Windows |
| 1.3 | Bash scripts failed with Windows paths | Pass a forward-slash relative path |
| 2.1 | Multiple-monitor alert fired every 3 seconds, piling up points and locking students | Report only when a second monitor first appears |
| 2.2 | Windows API calls truncated 64-bit pointers | Declared argument and return types for every call |
| 2.3 | Agent could not exit (keyboard thread stuck) | Post a quit message so the hook thread releases itself |
| 2.4 | Kiosk relaunch wiped the browser profile and the student's unsaved work | Wipe only before the first launch; keep session and draft backup in the kiosk profile |
| 3.1 | Concurrent events could lose violation points | Re-read the candidate fresh inside the lock |
| 3.2 | Duplicate-record errors returned 503 | New conflict error mapped to HTTP 409 |
| 3.3 | Rate limiter grew without bound | Drop expired keys |
| 3.4 | Enter in the terminal sent two newlines on Windows | Normalise CRLF before CR |
| 3.5 | SQL dump tools failed on Windows (fixed Linux PATH) | Use the machine's real PATH |

**Round 3: final review.** Removed the old project copy, reviewed your team's four commits, and tested every language and both SQL servers. This found and fixed the issues in the next two sections, plus a bug where a student could be marked "browser disconnected" (2 strike points) a fraction of a second after pressing Start, and a harmless error when a cancelled grading job finished.

**Round 4: the optional extras, now built.**

- **Load test.** 150 simultaneous student journeys finish in 18.6 s and 300 in 39.1 s, all sealed with correct violation counts. This used the offline SQLite database, so it excludes network latency and live WebSocket traffic; keep a 2x margin.
- **Agent as a single .exe.** `build_agent_exe.bat` builds `client_agent\dist\uai_proctor_agent.exe` once on any Windows PC with Python. The server serves it immediately (the folder is mounted, so no Docker rebuild), and the kiosk launcher downloads it first and falls back to Python only if it is missing, so student PCs need no Python.
- **HTTPS.** `deploy_server_https.bat` adds a Caddy front door with its own private certificate authority, exports `server_ca.crt`, and the launcher trusts that certificate automatically when the file sits next to it. Port 8000 is then limited to the server laptop, real client IPs come from the proxy, and the kiosk launcher is generated with an `https://` address.
- **Documentation.** `REMAINING_WORK.md` and the laptop-server guide (sections 11 to 13) were updated, and one bug in the launcher's line endings was fixed.

## Issues in the team's changes

Your team's three commits (`a863a78`, `132401b`, `707cc86`) fixed several real problems, but they also introduced or left behind three security gaps, one false-passing test and several report claims the code does not support. All have been corrected except the report itself, which is theirs to amend.

**Good changes kept:** C++ standard probing, SQLite error mapping and rollback, bulk-import chunking (200 per request), ZIP directory filtering, test-case entry-file fallback, Java public-class detection, the unique-ID exhaustion guard, Ctrl+D and Backspace handling in the terminal, web-preview path resolution, AltGr handling in the agent hook, and safer PowerShell elevation in the kiosk launcher.

**Problems found and what was done:**

| # | Issue | Severity | Fix |
| --- | --- | --- | --- |
| 1 | Symlink fix covered only a file that is itself a link. A student could link a folder to `/app/backend`, autosave `link/main.py`, and the root-run server would overwrite server code on the next run | Critical | Every write is checked to stay inside the student's workspace; folder links are removed; SQLite dump ignores links |
| 2 | Proxy headers (`X-Forwarded-For`) trusted by default, leftmost value. Any client could forge its IP to dodge rate limits and IP-change detection | High | Off by default (`TRUST_PROXY_HEADERS=false`); when on, only a private or loopback peer is trusted and the last hop is read |
| 3 | Agent-register rate limit keyed by IP plus roll number. Cycling roll numbers allowed unlimited guesses of the shared entry password | High | Added a per-IP ceiling (300 per 5 minutes or 25 times `LOGIN_RATE_LIMIT`), also on student login |
| 4 | The symlink test pointed at the wrong folder and swallowed the Windows permission error, so it passed while testing nothing | Medium | Test rewritten against the real workspace; added a folder-link escape test |
| 5 | Report claims a randomized `%TEMP%` kiosk profile; the launcher was not changed that way | Report accuracy | Documented here; profile stays at the fixed path |
| 6 | Report claims an AltGr fix in `useProctoring.js`; that file has no such change (the agent hook does) | Report accuracy | Documented here |
| 7 | Report says Supabase treats `*` as a literal; PostgREST already maps `*` to a wildcard | Report accuracy | Change is harmless and kept |
| 8 | Report certifies 500+ concurrent students; the only load test used 60 | Report accuracy | Not supported; certify only what was measured |
| 9 | Report lists C# and Kotlin runner tests; neither language is offered or tested | Report accuracy | Documented here |

A note on method: the team's report said "49 of 49 pass", yet its own symlink test failed on Linux. Tests that pass on one operating system only because an error is silently swallowed should be treated as untested.

## Verification

All 68 automated tests pass: 12 languages, MySQL and PostgreSQL labs, SQLite, security rules, evidence sealing, exports, and a 60-student concurrent exam. They ran on Linux with real MariaDB 11 and PostgreSQL 16 servers.

| Area | Tested | Result |
| --- | --- | --- |
| Languages | Python, C, C++, Java, JavaScript, TypeScript, Go, Rust, PHP, Ruby, R, Bash: input to output, exit code 3, compile error with diagnostics | Pass |
| SQL | MySQL (procedure, `DELIMITER`), PostgreSQL (function), SQLite: per-student isolation, error display, reset | Pass |
| Security | Sandbox isolation, forged-header rejection, folder-symlink escape, rate limiting, conflict mapping | Pass |
| Load | 60 students log in, start, autosave, run, send events and submit at once | Pass |
| Frontend | Production build | Builds without errors |

**Load at scale.** Students all logging in, starting, saving, running code, sending events and submitting at once: 60 students in 14 s, 150 in 18.6 s, 300 in 39.1 s (slowest single student under 7 s), on the offline database.

**Not tested, and why.** The Docker image build, the three-container stack and the HTTPS front door (no Docker access here). The Windows build of the agent .exe (a Linux build of the same script was verified). The Windows-only parts: keyboard hook, app killer, kiosk relaunch, MinGW compilers and Windows Java and Bash. The live Supabase connection (the test environment could not reach it; it was emulated with PostgREST). Real students on real Wi-Fi.

**Behaviour to know.** SQL labs keep running after a failed statement and show the error, but the run still counts as exit code 0, so SQL test cases are judged on output only. Because of these gaps, the dry run on real Windows PCs is the one step that cannot be skipped.

## Handover

**Run it.** Start Docker Desktop, then double-click `deploy_server.bat` in `C:\PROJECTS\Online_Exam_Deployment`. Students open `http://<server-ip>:8000/` and faculty open `/faculty`. `LOCAL_LAPTOP_SERVER_GUIDE.md` has the full laptop-server setup, firewall command, offline mode and a 12-step dry-run checklist.

**Test credentials (change before a real exam).** Faculty super admin `potnuru.sunay@universalai.in` with the password from `SUPER_ADMIN_PASSWORD` in `.env`. Demo exam `UAIEXAM-2026-CS101`, entry password `exam2026`, viva `viva2026`, finish `finish2026`, student `UAI05BT12500` with `exam2026`. Twenty test students `UAITEST001` to `UAITEST020` use `test1234` (import `testing/test_students.csv`).

**Run the tests.** `cd backend` then `python -m pytest ../tests -q`. For SQL engines set `MYSQL_HOST`, `MYSQL_ROOT_PASSWORD`, `POSTGRES_HOST`, `POSTGRES_USER` and `POSTGRES_PASSWORD`; without them those tests skip. Inside Docker: `docker exec -it uai-exam-server python -m pytest /app/tests -q`.

**Rules for the team going forward.**

- Anything the server does as root with student-controlled paths must check that the real path stays inside the student's workspace.
- Never trust client-supplied headers for identity or rate limits unless a proxy you control sets them.
- A test that catches and ignores an error proves nothing; skip explicitly instead.
- Report only what was measured. A 60-student test does not certify 500.
- Keep new tests in their own year and roll numbers so shared test state is not disturbed.

**Known limits.** No webcam or microphone proctoring by design. A browser cannot detect phones or a second person. If the server restarts mid-exam, students reconnect and keep their work and timers, with a 30-second grace period. `DB_BACKEND=auto` picks the database only at start-up, so start the server after the internet is up or use offline mode.
