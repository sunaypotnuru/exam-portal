# Remaining Work — UAI Lab Examinations v7

Status as of 23 Oct 2026. Every code change requested is implemented and tested in an isolated environment (34 automated end-to-end tests, browser tests of both portals). The items below need **your machines, your accounts or a decision**.

## A. Must do before the first real exam

| # | Task | Who | How |
|---|---|---|---|
| 1 | Build and start the Docker stack on the server laptop (never built on real hardware yet) | You (2 min + build time) | Double-click `deploy_server.bat` |
| 2 | Push the code to GitHub (`sunaypotnuru/exam-portal`) — already committed locally | You | Double-click `push_to_github.bat` (uses your Git login) |
| 3 | Confirm the live Supabase connection (schema already applied to EXAM PORTAL) | You | After step 1: Faculty → Settings → System health shows *Database: Supabase* |
| 4 | **Rotate the Supabase keys** (they were shared in chat) and update `.env` | You | Supabase dashboard → Project Settings → API keys → roll the service-role/secret key → paste into `.env` → rerun `deploy_server.bat` |
| 5 | Change the default passwords (super admin `lonely749268`, demo slot passwords) or set `SEED_DEMO_DATA=false` | You | Settings → Password; edit/delete the demo slot |
| 6 | Dry run with 3–5 student laptops | You + 1 colleague | `LOCAL_LAPTOP_SERVER_GUIDE.md` section 8 |
| 7 | Test the Windows security agent on a real lab PC (keyboard hook, app killer, kiosk relaunch, policy restore) — its Windows-only parts could not be executed in the cloud test environment | You | Guide section 8, step 12 |

## B. Recommended (not blocking)

| # | Item | Notes |
|---|---|---|
| 8 | Full-scale load test (100+ students) on the actual server hardware | 60 simultaneous students passed in testing; repeat with `STRESS_STUDENTS=100` inside the container |
| 9 | Package the agent as a single `.exe` (PyInstaller) so lab PCs don't need Python | Currently requires Python 3 on lab PCs |
| 10 | HTTPS for deployments beyond a closed LAN (reverse proxy such as Caddy/Nginx with a certificate) | HTTP is acceptable on an isolated exam LAN |
| 11 | Backup routine: download each slot's *Archive ZIP*; enable Supabase backups / PITR on a paid plan | Free tier has limited storage; code snapshots grow with each exam |
| 12 | Import the real student directory and subject list | Student Directory → Excel template |

## C. Known limitations (by design / outside software control)

* A browser cannot detect phones, smart-watches or a second person in the room. Physical invigilation is still required (the agent and browser detect everything that happens on the PC itself).
* No webcam/microphone proctoring. This is intentional for in-person labs (privacy and storage).
* The MySQL/psql command-line clients allow shell escapes (`system`, `\!`). These run inside the same isolated sandbox user as any student program, so they gain no extra access.
* If the server laptop restarts mid-exam, students reconnect automatically and their work and timers are preserved. Live presence restarts and a 30-second grace period applies.
* `DB_BACKEND=auto` chooses the database only at start-up. Start the server once the internet is up, or use offline (SQLite) mode.
