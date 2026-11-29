# UAI ExamProctor v7.1 Enterprise

> **High-Security, Cross-Platform BYOD Laboratory, SQL, and MCQ Examination Platform**  
> Built specifically for **Windows 10/11**, **macOS (Intel & Apple Silicon)**, and **Linux (X11 / Wayland)** laptops. Smartphones and tablets are blocked at the portal, API, and WebSocket layers.

---

## 1. Project Overview

**UAI ExamProctor** is a Bring-Your-Own-Device (BYOD) university examination platform designed for proctored programming, database, and objective assessments. It combines an isolated multi-language execution backend, native workstation lockdown agents for all three desktop operating systems, live invigilator telemetry, and automated reversible workstation restoration.

### Core Capabilities

- **Polyglot Coding & Live Web Sandbox**:
  - Server-side isolated execution across **13 languages** (`python`, `c`, `cpp`, `java`, `javascript`, `typescript`, `go`, `rust`, `php`, `ruby`, `r`, `bash`, and `sql`) under dynamically allocated unprivileged POSIX UIDs (`200000+`), `RLIMIT_*` resource caps, and per-UID `iptables` egress filtering.
  - Client-side live preview support for **React JSX**, **HTML**, and **CSS**.
- **Multi-Engine SQL Laboratory**:
  - Provisioned **SQLite**, **MySQL / MariaDB**, and **PostgreSQL** sandboxes per candidate with schema introspection, reset controls, tabular query output, and visualizers.
- **Monaco IDE with Toggleable Offline IntelliSense**:
  - Bundled Monaco Editor with zero external CDN dependencies and custom AST/symbol-aware IntelliSense across 13 languages (`allow_code_completion` toggleable per exam slot, including Monaco built-in language workers).
- **Enterprise MCQ / MSQ Examination Engine**:
  - Single master set (`SET_A`) authoring with automatic multi-set derivation (`SET_B`–`SET_H`), question and option shuffling with dynamic answer re-keying, multi-choice (MSQ) partial credit, section `max_attempt` limits, optional "OR" choice groups, Best-N scoring, and a 5-state question palette UI.
- **Cross-Platform Native Kiosk & Security Watchdogs**:
  - **Windows** (`exam_proctor_agent.exe` — 64-bit PyInstaller PE binary): Win32 `WH_KEYBOARD_LL` & `WH_MOUSE_LL` hooks, isolated desktop & `explorer.exe` shell suspension, secondary monitor blankers, Bluetooth radio & audio endpoint PnP disabling (chassis speakers forced unmuted at 100%), Precision/ELAN/Synaptics/ALPS/ASUS multi-finger gesture suppression, VM & remote desktop blocking, and registry/workstation snapshot restoration ([RESTORE_STUDENT_LAPTOP.bat](RESTORE_STUDENT_LAPTOP.bat), [unlock.ps1](unlock.ps1)).
  - **macOS** (`proctor_agent_posix.py` + `launch_exam_kiosk.sh` / `.command`): Quartz `CGEventTapCreate` shortcut interception (`Cmd+Tab`, `Cmd+Space`, `Cmd+H/M/W`, Mission Control), Dock & trackpad gesture suppression, CoreAudio speaker volume lock, Accessibility focus snapback (`lsappinfo` + AppleScript), secondary display detection, managed `/Library/Managed Preferences/` Chrome/Edge policies, VM & remote session detection, and automatic restoration on exit ([restore_workstation.sh](restore_workstation.sh)).
  - **Linux** (`proctor_agent_posix.py` + `launch_exam_kiosk.sh`): Linux `evdev` `EVIOCGRAB` + `uinput` virtual keyboard filtering, `xdotool`/`wmctrl` active-window enforcement, PulseAudio/PipeWire/ALSA chassis speaker routing, GNOME/KDE/libinput 3/4-finger workspace gesture blocking (keeping 2-finger scrolling active), DRM secondary monitor detection, managed Chromium/Chrome JSON policies, VM & VNC/XRDP/X11-forwarding blocking, and cleanup via [restore_workstation.sh](restore_workstation.sh).
- **Webcam, Audio & Browser Anti-Malpractice**:
  - Periodic webcam baseline and anomaly snapshots (absence, multiple faces, head deviation, lens blackout), virtual camera/audio device string detection, Web Audio voice-activity monitoring, fullscreen/focus/DevTools traps, clipboard burst telemetry, and automated weighted workstation locking with spoken hall announcements.
- **Security, Integrity & Role Governance**:
  - **Three-Tier RBAC**: `SUPER_ADMIN` (global settings, academic structure, branding, user management, global audit logs, system health), `FACULTY` (slot owners manage their own exams/papers/candidates/marks; non-owner faculty assigned as invigilators have read/monitor-only access), and `INVIGILATOR` (live monitoring, warnings, incidents, locking/unlocking, time extensions on assigned slots only).
  - **Tamper-Proof Evidence & Resilience**: HMAC-SHA256 signed submission evidence packages (`/api/faculty/verify-evidence`), post-submission permanent lockout, multi-layer rate limiting and account lockouts (`login_limiter`, `ip_limiter`, `slot_limiter`, `_override_lockout`, `_unlock_verify_lockout`), Supabase cloud persistence with local JSON/SQLite resilience, and database-verified workstation self-recovery at `/unlock`.

---

## 2. Key Differences vs. Traditional Exam Browsers

| Capability | Traditional Exam Browsers (e.g., SEB / Proctoring Extensions) | UAI ExamProctor v7.1 |
| :--- | :--- | :--- |
| **Coding & ML/DL Workloads** | Typically web-only forms or external un-isolated links without local compiler/GPU sandboxes | Integrated polyglot compiler/runtime sandbox (13 languages + optional NVIDIA GPU container mode), live terminal, and React/HTML preview |
| **SQL Practical Exams** | Static text answers or screenshots | Live per-student SQLite, MySQL/MariaDB, and PostgreSQL lab instances with schema reset and automated SQL test evaluation |
| **Audio & Bluetooth Evasion Defense** | Browser cannot stop headphones or Bluetooth earbuds at the OS driver level | Hardware-level Windows PnP Bluetooth/headphone disabling + Linux/macOS speaker steering with chassis speaker lock for hall announcements |
| **Trackpad Multi-Finger Bypass** | OS 3/4-finger swipe gestures and shell switchers often escape kiosk windows | Coordinated kernel/driver key + mouse hooks, OS/DE gesture flags, and Windows Explorer shell suppression with pre-exam snapshot restore |
| **Offline IDE Assistance Toggle** | Relies on external IDE plugins or lacks granular per-slot gating | Bundled Monaco Editor with custom 13-language offline AST IntelliSense + worker gating toggled dynamically per exam slot |
| **Post-Exam Workstation Recovery** | Failed kiosk exits can leave registry/policies stuck without manual IT intervention | Automatic pre-exam snapshot restoration plus a database-verified `/unlock` self-recovery portal issuing tailored scripts |
| **Virtual Machine & Remote Access Guard** | Limited host-level visibility inside standard browser extensions | Native OS watchdog hardware/ACPI/MAC/kernel/driver inspection blocking VM guests, RDP/TeamViewer/AnyDesk, and virtual display mirroring |
| **Academic Governance & MCQ Set Jumble** | Separate third-party LMS needed for question jumbles and proctor roles | Unified faculty portal: single master MCQ/MSQ authoring with automatic per-set shuffling, Best-N/OR rules, and strict 3-tier RBAC |
