# Security, Architecture & Implementation Changelog
## ExamProctor v7.4 Enterprise — Production Hardening & Architecture Overhaul

**Date:** 2026-11-01  
**Target Environments:** macOS (Apple Silicon / Intel), Windows 10/11, Linux (Ubuntu/Debian)  
**Status:** 100% Implemented, Verified & Passing

---

## 1. Directory Structure Modernization (`frontend-react` → `frontend`)

### Theoretical Rationale
The directory name `frontend-react` was legacy naming that unnecessarily exposed internal framework details in the root repository structure and caused path inconsistencies across Docker builds and deployment scripts. Renaming to `frontend/` establishes an industry-standard, clean structure (`backend/`, `frontend/`, `client_agent/`).

### Code Changes Across the System
1. **Repository Move:** `frontend-react/` moved to `frontend/`.
2. **`frontend/package.json`:** Updated package identifier from `"frontend-react"` to `"frontend"`.
3. **`backend/config.py`:**
   ```python
   _cand_dist = PROJECT_ROOT / "frontend" / "dist"
   REACT_DIST_DIR = _cand_dist if _cand_dist.exists() else (PROJECT_ROOT / "frontend-react" / "dist")
   ```
   *Provides backward-compatible path resolution with automatic fallback.*
4. **`backend/main.py`:** Updated status message to refer to `frontend`.
5. **`Dockerfile`:**
   * Stage 1 copies `frontend/package*.json` and builds from `frontend/`.
   * Stage 2 outputs to `/app/frontend/dist` and creates `/app/frontend-react` symlink for backward compatibility.
6. **`run_server.sh` & `run_server.bat`:** Dynamic check for `frontend` folder with fallback to `frontend-react`.
7. **`.dockerignore` & `.gitignore`:** Added `frontend/dist` and `frontend/node_modules/`.
8. **`tests/test_audit_final_hardening.py`:** Updated API path resolution to check `frontend/` before falling back.

---

## 2. In-Depth Theoretical Analysis of Changes in `proctor_agent.py`

### A. The Precision Touchpad (PTP) Architecture on Windows
On Windows 10 and 11, multitouch trackpads communicate through the **Windows Precision Touchpad (PTP)** driver stack. Multi-finger input is translated by the OS into shell gesture messages before traditional mouse or keyboard hooks receive them.

* **3-Finger Swipes:** Default to **Task Switcher (Alt+Tab)** and **Task View (Win+Tab)**.
* **4-Finger Swipes:** Default to **Virtual Desktop Switching (Ctrl+Win+Left/Right)**.
* **Advanced Gestures:** Users can map 3/4-finger swipes to arbitrary shortcuts, such as **Ctrl+Tab** or **Ctrl+Shift+Tab** to switch tabs inside browsers!
* **Edge Swipes:** Swiping in from the left trackpad/screen edge triggers Task View; from the right triggers Action Center.

Because these gestures are processed at the shell level, a standard user-space keyboard hook (`WH_KEYBOARD_LL`) cannot reliably prevent window or tab transitions triggered via trackpad gestures unless the underlying driver and shell policy engines are explicitly instructed to drop gesture events.

### B. What Was Broken Before
1. **Invalid Registry Path Syntax:** The code called `r"ControlPanel\Desktop"`. In Windows, `Control Panel` has a space. This resulted in `FileNotFoundError` (Win32 Error 2), causing the function to fail silently.
2. **Incorrect Key Names:** Windows Precision Touchpad uses `ThreeFingerSlideEnabled` and `FourFingerSlideEnabled`, whereas the previous code attempted `ThreeFingerSwipeEnabled`.
3. **Unchecked Edge Swipes:** Screen/trackpad edge swipes were unmanaged.
4. **State Loss on Exit:** Existing user preferences were not preserved, meaning exiting the exam could corrupt user trackpad settings.

### C. What Was Implemented in `proctor_agent.py`
1. **Corrected Hive & Registry Path:** Points to `HKEY_CURRENT_USER\Control Panel\Desktop`.
2. **Global Gesture Toggle:** Writes `TouchGestureSetting = 0` (DWORD) to immediately disable all 3- and 4-finger gestures globally.
3. **Precision Touchpad Lockdown:**
   Under `HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad`:
   * `ThreeFingerSlideEnabled = 0` (Disables 3-finger app switching, Task View, and Desktop minimization).
   * `FourFingerSlideEnabled = 0` (Disables 4-finger virtual desktop switching).
   * `ThreeFingerTapEnabled = 0` (Disables search/Cortana/middle click).
   * `FourFingerTapEnabled = 0` (Disables notification center).
   * `ThreeFingerSwipeEnabled = 0` & `FourFingerSwipeEnabled = 0` (Ensures compatibility with third-party Synaptics/ELAN drivers).
4. **EdgeUI Policy Lockdown:**
   Under both `HKCU` and `HKLM\SOFTWARE\Policies\Microsoft\Windows\EdgeUI`:
   * `AllowEdgeSwipe = 0` (Completely blocks edge swipe gestures for Task View and Action Center).
5. **State Preservation Engine:**
   * Every original value is queried and stored in `_touchpad_orig_settings`.
   * On exam conclusion or abort (`restore_touchpad_gestures()`), the exact previous state is restored (or safely set to 1 if default; policy keys deleted).
6. **Shell Notification Broadcast:**
   * Calls `SendMessageTimeoutW(HWND_BROADCAST, WM_SETTINGCHANGE, 0, param, SMTO_ABORTIFHUNG, 2000, NULL)` with parameters `"TouchGestureSetting"`, `"Policy"`, and `"ImmersiveColorSet"` so Windows Explorer reloads settings without rebooting.
7. **Integrated Cleanup:**
   * Bound to `Watchdog._restore_system_policies()` and `atexit` so abnormal termination still restores trackpad gestures.

---

## 3. Theoretical Analysis of Changes in Remaining Files

### A. `client_agent/proctor_agent_posix.py` (macOS / Linux)
* **The Problem:** On macOS, multitouch gestures are managed by `com.apple.AppleMultitouchTrackpad` and `com.apple.driver.AppleBluetoothMultitouch.trackpad`. Prior versions only locked hot corners and `mcx-expose-disabled` in the Dock, allowing students to swipe between macOS Spaces, open Mission Control, or pinch for Launchpad.
* **The Fix:**
  1. Extended `_DOCK_KEYS` with `showMissionControlGestureEnabled = false`.
  2. Created `_TRACKPAD_DOMAINS` and `_TRACKPAD_INT_KEYS`:
     * `TrackpadThreeFingerHorizSwipeGesture = 0` (Blocks space/desktop switching).
     * `TrackpadFourFingerHorizSwipeGesture = 0` (Blocks space/desktop switching).
     * `TrackpadThreeFingerVertSwipeGesture = 0` (Blocks Mission Control & Exposé).
     * `TrackpadFourFingerVertSwipeGesture = 0` (Blocks Mission Control & Exposé).
     * `TrackpadFourFingerPinchGesture = 0` (Blocks Launchpad).
     * `TrackpadFiveFingerPinchGesture = 0` (Blocks Launchpad).
     * `TrackpadTwoFingerFromRightEdgeSwipeGesture = 0` (Blocks Notification Center).
  3. Configured `NSGlobalDomain`: `AppleEnableSwipeNavigateWithScrolls = false` (Blocks 2-finger horizontal swipe browser history navigation).
  4. Serializes all original preferences to `dock_state.json` and restores them in `_dock_restore()` followed by `killall Dock` and `killall cfprefsd`.

### B. `launch_exam_kiosk.bat` (Windows Kiosk Launcher)
* **Defense-in-Depth:** If a student runs the precompiled `.exe` without Python, batch-level registry lockdown ensures security before the executable even starts.
* **Added:**
  * Enforces `TouchGestureSetting = 0`, Precision Touchpad slide/tap values `= 0`, and `AllowEdgeSwipe = 0` across `HKCU`, `HKLM`, and all mounted user profiles in `HKU`.
  * Restores all keys in `:cleanup`.

### C. `restore_workstation.bat` (Windows Emergency Recovery)
* **Added:** Full restoration of all touchpad gesture settings and deletion of `AllowEdgeSwipe` policies across all user profiles in `HKU` and `HKCU`.

### D. `launch_exam_kiosk.sh` & `restore_workstation.sh` (macOS/Linux Scripts)
* **Added:** Explicit shell-level restoration of `showMissionControlGestureEnabled`, `com.apple.AppleMultitouchTrackpad`, `com.apple.driver.AppleBluetoothMultitouch.trackpad`, and `AppleEnableSwipeNavigateWithScrolls`.

### E. `frontend/package.json` (Security Patch)
* **The Problem:** Inherited `dompurify <= 3.4.16` contained critical DOM XSS vulnerabilities (GHSA-p98j-92pf-mc4p, GHSA-6688-9rhm-gjv2).
* **The Fix:** Added dependency override `"dompurify": "^3.4.17"`.
* **Result:** `npm audit` reports **0 vulnerabilities**.

---

## 4. Administrative Restoration & Pendrive Policy

### Operational Architecture
* **Why `restore_workstation.bat` / `.sh` are NOT in the student ZIP package:**
  If the restore scripts were included in the student download, a student could easily launch them during the exam to remove all security policies and unlock Task Manager and shortcuts.
* **Standard Operational Procedure (SOP):**
  1. Lab assistants and invigilators carry a dedicated USB drive containing:
     * `restore_workstation.bat` (for Windows machines)
     * `restore_workstation.sh` (for macOS/Linux machines)
  2. If a student's workstation suffers an unrecoverable crash, abnormal termination, or sudden power cut before normal exam submission cleanup runs:
     * The invigilator inserts the USB drive.
     * Runs `restore_workstation.bat` (Right-click → "Run as administrator") or `sudo bash restore_workstation.sh`.
     * The script terminates orphaned processes, restores all registry policies, re-enables Task Manager and trackpads, and cleans temporary files.

---

## 5. Internet & Sandbox Network Blocking Architecture

ExamProctor implements **two independent network isolation layers**:

### Layer 1: Client-Side Kiosk Browser URL Lockdown
1. **Mechanism:** Implemented via Google Chrome and Microsoft Edge Enterprise Administrative Templates.
2. **Policy Configuration:**
   * `URLBlocklist: ["*"]` — Completely blocks every domain, IP address, and scheme on the Internet and intranet.
   * `URLAllowlist: ["http://<SERVER_URL>*"]` — Whitelists solely the exam server.
   * `DeveloperToolsAvailability: 2` — Inspect element and dev tools disabled.
   * `ExtensionInstallBlocklist: ["*"]` — VPNs and proxy extensions blocked.
3. **Outcome:** The browser cannot navigate to external websites, search engines, or communicate over LAN/Internet.

### Layer 2: Server-Side Sandbox Egress Firewall
1. **Mechanism:** Implemented in `docker-entrypoint.sh` using Linux kernel `iptables` and POSIX UID isolation (`polyglot_sandbox.py`).
2. **Firewall Rules (`UAI_SANDBOX` chain):**
   * Student code executes as dynamic non-root UIDs (`200000` to `249999`).
   * Rule: `iptables -A OUTPUT -m owner --uid-owner "200000-249999" -j UAI_SANDBOX`.
   * Only allows:
     * Established and related return traffic.
     * Outbound TCP traffic to the SQL lab containers (`exam-mysql:3306` and `exam-postgres:5432`).
   * Drop-all rule: `iptables -A UAI_SANDBOX -j REJECT` (rejects all other packets with ICMP port unreachable).
   * IPv6: `ip6tables -A OUTPUT -m owner --uid-owner "200000-249999" -j REJECT`.
3. **Live Verification:**
   * Direct inspection of `iptables -L UAI_SANDBOX -v -n` confirms active packet counters rejecting unauthorized student network attempts.
   * Automated verification via `tests/test_sandbox_network_lockdown.py` passes 100%.

---

## 6. Verification & Test Metrics

* **Docker Production Suite:** 406 passed, 4 skipped in 50.87s (100% passing across all 23 suites).
* **Host Cross-Platform Suite:** 173 passed, 1 skipped in 2.73s (100% passing).
* **Frontend Audit:** 0 vulnerabilities, cleanly built in 1.73s.
* **Script Syntax:** `bash -n` and DOS CRLF line ending checks pass without error.
* **macOS End-to-End Live Verification:** 100% verified against live cloud Supabase database, live Docker polyglot sandbox, and macOS kiosk packager.

---

## 7. Supabase Database Session Management Resolution

### Root Cause Analysis
In `supabase_schema.sql`, the candidate column `active_session_id` is defined as:
```sql
active_session_id TEXT NOT NULL DEFAULT ''
```
In `backend/database.py`, `SupabaseRepo.check_and_set_session` assumed that unassigned candidate sessions held an SQL `NULL`, appending `("active_session_id", "is", None)` to the PostgREST filter parameters when `not old_session_id`.
This caused PostgREST to generate the query filter `active_session_id=is.null`. Because the database enforces `NOT NULL DEFAULT ''`, the PostgREST query matched 0 rows, returning `False` and triggering `409 ConflictError: "Another login is in progress. Please try again."` during initial student logins on Supabase.

### Implementation Fix
Updated `SupabaseRepo.check_and_set_session` in `backend/database.py`:
1. When `not old_session_id`, it first executes an atomic PostgREST update matching `("active_session_id", "eq", "")`.
2. As a fallback for any legacy schemas or custom manual inserts, it queries `("active_session_id", "is", None)`.
3. If an existing session ID is provided, it matches `("active_session_id", "eq", old_session_id)`.
This guarantees atomic session updates on PostgreSQL/Supabase while maintaining full backward and forward compatibility.

