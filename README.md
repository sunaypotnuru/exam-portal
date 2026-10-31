# UAI Lab Examinations (ExamProctor v7.1) — Master Guide & Operations Manual

Secure, high-integrity laboratory examination and proctoring platform developed for Universal AI University. Students write, debug, and run code in a locked-down browser IDE with live terminal and sandbox; faculty create exam slots, monitor student workstations in real time, and collect cryptographically sealed (HMAC-SHA256) answer scripts.

---

## 1. System Architecture

```
┌───────────────── LAB WORKSTATIONS (Windows 10/11) ─────────────────┐
│ UAI_Exam_Kiosk_<roll>.bat / .zip (Run as Administrator)             │
│  ├─ uai_proctor_agent.exe  ── Heartbeat / 5s ─────────────────────┼─────┐
│  │   • 64-bit low-level keyboard hook (blocks Alt+Tab, Win, F1-12)  │     │
│  │   • Process watchdog (terminates 150+ unauthorized apps)         │     │
│  │   • Foreground lock enforcer & volume locked at 100%             │     │
│  └─ Chrome / Edge --kiosk ── WebSockets / HTTPS ────────────────────┼──┐  │
└─────────────────────────────────────────────────────────────────────┘  │  │
                                                                         │  │
┌────────────── FACULTY LAPTOP / COMMAND CENTER ─────────────┐          │  │
│ http://<server-ip>:8000/faculty (or https://<server-ip>/)  │ ───WS───▶ │  │
│  • Real-time candidate grid, live telemetry, screen alerts │          │  │
│  • Remote lock/unlock, extra time, viva pauses, broadcast  │          │  │
└────────────────────────────────────────────────────────────┘          │  │
                                                                        ▼  ▼
┌──────────────────────── EXAM SERVER (Docker / Localhost) ─────────────────────────┐
│ uai-exam-caddy     Caddy 2 Reverse Proxy (HTTPS / WSS, ports 80 & 443)            │
│ uai-exam-server    FastAPI + React 19 + Polyglot Sandbox (port 8000 internal)     │
│   • Polyglot Sandbox (Python, C, C++, Java, JS, TS, Go, Rust, PHP, Ruby, R, Bash) │
│   • Per-student isolated Linux UIDs (200000+) + network egress firewall          │
│ uai-exam-mysql     MariaDB 11.4 (MySQL-compatible, private student databases)     │
│ uai-exam-postgres  PostgreSQL 16 (Private student databases)                      │
│                                                                                   │
│ Persistent Data & Dual Backends:                                                  │
│   • Primary: Supabase (PostgREST over HTTPS, service-role key)                    │
│   • Offline Fallback: Local SQLite database with WAL mode & RLock synchronization │
└───────────────────────────────────────────────────────────────────────────────────┘
```

---

### Supported student devices (v7.3)

| OS | Launcher | Agent | Notes |
|---|---|---|---|
| Windows 10/11 | `.bat` / `.zip` | native `.exe` | full enforcement |
| macOS 12+ | `.command` / `.zip` | Python 3.8+ | needs Accessibility + Input Monitoring permission |
| Linux (X11 / Wayland) | `.sh` / `.zip` | Python 3.8+ | needs `sudo`; focus lock on X11 only |
| Tablet / phone / Chromebook | — | none | browser-only, only if the slot does not require the agent |

Details, limits, the hardware test checklist and troubleshooting: **[CROSS_PLATFORM_SUPPORT.md](CROSS_PLATFORM_SUPPORT.md)**.
macOS/Linux server hosts use `deploy_server.sh` / `run_server.sh` / `stop_server.sh`.

---

## 2. Server Deployment Options

### Option A: Local Docker Deployment (HTTP on Port 8000) — Standard Lab
Best for closed computer labs where server and students are on a private router/switch.

1. Install **Docker Desktop** on the server laptop and ensure the engine is running.
2. In the project folder, double-click **`deploy_server.bat`** (or run `docker compose up -d --build`).
3. URLs:
   - **Student Portal**: `http://<server-ip>:8000/`
   - **Faculty Command Center**: `http://<server-ip>:8000/faculty`
   - **Health Status**: `http://<server-ip>:8000/api/health`

### Option B: Production HTTPS Deployment (Ports 443 & 80 with Caddy) — Campus-Wide
Recommended whenever students connect over shared campus Wi-Fi.

1. Double-click **`deploy_server_https.bat`** and enter the server's LAN IP (e.g. `192.168.1.25`).
2. The script boots FastAPI, MySQL, PostgreSQL, and **Caddy** (which automatically provisions internal TLS).
3. The script exports `server_ca.crt`.
4. URLs:
   - **Student Portal**: `https://<server-ip>/`
   - **Faculty Command Center**: `https://<server-ip>/faculty`

### Option C: Bare-Metal Windows Run (No Docker)
1. Ensure Python 3.10+ and Node.js are installed on the server laptop.
2. Double-click **`run_server.bat`** (automatically activates virtualenv, checks dependencies, and launches the server).

---

## 3. Windows Firewall Configuration (Crucial)

To allow student laptops on the Wi-Fi/LAN to reach the exam server, open the appropriate ports in Windows Firewall as **Administrator**:

### For Plain HTTP (`deploy_server.bat` or `run_server.bat`):
```powershell
netsh advfirewall firewall add rule name="UAI Exam Server HTTP 8000" dir=in action=allow protocol=TCP localport=8000
```

### For HTTPS (`deploy_server_https.bat` with Caddy):
In HTTPS mode, FastAPI's port 8000 is bound **internally** to `127.0.0.1`. Students connect to **port 443** (HTTPS) and **port 80** (HTTP redirect). You **must** open ports 443 and 80 instead of 8000:
```powershell
netsh advfirewall firewall add rule name="UAI Exam Server HTTPS 443" dir=in action=allow protocol=TCP localport=443
netsh advfirewall firewall add rule name="UAI Exam Server HTTP 80" dir=in action=allow protocol=TCP localport=80
```

---

## 4. Antivirus & McAfee Resolution Guide

### Why McAfee / Antivirus Flags the Kiosk Launcher
- **Unsigned Batch / Executable Scripts**: Antivirus heuristic engines (McAfee Real-Time Scanning, McAfee WebAdvisor, Windows SmartScreen) treat downloaded `.bat` files over the network as suspicious.
- **Privileged System Operations**: `launch_exam_kiosk.bat` elevates to Administrator, disables Task Manager registry keys (`DisableTaskMgr`), mutes volume controls, and terminates unauthorized processes—actions designed for exam lockdown, but triggering heuristic alarms.

### How to Resolve It on Student Laptops

1. **Use the Download .zip Option (Recommended)**:
   - On the student briefing page, click **Download .zip (Recommended)** instead of the bare `.bat`.
   - Browsers and McAfee WebAdvisor allow `.zip` downloads without blocking.
   - Extract the `.zip` archive to a folder (Desktop or Downloads).

2. **Unblock Downloaded Files in Windows**:
   - Right-click `UAI_Exam_Kiosk_<roll>.bat` (or the extracted folder) $\rightarrow$ **Properties** $\rightarrow$ Check **Unblock** at the bottom $\rightarrow$ Click **OK**.
   - Or in PowerShell:
     ```powershell
     Unblock-File -Path .\UAI_Exam_Kiosk_*.bat
     ```

3. **McAfee Whitelisting**:
   - If McAfee Real-Time Scanner displays a popup: Select **"Allow this file"** or **"Trust program"**.
   - Or in McAfee Security Center: Go to **Settings / Navigation** $\rightarrow$ **Real-Time Scanning** $\rightarrow$ **Excluded Files** $\rightarrow$ Add `UAI_Exam_Kiosk.bat` or exclude the exam working folder `C:\ProgramData\UAIExam`.

4. **Windows SmartScreen**:
   - If Windows shows *"Windows protected your PC"*: Click **"More info"** $\rightarrow$ Click **"Run anyway"**.

---

## 5. Supported Programming Languages Matrix

The platform includes verified support across **14 execution targets** with per-slot language restriction:

| Language | Extension | Compiler / Interpreter | Standard Probed | Status |
|---|---|---|---|---|
| **Python** | `.py` | Python 3.10+ / 3.12 | `-u` unbuffered | ✅ Fully Verified |
| **C** | `.c` | GCC / MinGW | `-std=c17` $\rightarrow$ `c11` $\rightarrow$ `c99` | ✅ Fully Verified |
| **C++** | `.cpp`, `.cc` | G++ / MinGW | `-std=c++20` $\rightarrow$ `c++17` $\rightarrow$ `c++14` | ✅ Fully Verified |
| **Java** | `.java` | OpenJDK 17/21/25 | Public class regex detection | ✅ Fully Verified |
| **JavaScript** | `.js` | Node.js LTS | CommonJS runtime | ✅ Fully Verified |
| **TypeScript** | `.ts` | TSC 5 + Node.js | `--target es2020` | ✅ Fully Verified |
| **Go** | `.go` | Go 1.22+ | Native compile & run | ✅ Fully Verified |
| **Rust** | `.rs` | Rustc 1.75+ | Native binary compile | ✅ Fully Verified |
| **SQL (MySQL)** | `.sql` | MariaDB 11.4 Client | Private student database | ✅ Fully Verified |
| **SQL (Postgres)** | `.sql` | PostgreSQL 16 Client | Private student database | ✅ Fully Verified |
| **SQL (SQLite)** | `.sql` | SQLite 3 | In-memory / file sandbox | ✅ Fully Verified |
| **Bash / Shell** | `.sh` | Bash / Git Bash | Relative POSIX path isolation | ✅ Fully Verified |
| **PHP** | `.php` | PHP 8.2 CLI | CLI execution | ✅ Verified in Docker |
| **Ruby** | `.rb` | Ruby 3.1+ | CLI execution | ✅ Verified in Docker |
| **R** | `.r` | R-base-core | Non-interactive execution | ✅ Verified in Docker |

*Note: On Windows host development machines without optional compilers (e.g. R, Ruby, PHP), non-installed targets are cleanly skipped during local testing and are 100% available inside Docker.*

---

## 6. Default Credentials

> **Change all passwords before conducting live examinations.**

| Account | Username / Email | Default Password | Location to Change |
|---|---|---|---|
| **Super Admin** | `potnuru.sunay@universalai.in` | Value in `SUPER_ADMIN_PASSWORD` in `.env` (or `data/.initial_admin_password` if unset) | `.env` or Faculty Settings $\rightarrow$ Password |
| **Demo Slot** | Lab ID: `UAIEXAM-2026-CS101` | Entry: `exam2026`<br>Viva: `viva2026`<br>Finish: `finish2026` | Edit Slot in Faculty Portal |
| **Demo Student** | Roll: `UAI05BT12500` | Password: `exam2026` | Academic Students in Faculty Portal |

---

## 7. Running Automated Test Suites

```powershell
# Run the complete test suite (225 automated unit, integration, and security tests)
python -m pytest tests/ -q

# Run inside Docker container (recommended production verification: 225 passed in ~59s)
docker exec uai-exam-server pytest /app/tests -q

# Run high-concurrency stress test (120 simultaneous student journeys with sandbox compilation & submission)
docker exec -e STRESS_STUDENTS=120 -e STRESS_WORKERS=60 uai-exam-server pytest /app/tests/test_stress_concurrency.py -s -v
```

---

## 8. Interactive Features & Security Hardening

### Student IDE Ergonomic Layout & Controls
- **Clean Header Navigation:** Streamlined top bar focused on key metrics: Exam ID, Question Set, Timer, Run Code (`Play`), HTML Preview (`Globe`), Theme Switcher (`Sun`/`Moon`), Format Code (`Sparkles`), Fullscreen, and User Profile badge.
- **Ergonomic Bottom Status Bar (`.ide-status`):**
  - *Left:* Real-time server connection indicator, Quick Save (`Ctrl+S`) with instantaneous status feedback, Shortcuts modal button, and Proctor Agent watchdog status.
  - *Center:* Violation counter with dynamic severity color coding, editor font size zoom controls (`A-` / `{size}px` / `A+`), and active programming language indicator.
  - *Right:* Faculty in Charge display, amber **Pause for Viva** button (requires assistant password), and emerald **Submit Exam** button.

### Light & Dark Theme Support
- Dynamic theme switcher in the IDE header allows students to toggle between Light and Dark mode.
- Preferences persist in `localStorage` across reloads.
- Monaco Editor automatically synchronizes between `jellyfish` (Dark) and official `vs` (Light) syntax highlighting.
- High-contrast error lens, diff markers, and status indicators tuned for lab monitors.

### Headless Graph Generation & Automatic Preview
- Python data visualization code (`matplotlib`, `seaborn`) is automatically captured headlessly.
- When `plt.show()` or `plt.savefig()` is executed, the figure is converted to an artifact and immediately opened in the central workspace with zoom, pan, reset, and PNG export controls.

### Sandboxed Live HTML/CSS Split Preview
- Students writing frontend web applications can open the live preview pane (`WebviewPreview`) in a split-screen layout.
- Provides device viewports (Responsive Full, Laptop 1366×768 Chrome, Desktop, Tablet, Mobile) with automatic aspect ratio scaling.
- Preview iframe enforces strict CSP (`default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; form-action 'none'`) preventing external requests or frame tampering.
- Container and iframe styling automatically synchronize with the chosen application theme.

### Workstation Lockdown & Zero-Trace Cleanup
- Windows proctor agent (`uai_proctor_agent.exe`) suppresses system hotkeys (`Alt+Tab`, `Win`, `Ctrl+Esc`, `Ctrl+Shift+Esc`, task switching).
- Process scanner blocks external browsers, AI assistants (ChatGPT, Gemini), and file managers.
- Upon exam submission or logout, all temporary browser profiles, cached session tokens, and local draft records are permanently purged from the student workstation.

---

## 9. Comprehensive Visual Documentation

The system includes a fully verified, categorized visual archive under `screenshots/`:

- **Student Portal (`screenshots/student/`):** 10 screenshots capturing Student Login, Pre-Exam Briefing, IDE Dark Mode Workspace, IDE Light Mode Theme, Matplotlib Auto-Preview, HTML Live Sandbox Preview, Question Paper Drawer, Database Scratchpad Console, Keyboard Shortcuts Modal, and Cryptographically Sealed Submission Certificate.
- **Faculty Portal (`screenshots/faculty/`):** 13 screenshots capturing Dashboard, Slots Directory, Create Slot Modal, Slot Overview, Paper Editor, Candidates Management, Live Monitor, Results & Grading, Students Directory, Subjects Directory, Profile Settings, Role-Based Access Restrictions, and Password Security.
- **Invigilator Portal (`screenshots/invigilator/`):** 13 screenshots capturing Dashboard, Read-Only Slots, Slot Overview, Live Workstation Monitor, Candidate Inspection Drawer, Read-Only Papers, Read-Only Candidates, Read-Only Results, Student Directory, Subject Directory, and Profile Settings.
- **Admin Portal (`screenshots/admin/`):** 44 screenshots capturing Full Dashboard Overview, Filtered Slots (All, Live, Draft, Completed), Multi-Tab Create Slot Modal (Basic, Security, Languages), Password Reveal Controls, Workstation Grid Monitor, Candidate Management & Roster Import Modals, Deep Candidate Inspection Drawers (Overview, Draft Files, Timeline, Keystroke Telemetry), Paper Editors for Sets A–D, Test Cases Management, Slot Anomalies, Results & Grading, Global Anomalies Radar, Cross-Candidate Similarity Matrix, Live Activity Audit Stream, Two-Step Slot Deletion with Cryptographic Archive Export, Master Student & Subject Directories, and Complete Settings Tabs (Profile, Password, Alerts, Faculty Access Control, Evidence Verifier, System Health, and Global Audit Trail).
