# ExamProctor v1

> **High-Security, Cross-Platform BYOD Laboratory, SQL, and MCQ Examination Platform**  
> Built specifically for **Windows 10/11**, **macOS 12–26 (Intel & Apple Silicon M1–M4, `universal2`)**, and **Linux (X11 / Wayland)** laptops. Smartphones and tablets are blocked at the portal, API, and WebSocket layers.

---

## 1. Project Overview

**UAI ExamProctor** is a Bring-Your-Own-Device (BYOD) university examination platform designed for proctored programming, database, and objective assessments. It combines an isolated multi-language execution backend, native workstation lockdown agents for all three desktop operating systems, live invigilator telemetry, and automated reversible workstation restoration.

### Core Capabilities

- **Polyglot Coding & Live Web Sandbox**:
  - Server-side isolated execution across **13 languages** (`python`, `c`, `cpp`, `java`, `javascript`, `typescript`, `go`, `rust`, `php`, `ruby`, `r`, `bash`, and `sql`) under dynamically allocated unprivileged POSIX UIDs (`200000+`), `RLIMIT_*` resource caps, and per-UID `iptables` egress filtering.
  - Client-side live preview support for **React JSX**, **HTML**, and **CSS**.
- **Multi-Engine SQL Laboratory**:
  - Provisioned **SQLite**, **MySQL / MariaDB**, and **PostgreSQL** sandboxes per candidate with schema introspection, reset controls, tabular query output, and visualizers.
- **Monaco IDE, Live Interactive Terminal & Toggleable Offline IntelliSense**:
  - Bundled Monaco Editor with zero external CDN dependencies and custom AST/symbol-aware IntelliSense across 13 languages (`allow_code_completion` toggleable per exam slot, including Monaco built-in language workers).
  - Full `xterm.js` PTY WebSocket execution terminal (`/ws/run` for students, `/ws/faculty/run` for faculty authoring and candidate viva runs) supporting live interactive `cin` / `scanf` / `input()` streams and real-time compiler/runtime diagnostics alongside batch test-case dry runs.
- **Enterprise MCQ / MSQ Examination Engine**:
  - Single master set (`SET_A`) authoring with automatic multi-set derivation (`SET_B`–`SET_H`), question and option shuffling with dynamic answer re-keying, multi-choice (MSQ) partial credit, section `max_attempt` limits, optional "OR" choice groups, Best-N scoring, and a 5-state question palette UI.
- **Cross-Platform Native Kiosk & Security Watchdogs**:
  - **Windows** (`exam_proctor_agent.exe` — 64-bit PyInstaller PE binary): Win32 `WH_KEYBOARD_LL` & `WH_MOUSE_LL` hooks, isolated desktop & `explorer.exe` shell suspension, secondary monitor blankers, Bluetooth radio & audio endpoint PnP disabling (chassis speakers forced unmuted at 100%), Precision/ELAN/Synaptics/ALPS/ASUS multi-finger gesture suppression, VM & remote desktop blocking, and registry/workstation snapshot restoration (`RESTORE_STUDENT_LAPTOP.bat`, `unlock.ps1`).
  - **macOS** (`proctor_agent_posix.py` / `exam_proctor_agent_macos` universal2 `arm64`+`x86_64` + `launch_exam_kiosk.sh` / `.command`): Quartz `kCGHIDEventTap` shortcut & trackpad-swipe interception (`Cmd+Tab`, `Cmd+Space`, `Cmd+H/M/W`, Mission Control, hardware media/Fn/Globe keys, Sequoia `WindowManager` tiling, notched top-edge pointer clamping), `HIServices` / SkyLight foreground snapback + `AXUIElement` extra-window/unminimize cleanup, CoreGraphics visible overlay checks, Dock/trackpad/hotkey snapshot locking, `IOBluetooth` radio/audio enforcement, CoreAudio volume lock, `caffeinate -dims` sleep prevention, Chrome `--app=... --start-fullscreen --test-type` + `/Library/Managed Preferences/` Chrome/Edge policies (preserving external MDM baselines), 3-warning `say` TTS -> 4th-strike `MAC_SWITCH_LIMIT_LOCK` (with 0-pt blocked-shortcut/gesture toasts), VM & remote session detection, and automatic 1:1 restoration on exit (`restore_workstation.sh`).
  - **Linux** (`proctor_agent_posix.py` / `exam_proctor_agent_linux` + `launch_exam_kiosk.sh`): Linux `evdev` `EVIOCGRAB` + `uinput` virtual keyboard filtering, `xdotool`/`wmctrl` X11 active-window enforcement, PulseAudio/PipeWire/ALSA chassis speaker routing, GNOME/KDE/libinput 3/4-finger workspace gesture blocking (keeping 2-finger scrolling active), DRM secondary monitor detection, managed Chromium/Chrome JSON policies, VM & VNC/XRDP/X11-forwarding blocking, and cleanup via `restore_workstation.sh`.
- **Webcam, Audio & Browser Anti-Malpractice**:
  - Periodic webcam baseline and anomaly snapshots (absence, multiple faces, head deviation, lens blackout, camera block detection), virtual camera/audio device detection, Web Audio voice-activity monitoring, fullscreen/focus/DevTools traps, clipboard burst telemetry, and automated weighted workstation locking with spoken hall announcements.
- **Security, Integrity & Role Governance**:
  - **Three-Tier RBAC**: `SUPER_ADMIN` (global settings, academic structure, branding, user management, global audit logs, system health), `FACULTY` (slot owners manage their own exams/papers/candidates/marks and issue slot-only temporary student passwords during live exams without modifying Admin directory accounts; non-owner faculty assigned as invigilators have read/monitor-only access), and `INVIGILATOR` (live monitoring, warnings, incidents, locking/unlocking, time extensions on assigned slots only).
  - **Tamper-Proof Evidence & Resilience**: HMAC-SHA256 signed submission evidence packages (`/api/faculty/verify-evidence`), post-submission permanent lockout, multi-layer rate limiting and account lockouts (`login_limiter`, `ip_limiter`, `slot_limiter`, `_override_lockout`, `_unlock_verify_lockout`), Supabase cloud persistence with local SQLite resilience, and database-verified workstation self-recovery at `/unlock`.

---

## 2. Key Differences vs. Traditional Exam Browsers

| Capability | Traditional Exam Browsers (e.g., SEB / Proctoring Extensions) | ExamProctor v1 |
| :--- | :--- | :--- |
| **Coding & ML/DL Workloads** | Typically web-only forms or external un-isolated links without local compiler/GPU sandboxes | Integrated polyglot compiler/runtime sandbox (13 languages + optional NVIDIA GPU container mode), live terminal, and React/HTML preview |
| **SQL Practical Exams** | Static text answers or screenshots | Live per-student SQLite, MySQL/MariaDB, and PostgreSQL lab instances with schema reset and automated SQL test evaluation |
| **Audio & Bluetooth Evasion Defense** | Browser cannot stop headphones or Bluetooth earbuds at the OS driver level | Hardware-level Windows PnP Bluetooth/headphone disabling + Linux/macOS speaker steering with chassis speaker lock for hall announcements |
| **Trackpad Multi-Finger Bypass** | OS 3/4-finger swipe gestures and shell switchers often escape kiosk windows | Coordinated kernel/driver key + mouse hooks, OS/DE gesture flags, and Windows Explorer shell suppression with pre-exam snapshot restore |
| **Offline IDE Assistance Toggle** | Relies on external IDE plugins or lacks granular per-slot gating | Bundled Monaco Editor with custom 13-language offline AST IntelliSense + worker gating toggled dynamically per exam slot |
| **Post-Exam Workstation Recovery** | Failed kiosk exits can leave registry/policies stuck without manual IT intervention | Automatic pre-exam snapshot restoration plus a database-verified `/unlock` self-recovery portal issuing tailored scripts |
| **Virtual Machine & Remote Access Guard** | Limited host-level visibility inside standard browser extensions | Native OS watchdog hardware/ACPI/MAC/kernel/driver inspection blocking VM guests, RDP/TeamViewer/AnyDesk, and virtual display mirroring |
| **Academic Governance & MCQ Set Jumble** | Separate third-party LMS needed for question jumbles and proctor roles | Unified faculty portal: single master MCQ/MSQ authoring with automatic per-set shuffling, Best-N/OR rules, and strict 3-tier RBAC |

---

## 3. Architecture & Port Map

```text
Student Laptop (Google Chrome Kiosk + OS Watchdog Agent)
   ├── Windows: exam_proctor_agent.exe + launch_exam_kiosk.bat / RESTORE_STUDENT_LAPTOP.bat / unlock.ps1
   ├── macOS:   exam_proctor_agent_macos (or Python fallback) + launch_exam_kiosk.sh (.command) / restore_workstation.sh
   └── Linux:   exam_proctor_agent_linux (or Python fallback) + launch_exam_kiosk.sh / restore_workstation.sh
         │
         ▼ HTTP/WebSocket (HOST_PORT default: 8080 -> Container Port: 8000)
Docker Compose Stack (uai-exam)
   ├── uai-exam-server (FastAPI + React dist + Polyglot Sandbox w/ CAP_NET_ADMIN iptables isolation)
   ├── exam-mysql      (MariaDB 11.4 LTS, internal only — port 3306)
   └── exam-postgres   (PostgreSQL 16 Alpine, internal only — port 5432, default DB: examlab)
```

---

## 4. Quick Start & Deployment

### A. Docker Production / Lab Server Setup

1. Copy `.env.example` to `.env` and set strong values for:
   - `APP_SECRET`
   - `SUPER_ADMIN_EMAIL` and `SUPER_ADMIN_PASSWORD`
   - `MYSQL_ROOT_PASSWORD` and `POSTGRES_PASSWORD` (required by `docker-compose.yml`)
   - `DB_BACKEND` (`sqlite` for offline LAN operation, or `supabase` with `SUPABASE_URL` / `SUPABASE_KEY` + `POSTGRES_DB=examlab`)
   - Optional `HOST_PORT` (defaults to `8080`), `TRUST_PROXY_HEADERS` / `TRUSTED_PROXY_IPS`
2. Build and launch the stack:
   ```bash
   docker compose up -d --build
   ```
   Or on Windows using the helper scripts:
   - `quick_deploy.bat` (detects LAN IP, configures firewall on `HOST_PORT`, deploys stack)
   - `open_server_firewall.bat` (opens `HOST_PORT` TCP inbound rule as Administrator)
   - `pre_exam_check.bat` (10-point server, container, health, firewall, and log readiness check)
   - `stop_server.bat` / `stop_server.sh` (stops all containers cleanly)
3. Access the portals (with default `HOST_PORT=8080`):
   - **Student Portal**: `http://localhost:8080/`
   - **Faculty Portal**: `http://localhost:8080/faculty`
   - **Self-Recovery Portal**: `http://localhost:8080/unlock`

### B. GPU-Accelerated ML/DL Mode

For TensorFlow/PyTorch GPU labs, ensure NVIDIA drivers and the NVIDIA Container Toolkit are installed (`docker-compose.gpu.yml`, or run `SETUP_GPU_DOCKER.bat` on Windows — see `docs/GPU_SETUP_GUIDE.md`):
```bash
docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d --build
```

> **Security Note on Container Firewall**: `docker-entrypoint.sh` requires `CAP_NET_ADMIN` to isolate sandboxed student UIDs (`200000–249999`) via `iptables` / `ip6tables` so student code can only reach the lab SQL containers. The container fails closed on startup if `CAP_NET_ADMIN` is missing unless `ALLOW_UNSAFE_NO_FIREWALL=1` is explicitly set for local development.

---

## 5. Student Kiosk Packages & Agents

Personalized or generic kiosk ZIP packages are downloaded from the Student Portal or generated offline via `scripts/package_kiosk_releases.py`:

| Platform | ZIP / Archive Contents | Launch Command | Emergency Restore |
| :--- | :--- | :--- | :--- |
| **Windows 10/11** | `launch_exam_kiosk.bat` (or `UAI_Exam_Kiosk_<roll>.bat`), `exam_proctor_agent.exe`, `RESTORE_STUDENT_LAPTOP.bat`, `README_INSTRUCTIONS.txt`, optional `server_ca.crt` | Right-click `launch_exam_kiosk.bat` -> **Run as administrator** | Run `RESTORE_STUDENT_LAPTOP.bat` as Administrator (or use `unlock.ps1` / `/unlock`) |
| **Linux (X11/Wayland)** | `launch_exam_kiosk.sh` (or `UAI_Exam_Kiosk_<roll>.sh`), `exam_proctor_agent` (or `.py` fallback), `restore_workstation.sh`, `README_INSTRUCTIONS.txt`, optional `server_ca.crt` | `bash ./launch_exam_kiosk.sh` | `sudo bash ./restore_workstation.sh` |
| **macOS 12–26 (Intel & Apple Silicon M1–M4)** | `UAI_Exam_Kiosk_<roll>.command` (or generic `launch_exam_kiosk.command`), `launch_exam_kiosk.sh`, `exam_proctor_agent` (`universal2` binary or `.py` fallback), `restore_workstation.sh`, `README_INSTRUCTIONS.txt`, optional `server_ca.crt` | `cd ~/Downloads/UAI_Exam_Kiosk*/ && bash ./launch_exam_kiosk.sh` (or right-click `.command` -> **Open**, no `sudo` upfront) | `cd ~/Downloads/UAI_Exam_Kiosk*/ && bash ./restore_workstation.sh --force` (or use `/unlock`) |

> **macOS Student Prerequisites (Before First Exam Launch)**:
> 1. **Official Google Chrome** must be installed in `/Applications/Google Chrome.app` (Safari, Edge, Brave, Opera, Firefox, and Chromium are blocked).
> 2. **Run without `sudo` upfront**: Run `bash ./launch_exam_kiosk.sh` (or right-click `.command` -> Open); the script prompts for your Mac admin password automatically so the agent stays inside your desktop session.
> 3. **Accessibility & Input Monitoring**: Enable **Terminal** (or **iTerm2**) and **`exam_proctor_agent`** under **System Settings -> Privacy & Security -> Accessibility** and **Input Monitoring**.
> 4. **Camera & Local Network**: Enable **Camera** for **Google Chrome** on all macOS versions, and on **macOS 15+ (Sequoia/later)** also enable **Local Network** for **Google Chrome** so LAN exam fetches succeed.

> **Shared Lab Desktops (Persistent Windows Setup)**:
> BYOD student ZIPs automatically self-delete (along with any duplicate extracted `UAI_Exam_Kiosk*` sibling folders and matching Recycle Bin / Trash entries) after exam completion so personal laptops are left spotless. For **permanent college lab desktops**, place an empty `KEEP_LAB_FILES.flag` file beside `launch_exam_kiosk.bat`, `RESTORE_STUDENT_LAPTOP.bat`, and `exam_proctor_agent.exe` (or run with `--keep-files` / `UAI_KEEP_LAB_FILES=1`). Both launcher and restore scripts will still clear temporary `%ProgramData%\ExamProctor` session flags and restore Windows policies/hotkeys, while **preserving** the launcher, restore utility, agent binary, and ZIP for subsequent exam sessions.

### Building Standalone Agent Binaries

- **Windows** (`client_agent/dist/exam_proctor_agent.exe`):
  ```batch
  build_agent_exe.bat
  ```
- **macOS (`universal2` `arm64` + `x86_64`) & Linux (`x86_64`)** (macOS produces one universal binary covering M1–M4 and Intel Macs; Linux must be built on the target Linux architecture):
  ```bash
  bash build_agent_posix.sh
  ```
- **Package Release ZIPs & Checksums (`release-assets/`)**:
  ```bash
  python scripts/package_kiosk_releases.py
  ```

---

## 6. Maintenance & Data Management

- **Backups**: `python scripts/backup_exam_data.py` (or `backup_exam_data.bat`) saves SQLite, workspace `/app/data`, MySQL dump, and PostgreSQL dump into `backups/<timestamp>/`.
- **Database Reset (Preserving Super Admin)**: `python clear_database.py` (interactive `CONFIRM` prompt; pass `--dry-run` to inspect counts) or `clear_database.bat`.
- **Old Evidence Archival & Pruning**: `cleanup_old_data.bat`.

---

## 7. Local Development & Running Tests

### Frontend (React 19 + Vite + oxlint)
```bash
cd frontend
npm ci --legacy-peer-deps
npm run lint
npm run build
```

### Backend & Agent Test Suite (`pytest`)
Run the full host suite against an isolated temporary SQLite database (managed automatically by `tests/conftest.py`):
```bash
python -m pytest tests/ --ignore=tests/test_docker_comprehensive.py --ignore=tests/test_docker_privilege_and_runtime.py -q
```
Run Linux privilege-drop, egress firewall, and runtime library verification inside the Docker container:
```bash
docker run --rm --cap-add=NET_ADMIN \
  -e DB_BACKEND=sqlite \
  -e SQLITE_PATH=/app/data/exam.sqlite3 \
  -e SUPER_ADMIN_EMAIL=admin@example.test \
  -e SUPER_ADMIN_PASSWORD=TestAdmin#2026 \
  examproctor-cloud:v1 \
  python -m pytest /app/tests/test_docker_privilege_and_runtime.py /app/tests/test_sandbox_network_lockdown.py /app/tests/test_audit_sandbox_hardening.py -q
```
