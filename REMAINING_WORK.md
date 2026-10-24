# Remaining Work - UAI Lab Examinations v7

Status as of 25 Oct 2026. All code, tests, HTTPS support and the agent .exe build script are done. 68 automated tests pass (12 programming languages, MySQL, PostgreSQL and SQLite labs, security rules, a 300-student concurrent load run).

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

## Changes in the 25 Oct 2026 hardening pass

* No hard-coded admin password any more: set `SUPER_ADMIN_PASSWORD` in `.env` (otherwise a random one is generated into the data folder).
* Agent blacklist extended (AI cheating tools, phone mirroring, more remote tools, recorders, WSL/regedit/mmc, VMs, emulators, IDEs, Office/PDF apps) and the agent now closes Chrome/Edge windows whose title names an AI chat, Q&A or code site.
* Kiosk launcher also blocks incognito/InPrivate, Chrome Gemini/AI mode and the Edge Copilot sidebar for the duration of the exam.
* Demo slot now requires the security agent; `REQUIRE_AGENT_DEFAULT=true` is explicit in `.env`.
* Background auto-start apps (OneDrive, Phone Link, PowerToys) are deliberately NOT blacklisted: killing them repeatedly would auto-lock innocent students (3 violation points per kill).
