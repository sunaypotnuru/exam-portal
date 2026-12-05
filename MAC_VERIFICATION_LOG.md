# macOS Verification & Engineering Log (`Online_Exam_Deployment` / `ExamProctor`)

## 1. Environment & Toolchain Baseline
- **Start Timestamp:** 2026-12-03 12:15 IST (`+05:30`)
- **Final Verification Timestamp:** 2026-12-05 11:20 IST (`+05:30`)
- **Latest Verified Upstream Commit:** `0ba806a` (`main`, plus Section 21 isolated E2E verification record)
- **Mac Hardware / Model:** Apple Silicon (`arm64`), `Mac14,2` (MacBook Air M2, FaceTime HD Camera, MacBook Air Microphone & Speakers)
- **macOS Version (`sw_vers`):** `26.6.2` (`BuildVersion: 25G83`)
- **Xcode Command Line Tools (`xcode-select -p`):** `26.6` (`/Library/Developer/CommandLineTools`)
- **Git:** `2.50.1 (Apple Git-155)`
- **Homebrew:** `7.0.19` (`/opt/homebrew/bin/brew`)
- **Python:** `Python 3.13.5` (`/Library/Frameworks/Python.framework/Versions/3.13/bin/python3`, universal2 `x86_64` + `arm64`)
- **Node.js / npm:** `v26.14.0` / `11.21.3`
- **Google Chrome:** `Google Chrome 158.0.8127.89` (`/Applications/Google Chrome.app`)
- **Docker:** `Docker version 29.10.1` / `Docker Compose version v5.8.1`

---

## 2. Final Build & Post-Edit Test Results (All Post-Final-Edit)

### A. Shell & Frontend Checks
- **Bash syntax (`bash -n launch_exam_kiosk.sh restore_workstation.sh`):** **PASS** (exit code `0`)
- **React Hook import audit (`python3 tests/validate_frontend_and_system.py`):** **PASS** (`PASSED: All React hooks across all JSX/JS files are properly imported!`)
- **Frontend lint (`npm --prefix frontend run lint`):** **PASS** (`oxlint`: 0 warnings, 0 errors across 69 files)
- **Frontend build (`npm --prefix frontend run build`):** **PASS** (`vite v8.3.5`, built 3,264 modules in 2.43s)
- **Frontend test (`npm --prefix frontend test`):** **PASS** (`Frontend test suite verified`)

### B. Native macOS Binary & Release Packaging
- **Binary rebuild (`bash ./build_agent_posix.sh`):** Built `client_agent/dist/exam_proctor_agent_macos` (`8,432,720` bytes, `Mach-O 64-bit executable arm64`)
  - SHA-256: `3f0c3a1fa0134974dd08688c3bb59c6c083b5873c177b9962198ee08fde23e7a`
- **Release packaging (`python3 scripts/package_kiosk_releases.py`):**
  - `release-assets/UAI_Exam_Kiosk_macOS.zip` (`8,315,835` bytes, SHA-256: `5718e972f80adea7...`)
  - `release-assets/SHA256SUMS.txt` regenerated with all 15 artifact digests (including `restore_workstation.sh` `12,644` bytes).
- **Intel (`x86_64`) Mac compatibility:**
  - Verified `_try_bin` in `launch_exam_kiosk.sh` detects `Bad CPU type in executable` (`OSError: [Errno 86]` / exit code non-zero) on incompatible binaries and automatically falls back to `proctor_agent.py` + `proctor_agent_posix.py` downloaded using `User-Agent: UAIExamLauncher/macos` (permitted by `_is_raw_agent_source_blocked` in `backend/main.py`).
  - Verified `launch_exam_kiosk.sh` skips Apple's `/usr/bin/python3` CLT stub unless `xcode-select -p` is active, and now also checks `exam_proctor_agent_macos_<arch>` / `exam_proctor_agent_darwin_<arch>` (from optional `build_agent_unix.sh`).

### C. Docker Stack & Automated Test Suites
1. **Docker Compose (`docker compose up -d --build` + `docker compose ps`):**
   - `uai-exam-server`: `Up (healthy)` (`http://localhost:8080/api/health` -> `{"status":"ok","version":"1.0.0","database":"supabase","monitor":"healthy"}`)
   - `uai-exam-mysql` (`mariadb:11.4`): `Up (healthy)`
   - `uai-exam-postgres` (`postgres:16.14-alpine`): `Up (healthy)`
2. **Full Host `pytest` Suite (`PATH="/opt/homebrew/bin:$PATH" python3 -m pytest tests -rs -q --tb=short`):**
   - **699 passed, 26 skipped, 0 failed** (183.29s)
   - Includes all 15 live Docker integration tests (`tests/test_docker_comprehensive.py`), macOS Bluetooth radio + audio audit/restore tests, `Antigravity` + regular GUI app termination tests, per-user Managed Preferences policy tests, minimized Chrome restore/escalation tests, macOS 3-warning -> 4th-strike lock & Mac-only voice tests, heartbeat `force_lock` + unlock reset, and live macOS `test_macos_trackpad_lock_and_restore_cycle`.
   - 26 skips on host: Windows-only tests (17), missing host toolchains (`go`, `java`, `php`, `rust`, `typescript` — 6), missing host `mysql`/`psql` clients (2), and host `tensorflow` (1 — verified inside Docker).
3. **Full In-Container `pytest` Suite (`docker exec -e TMPDIR=/app/data/tmp_test uai-exam-server sh -c 'mkdir -p /app/data/tmp_test && python -m pytest /app/tests --ignore=/app/tests/test_docker_comprehensive.py -rs -q --tb=short'`):**
   - **691 passed, 19 skipped, 0 failed** (263.29s)
   - Verified all 12 programming languages (`bash`, `c`, `cpp`, `go`, `java`, `javascript`, `php`, `python`, `r`, `ruby`, `rust`, `typescript`), SQL engines (`sqlite`, `mysql`, `postgresql`), `tensorflow` + plots, privilege dropping (`UID >= 200000`, `0o700` workspace, external `0o600` manifest), and `test_sandbox_isolation`.
   - 19 skips are strictly: Windows-only tests (17), `test_linux_guard_refuses_politely_without_root` (container runs as root), and `test_macos_trackpad_lock_and_restore_cycle` (macOS-only).
4. **Live API, WebSocket & Integration Scripts against `http://localhost:8080`:**
   - `TEST_BASE_URL=http://localhost:8080 python3 backend/run_comprehensive_tests.py`: **23/23 passed (100%), 0 failed** (health, auth, SQLi rejection, rate limiting 429, public languages/branding, faculty dashboard, WebSocket).
   - `TEST_BASE_URL=http://localhost:8080 python3 tests/integration_test_suite.py`: **10 passed, 1 skipped, 1 expected security rejection** (`Student login` via bare `python-requests` User-Agent cleanly blocked with HTTP `403`: `"Automated CLI Client is strictly prohibited for examinations. Open the exam portal in Google Chrome."`).

### D. Live macOS & Real Google Chrome `158.0.8127.89` Checks
1. **Quarantine & Preflight:**
   - Verified `xattr -d com.apple.quarantine` strips Finder/Chrome quarantine on extracted `exam_proctor_agent` and executes `--help` cleanly.
   - `./client_agent/dist/exam_proctor_agent_macos --preflight-check` exits `0` across all 739 live macOS processes (after fixing `CoreParsec.framework/parsecd`).
2. **Exact BYOD State Lock & Restore (Live `defaults` + `osascript`):**
   - Customized Dock `autohide=1`, Top-Left Hot Corner `wvous-tl-corner=5`, Stage Manager `GloballyEnabled=1`, Trackpad gestures, and Audio output volume `35%` (unmuted).
   - Ran `wd._dock_lock()` + `wd._pos_audio.set(1.0, False)` -> verified `vol=100`, `autohide=1`, `autohide-delay=1000`, `tl-corner=0`, `GloballyEnabled=0`.
   - Ran `wd.stop()` -> verified exact restoration: `vol=35`, `muted=False`, `autohide=1`, `tl-corner=5`, `GloballyEnabled=1`, and `dock_state.json` / `volume_state.json` unlinked.
3. **`restore_workstation.sh` Mid-Exam Refusal:**
   - Verified `bash ./restore_workstation.sh` exits `1` (`Refusing to tear down a live exam session without --force`) when `Python.app/.../Python ... proctor_agent.py` is running.
4. **Portal Features in Real Google Chrome `158.0.8127.89` (`http://localhost:8080`):**
   - **Browser Gate:** Non-Chrome Chromium (`browser` subagent) was blocked cleanly with `"Google Chrome Required"`.
   - **Voice TTS (`window.speechSynthesis`):** Enumerated 199 macOS voices; `voiceAnnouncer` selected `"Samantha"` for `"Exam started..."`, `"Attention: Official warning from invigilator: ..."`, and `"Warning: Your anomaly score has reached ..."`.
   - **Monaco Polyglot `()` Completions (`frontend/src/services/intellisense/engine.js`):** Verified `plt.scat` -> `scatter($0)`, `useSta` -> `useState($0)`, `SEL` -> `SELECT` (no `()`), `ech` -> `echo` (no `()`).
   - **Sandboxed Live Preview (`WebviewPreview`):** Verified `index.html` rendered `"HTML Preview OK"` and `App.jsx` transpiled and rendered `"React Hook Value: 42"` inside `<iframe sandbox="allow-scripts allow-modals">` with CSP meta header.
   - **Webcam & `FaceDetector`:** Confirmed `'FaceDetector' in window` is `false` on macOS Google Chrome `158.0.8127.89` (so YCbCr fallback is always used on macOS).
   - **Live Student Login -> Briefing -> Monaco IDE -> Code Execution Walkthrough:** Logged in as test candidate `MACSTUF40560` in GUI Google Chrome `158` (`Enter Secure Exam Kiosk` -> `ENTER LOCKDOWN & BEGIN EXAMINATION`), verified Monaco loaded (`hasMonaco: true`), clicked `Run` on `print(6 * 7)`, observed `42` output on page, and deleted temporary slot/candidate cleanly.
   - **All Repository `.sh` Scripts Checked (`bash -n`):** `stop_server.sh`, `launch_exam_kiosk.sh`, `restore_workstation.sh`, `build_agent_posix.sh`, `build_agent_unix.sh`, and `docker-entrypoint.sh` all passed `bash -n` (exit code `0`).
5. **Live macOS Bluetooth & Safe Process Kill Checks (`IOBluetooth` + `SIGKILL`):**
   - Verified `IOBluetoothPreferenceGetControllerPowerState()` / `IOBluetoothPreferenceSetControllerPowerState()` live on macOS `26.6.2`: toggled radio `1 -> 0` and restored cleanly to `1`.
   - Verified `_mac_running_regular_apps()` AppKit `arm64` ABI enumeration live across 19 active macOS regular GUI apps (`activationPolicy == 0`) with zero crashes.
   - Verified `kill_tree()` terminated an isolated dummy test subprocess cleanly (`rc = -9`) without touching Antigravity or Docker Desktop.
6. **Live `sudo` Chrome Managed Preferences & `restore_workstation.sh` Recovery Cycle:**
   - Executed `sudo ./client_agent/dist/exam_proctor_agent_macos --policy apply --server http://localhost:8080 --state-dir ~/.uai_exam` (`rc = 0`, wrote all 4 system + per-user `/Library/Managed Preferences/` plists).
   - Verified `CFPreferencesAppValueIsForced("URLBlocklist", "com.google.Chrome") == True` and `DeveloperToolsAvailability` forced (`HTTP 403` on CDP until allowed).
   - Verified real Google Chrome `158.0.8127.89` enforced `URLBlocklist` live: `https://chatgpt.com` rendered `"This page is blocked — Your organisation doesn't allow you to view this site"`, while `http://localhost:8080/api/health` returned `HEALTH_OK: True`.
   - Executed `sudo bash ./restore_workstation.sh` (`rc = 0`) and verified clean restoration afterwards:
     - `com.apple.AppleMultitouchTrackpad` & Bluetooth trackpad gestures restored (`['2', '2', '2', '2', '2', '2', '3']`).
     - Dock (`autohide=0`, `wvous-br-corner=14`), Audio (`0.35`, unmuted), and Bluetooth (`1`) untouched/restored.
     - Both `/Library/Managed Preferences/` plists removed (`False`), `CFPreferences` in fresh process `(False, False)`, and `~/.uai_exam` cleanly removed (`False`).
   - Post-final `restore_workstation.sh` edit suite (`tests/test_cross_platform_agent.py`, `tests/test_kiosk_restoration_guarantee.py`, `tests/test_docker_comprehensive.py`, `tests/test_client_agent_and_scripts.py`): **222 passed, 4 Windows-only skipped, 0 failed** (`81.49s`).

---

## 3. Code Changes & Root Causes

1. **`client_agent/proctor_agent_posix.py`**
   - `is_blacklisted_posix()` (~L590): Excluded Apple system `.xpc` helpers under `/System/` and `/System/Volumes/` (e.g., `CursorUIViewService.xpc`), `/System/Library/PrivateFrameworks/CoreParsec.framework/` (`parsecd`), and `/System/Library/CoreServices/Siri.app/` (`com.apple.Siri.agent` KeepAlive LaunchAgent) so stock macOS daemons are never falsely killed or spammed as `BLACKLISTED_PROCESS_KILLED`/`DETECTED`. Third-party `Parsec.app` and `Cursor.app` remain strictly blacklisted.
   - `detect_remote_session()` (~L1354): Excluded Apple's CoreParsec `parsecd` under `/System/` / `/System/Volumes/` so `--preflight-check` no longer exits `43` on every Mac.
   - `AudioPosix.get()` / `AudioPosix.set()` (~L1481, ~L1497): Increased `osascript` timeout from `4.0s` to `8.0s` so transient `cfprefsd`/`Dock` restarts do not cause `AudioPosix.get()` to time out and fall back to `1.0` (`100%`).
   - `_dock_lock()` / `_apply_posix_dock_restore()` (~L2595, ~L2847): Increased `activateSettings -u` timeout from `4.0s` to `10.0s` (observed timing out at 4s right after `killall cfprefsd` + `killall Dock`).
   - `PosixWatchdog.stop()` (~L2765): Moved `self._dock_restore()` before `self._pos_audio.set(*self._pos_vol)` so `osascript` runs after `cfprefsd`/`Dock` finish restarting.
   - **macOS 2–3 ms Snapback + 3-Warning Escalation -> 4th-Strike System Lock + Mac-Only Speech:**
     - `_mac_objc_runtime()` / `_mac_mission_control_active()` (~L1515, ~L1703): Cached `libobjc`/`AppKit` runtime pointers for sub-millisecond polling and added CoreGraphics Mission Control / Spaces overlay detection (`Dock` windows > `300x250`).
     - `MacEventTap` (`EVENT_MAGNIFY=30`, `EVENT_SWIPE=31` ~L1774, ~L1845): Swallows Quartz-level multi-finger swipe/magnify events when delivered, queueing `TAB_SWITCH_ATTEMPT`, with automatic fallback to `base_mask` if unsupported.
     - `PosixWatchdog._fast_foreground_loop()` (~L2750): Tightened macOS poll interval from `30 ms` to **`2 ms`** (`0.002s`) invoking `_mac_instant_activate()` in-memory for 2–3 ms redirect back to Google Chrome, plus non-blocking `clear_clipboard_async()` and periodic Mission Control checks.
     - `PosixWatchdog._record_mac_switch_strike()` & `_speak()` (~L2145–2270): Tracks debounced (1.2s) tab/window/shortcut/swipe/minimize attempts on macOS — issues **3 warnings** (`Warning 1 of 3` .. `Final warning 3 of 3`) spoken **only on macOS** (`say`) + relayed as `blocked_action` toasts, then on the **4th+ attempt** emits `MAC_SWITCH_LIMIT_LOCK` (`force_lock=True`) + announces lock loudly. Non-macOS POSIX (`IS_LINUX`) and background noise remain lock-only.
     - `_dock_lock()` / `_apply_posix_dock_restore()`: Also saves, disables (`-bool false`), and restores `com.apple.dock workspaces-auto-swoosh`.
     - **Windows Parity Hardening (Bluetooth, Non-Chrome GUI App Termination, Chrome Policies, Minimize Guard):**
       - Added `"antigravity"` + macOS productivity/communication apps (`notes`, `calculator`, `messages`, `mail`, `system settings`, etc.) to `BLACKLIST_MAC_APPS` / `BLACKLIST_POSIX` / `BLACKLIST_WINDOW_TITLES`, plus `_mac_running_regular_apps()` in `_scan_processes()` to terminate ANY unauthorized regular GUI app (`activationPolicy == 0` outside `com.google.Chrome`, `Finder`, `loginwindow`, `SecurityAgent`, and `protected_pids`).
       - Added `_mac_chrome_window_visible()` + `_mac_unminimize_chrome()` in `_fast_foreground_loop()` to detect minimized/hidden Chrome windows and auto-restore + issue switch strike (`WINDOW_MINIMIZED`).
       - Added `_mac_bluetooth_power_get()` / `_set()` (`IOBluetooth.framework`), `_mac_audit_bluetooth_and_audio()` (`system_profiler SPBluetoothDataType SPAudioDataType -json`), `bt_state.json` persistence/restoration, and `volume_loop()` Bluetooth/audio enforcement (preserving paired BT HID keyboards/mice while blocking BT audio and disabling radio when safe).
       - Extended `_mac_policy_plist_targets()` + `build_browser_policy()` to write/restore BOTH `/Library/Managed Preferences/com.google.Chrome.plist` and per-user `/Library/Managed Preferences/<user>/com.google.Chrome.plist` (`URLBlocklist: ["*"]`, `URLAllowlist`, `ExtensionInstallBlocklist: ["*"]`, `BrowserSignin: 0`, `SyncDisabled: True`) so blocked sites like `chatgpt.com` display Chrome's administrator-blocked error even if opened standalone.
2. **`client_agent/proctor_agent.py`**
   - Preserved Windows `speak()` strictly as `"locked"`-only (no speech for warnings on Windows).
   - `Watchdog.heartbeat_loop()` (~L2176): Resets `_has_announced_lock`, `_mac_switch_locked`, `_mac_switch_strikes`, and `_mac_switch_last_ts` when the server returns `command == "continue"` and `is_locked is False` (e.g., after faculty unlock).
3. **`client_agent/dist/exam_proctor_agent_macos`**
   - Rebuilt native `arm64` Mach-O binary (`8,432,720` bytes, SHA-256 `3f0c3a1fa0134974dd08688c3bb59c6c083b5873c177b9962198ee08fde23e7a`) containing all fixes.
4. **`backend/exam_service.py` & `backend/main.py`**
   - `exam_service._assert_actor_slot_access()` (~L891): Fixed `actor["role"] == "SERVER"` being rejected with `403` inside server guards (`Remote Session Guard` and `macOS Switch Guard`).
   - `exam_service.py`: Added `"FOREGROUND_APP_CHANGED"`, `"WINDOW_MINIMIZED"`, and `"MAC_SWITCH_LIMIT_LOCK"` to `_NOTIFY_BLOCKED_EVENTS`; registered `"MAC_SWITCH_LIMIT_LOCK"` and `"BLUETOOTH_AUDIO_BLOCKED": ("HIGH", 2, ...)` in `EVENT_RULES`; relayed `platform`, `switch_warning_count`, and `agent_spoken` in `_maybe_notify_blocked_action()`.
   - `backend/main.py`: Updated `/api/agent/heartbeat` and `/api/student/telemetry` to immediately lock `ACTIVE` candidates when `force_lock=True` / `MAC_SWITCH_LIMIT_LOCK` arrives after 3 warnings, and include `is_locked` in `/api/agent/heartbeat` responses.
5. **`frontend/src/hooks/useProctoring.js` & `frontend/src/components/Student/StudentApp.jsx`**
   - Gated restricted-key, fullscreen, window-blur, tab-switch, `blocked_action`, and anomaly-escalation voice speech to **macOS only** (`isMac()` / `msg.platform === 'macos'`); **Windows stays silent for tab/key warnings** and keeps visual toasts + lock speech only.
   - Added 15 ms macOS `onBlur` refocus check (`window.focus(); tryAutoFullscreen()`), `IFRAME` activeElement guard (so sandboxed Preview iframes don't false-blur), macOS browser 3-warning -> 4th-attempt `MAC_SWITCH_LIMIT_LOCK` fallback, and `uai:unlock` counter reset.
6. **`backend/polyglot_sandbox.py`**
   - `_which()` (~L247): On `sys.platform == "darwin"`, verified `/usr/libexec/java_home` exits `0` when `java`/`javac` resolves to Apple's `/usr/bin/java` or `/usr/bin/javac` stub, preventing false Java detection on JDK-less Macs.
7. **`frontend/src/components/Student/WebcamCapture.jsx`**
   - Relaxed YCbCr skin filter (`r > g && r > b && (r - g) >= 5 && luma > 25 && luma < 245`) and lowered `skinRatio` absence threshold from `0.032` (4 ticks) to `0.014` (5 ticks) so wide-FOV MacBook FaceTime HD cameras under cool LED / display lighting do not trigger false `NO_FACE` alerts while preserving real absence/blackout detection (`avgLuma < 10 || stdDev < 3.5`).
   - Debounced `vTrack` `mute` events by `2.5s` (cancelled on `unmute` / unmount) for macOS AVFoundation/Continuity Camera startup settling.
   - Positioned hidden `<video>`/`<canvas>` at `bottom: 0, right: 0, width: 2, height: 2, opacity: 0.01` instead of `top: -9999, opacity: 0` to prevent Chrome compositor offscreen video throttling.
8. **`launch_exam_kiosk.sh` & `restore_workstation.sh`**
   - `launch_exam_kiosk.sh` (~L192, ~L390): Added arch-specific candidate search across `$HERE` and `$HERE/client_agent/dist/` for `exam_proctor_agent_${PLATFORM}_${HOST_ARCH}` and `exam_proctor_agent_darwin_${HOST_ARCH}` before generic fallbacks, and expanded macOS pre-exam process cleanup to include `Antigravity` + built-in productivity/messaging apps.
   - `restore_workstation.sh` (~L21, ~L91, ~L98, ~L137, ~L152, ~L214): Updated `pgrep -f` pattern from `python` to `[Pp]ython`; stripped `com.apple.quarantine` before probing binaries; added `bt_state.json` trigger, `workspaces-auto-swoosh` fallback reset, per-user `/Library/Managed Preferences/$REAL_USER/*.plist` cleanup fallback, and `sudo rm -rf` fallback for root-owned `~/.uai_exam` files.
9. **Tests (`tests/test_cross_platform_agent.py`, `tests/test_voice_announcer_and_communication.py`, `tests/test_audit_comprehensive_pass.py`, `tests/test_audit_fixes.py`, `tests/test_online_system.py`, `tests/validate_frontend_and_system.py`)**
   - Added `test_macos_switch_3_warnings_then_lock_and_mac_only_speech`, `test_macos_workspaces_auto_swoosh_lock_and_restore`, `test_macos_switch_limit_lock_via_agent_heartbeat_and_unlock`, `test_macos_bluetooth_audit_disable_and_restore`, `test_macos_antigravity_and_regular_gui_app_termination`, `test_macos_chrome_managed_policy_targets_and_url_blocklist`, `test_macos_chrome_minimize_triggers_restore_and_strike`, and `test_macos_coreparsec_not_flagged_as_remote_desktop`.
   - Fixed `tests/validate_frontend_and_system.py` to skip ambient TypeScript `declare module` declarations inside `main.jsx`, `test_focus_exam_window_strictly_chrome`, JDK-less `build_plan()` tests, and `test_sandbox_isolation` monotonic timing.

---

## 4. Certification Sign-Off & Remaining Interactive Dry-Run Checklist

### Completion Status
- **All automated engineering, parity fixes, native `arm64` binary builds, release packaging, Docker builds, live `sudo` Chrome Managed Preferences + `restore_workstation.sh` recovery, live `IOBluetooth` blocking/restoration, live Chrome `158` student login/briefing/Monaco/Python execution, and GitHub pushes (`main`) are COMPLETE.**
- On any student Mac running `launch_exam_kiosk.sh` / `.command` with administrator (`sudo`) rights, all tab/app/Space/gesture switching, non-Chrome GUI apps (including Antigravity & AI tools), external sites via `/Library/Managed Preferences/`, Bluetooth/wireless audio, and shortcuts are enforced automatically during the exam and restored on completion (or via `restore_workstation.sh`).

### Remaining Manual / Interactive Desktop Testing (To Run on an Isolated Student Test Mac)
Run these final interactive checks as a real student on a dedicated test Mac (separate from your IDE/Docker host):
1. **Interactive Kiosk Launch & Full Student Exam Walkthrough (`launch_exam_kiosk.sh`):**
   - Run `launch_exam_kiosk.command` / `sudo bash ./launch_exam_kiosk.sh`, grant **Accessibility** permission in `System Settings > Privacy & Security > Accessibility`, log in as a student, write code/MCQ answers, test HTML/React previews, and submit cleanly — confirming automatic BYOD restoration of Dock, Trackpad, Hot Corners, Bluetooth, Volume, and Chrome Managed Preferences.
2. **Live Hardware Shortcuts, 2–3 ms Snapback & 4th-Strike Lock Verification:**
   - Test `Cmd+Tab`, `Cmd+Q`, `Cmd+H/M/W`, `Cmd+Space`, `Cmd+Shift+3/4/5`, `Ctrl+Arrows`, `F1–F20`, 3-finger/4-finger swipes, and window minimize; verify Warnings `1/3` -> `3/3` with Mac-only voice alerts, 4th-attempt workstation lock, and `ACCESSIBILITY_REVOKED` upon mid-exam permission removal.
3. **Live Camera & Crash Recovery Check:**
   - Verify awake FaceTime HD / Continuity Camera `getUserMedia` snapshot uploads and zero false `NO_FACE` alerts during normal exam typing.
   - Verify forced recovery via `sudo bash ./restore_workstation.sh --force` after killing the agent mid-exam.
4. **When Pulling onto Windows/Linux Hosts:**
   - *(Historical note — superseded by Sections 6 & 19–20, where `client_agent/dist/exam_proctor_agent_macos` is now built as a single `universal2` `arm64 + x86_64` binary with no Intel Python fallback required.)*
   - Run `git pull origin main && docker compose up -d --build` (or `npm --prefix frontend run build`) on Windows/Linux to activate all backend/frontend updates.

---

## 5. Post-Pull Cross-Platform Re-Verification (Commit `bca73e1`, 2026-12-03 18:35 IST)

- **Upstream Pull & Non-Regression Check:**
  - Pulled `bca73e1` (`Harden Windows/macOS/Linux agents, launchers, restore flows, voice TTS parity, and rebuild Win/Linux binaries`).
  - Confirmed `frontend/src/components/Student/StudentApp.jsx` (`!msg.agent_spoken`, `window.__uaiAgentOnline`), `frontend/src/hooks/useProctoring.js` (`!window.__uaiAgentOnline`), Windows launcher/unlock fixes, and Linux `finished*.flag` fixes remain completely intact.
- **Rebuilt Native macOS Binary & Release Packaging:**
  - Rebuilt `client_agent/dist/exam_proctor_agent_macos` (`Mach-O 64-bit executable arm64`, mode `755`, quarantine stripped):
    - Size: `8,435,504` bytes
    - SHA-256: `e76fc1d9eeda0ea16ce99f6a87f228cdd088c927a33b6d508cd318a0d2d1873e`
    - `./client_agent/dist/exam_proctor_agent_macos --help` -> exit `0`; `--preflight-check` -> exit `0` (`PREFLIGHT_OK`).
  - Rebuilt `release-assets/UAI_Exam_Kiosk_macOS.zip` (`8,319,564` bytes, SHA-256 prefix `4c5691144071910e`), containing `exam_proctor_agent` (`8,435,504` bytes, `0o755`), `launch_exam_kiosk.command`, `launch_exam_kiosk.sh`, `restore_workstation.sh`, and `README_INSTRUCTIONS.txt`.
  - Verified live Docker kiosk endpoints (`http://localhost:8080`, `User-Agent: UAIExamLauncher/macos`): `/api/kiosk/exam_proctor_agent_macos` (`200`, `8,435,504` bytes matching local binary), `/api/kiosk/download.zip?os=macos` (`200`, `8,469,022` bytes), `/api/kiosk/agent/proctor_agent.py` (`200`, `229,699` bytes), and `/api/kiosk/agent/proctor_agent_posix.py` (`200`, `181,671` bytes).
- **Script, Frontend & Automated Test Suites (`bca73e1` + rebuilt binary):**
  - `bash -n` on `launch_exam_kiosk.sh`, `restore_workstation.sh`, `build_agent_posix.sh`, `build_agent_unix.sh`, `stop_server.sh`, `docker-entrypoint.sh`: **PASS** (exit `0`).
  - `python3 tests/validate_frontend_and_system.py`: **PASS** (`PASSED: All React hooks across all JSX/JS files are properly imported!`).
  - `npm --prefix frontend run lint` (`oxlint`): **PASS** (`Found 0 warnings and 0 errors.` across 69 files).
  - `npm --prefix frontend run build`: **PASS** (`vite v8.3.5`, built 3,264 modules in `3.05s`).
  - **Host `pytest` Suite (`PATH="/opt/homebrew/bin:$PATH" python3 -m pytest tests -rs -q --tb=short`):** **701 passed, 26 skipped, 0 failed** (`161.12s`).
  - **Docker Linux Container `pytest` Suite (`docker exec uai-exam-server ... pytest /app/tests -rs -q --tb=short`):** **708 passed, 19 skipped, 0 failed** (`177.38s`).
  - **Live API & WebSocket Suite (`TEST_BASE_URL=http://localhost:8080 python3 backend/run_comprehensive_tests.py`):** **23/23 passed (100%), 0 failed**.
- **Live macOS Hardening & Google Chrome `158.0.8127.89` Checks:**
  - Verified Apple daemon allowlist (`CursorUIViewService.app`, `CoreParsec.framework/parsecd`, `UserNotificationCenter.app`, `CoreServicesUIAgent.app`) vs 3rd-party app blocking (`/Applications/Parsec.app/.../parsecd`, `/Applications/Cursor.app/.../Cursor`).
  - Verified `MacEventTap` & `mac_key_policy` rules (`Cmd+Shift+P` -> `DEVTOOLS_ATTEMPT`; `Cmd+Shift+]` / `[` and `Cmd+Opt+Right` / `Left` -> `TAB_SWITCH_ATTEMPT`; `EVENT_MAGNIFY=30`, `EVENT_SWIPE=31`), `_mac_fg_armed()` startup grace preventing false startup strikes before Chrome visibility/deadline, and 3-warning -> 4th-strike `MAC_SWITCH_LIMIT_LOCK` (`force_lock=True`).
  - Executed `sudo ./client_agent/dist/exam_proctor_agent_macos --policy apply --server http://localhost:8080 --state-dir ~/.uai_exam`: wrote 4 system + per-user `/Library/Managed Preferences/` Chrome/Edge plists; verified Chrome `158` loaded policies (`CFPreferencesCopyAppValue`, `403 Target is not inspectable` on CDP due to `DeveloperToolsAvailability=2`, `http://localhost:8080/` loaded, `https://chatgpt.com/` blocked from `NetworkDelegate`).
  - Verified live `_dock_lock()` + `PosixWatchdog.stop()` AND simulated unclean crash + `sudo bash ./restore_workstation.sh`: removed all `.json` state files (`dock_state.json`, `volume_state.json`, `bt_state.json`, `policy_state.json`) and `/Library/Managed Preferences/*.plist` targets; restored Dock (`autohide='0'`, `wvous-br-corner='14'`, `workspaces-auto-swoosh` removed), Stage Manager (`GloballyEnabled` removed), all Trackpad gestures (`2,2,2,2,2,2` + Bluetooth trackpad `2` + right-edge `3`), and Audio volume (`35`, unmuted `false`).
  - Verified live GUI Chrome `158` student E2E walkthrough: rejected `HeadlessChrome` (`Google Chrome Required`), then with real GUI Chrome `158` signed in as `MACTEST01`, entered exam (`ENTER LOCKDOWN & BEGIN EXAMINATION`), loaded Monaco + `xterm` (`main.py`), executed `print(6 * 7)`, observed `42`, and deleted temporary slot cleanly.

---

## 6. Universal2 Dual-Architecture Upgrade (Commit `1f380da`, 2026-12-03 19:36 IST)

- **Reason & `build_agent_posix.sh` Fix:**
  - Pulled `1f380da` (`Enable universal2 (arm64 + x86_64) macOS agent builds in build_agent_posix.sh`) to ship a single `universal2` fat binary in `UAI_Exam_Kiosk_macOS.zip` supporting both Apple Silicon (`arm64`) and Intel (`x86_64`) Macs without Python.
  - On initial run, PyPI only offered a single-arch `macosx_11_0_arm64` wheel for `psutil`, causing universal2 PyInstaller to reject `_psutil_osx.abi3.so` (`IncompatibleBinaryArchError`) and fall back to `arm64`.
  - Updated `build_agent_posix.sh` to compile `psutil` from source with `ARCHFLAGS="-arch arm64 -arch x86_64" --no-binary psutil` when `_psutil_osx*.so` is non-fat (falling back to binary wheels only if source build is unavailable). Rebuilt cleanly with `Detected universal2 Python (python3) - building fat arm64 + x86_64 Mach-O binary...` and zero fallback.
- **Rebuilt `universal2` Binary Metrics (`client_agent/dist/exam_proctor_agent_macos`):**
  - `file`: `Mach-O universal binary with 2 architectures: [x86_64:Mach-O 64-bit executable x86_64] [arm64:Mach-O 64-bit executable arm64]`
  - `lipo -archs`: `x86_64 arm64`
  - Size: `14,975,184` bytes (`chmod 755`, quarantine stripped)
  - SHA-256: `9fd8248de80b690145c95eec54c9784d20ff19830b29914da0c95f0b653b9662`
- **Dual-Architecture, Policy & Fallback Verification:**
  - Native `arm64`: `arch -arm64 ./client_agent/dist/exam_proctor_agent_macos --help` (exit `0`), `--preflight-check` (`ARM64_PREFLIGHT_OK=0`).
  - Rosetta 2 `x86_64` (`ROSETTA2_AVAILABLE=1`): `arch -x86_64 ./client_agent/dist/exam_proctor_agent_macos --help` (exit `0`), `--preflight-check` (`X86_64_PREFLIGHT_OK=0`).
  - Policy & cleanup: `sudo ./client_agent/dist/exam_proctor_agent_macos --policy apply --server http://localhost:8080 --state-dir ~/.uai_exam` (`4` plists written) -> `sudo bash ./restore_workstation.sh` (`RESTORE_CLEAN_OK`).
  - Python fallback path intact: `PYTHONDONTWRITEBYTECODE=1 python3 client_agent/proctor_agent.py --preflight-check` (`PY_PREFLIGHT_OK=0`) and `import proctor_agent, proctor_agent_posix` (`PY_FALLBACK_OK`).
- **Single-ZIP Packaging & Live Docker Server Verification:**
  - `python3 scripts/package_kiosk_releases.py` built a single macOS ZIP (`release-assets/UAI_Exam_Kiosk_macOS.zip`, `14,740,434` bytes, SHA-256 prefix `f4e8b5a007f29af8`) containing `exam_proctor_agent` (`14,975,184` bytes, SHA-256 `9fd8248d...`).
  - `docker compose up -d --build` -> `/api/health` (`200`), `HEAD /api/kiosk/exam_proctor_agent_macos` (`HTTP/1.1 200 OK`, `content-length: 14975184`), `GET /api/kiosk/download.zip?os=macos` (`15,008,702` bytes containing `exam_proctor_agent` `14,975,184` bytes, SHA-256 `9fd8248d...`).
- **Post-Final-Edit Test Counts (`build_agent_posix.sh` + `universal2` binary):**
  - `bash -n` (6 scripts): exit `0`; `oxlint`: `0` warnings, `0` errors (`69` files); `vite` build: `2.16s`; `validate_frontend_and_system.py`: `PASSED`.
  - **Host `pytest` (`tests`):** **`701 passed, 26 skipped, 0 failed`** (`168.79s`).
  - **Docker Linux `pytest` (`uai-exam-server` `/app/tests`):** **`708 passed, 19 skipped, 0 failed`** (`213.75s`).

---

## 7. Real-World M2 Student Testing Fixes (Pulled `78e7907`, 2026-12-03 23:14 IST)

- **Root Causes Diagnosed Live on Apple Silicon M2 (`macOS 26.6.2`):**
  1. **Stale Focus Polling & Cooperative Activation Ignored (`20–30s` Switch Lockout):**
     - `_mac_frontmost_bundle_id()` relied on `NSWorkspace.sharedWorkspace.frontmostApplication`, which freezes inside background threads (`_fast_foreground_loop`) that do not pump `NSRunLoop`/`CFRunLoop`.
     - `NSRunningApplication.activateWithOptions(3)` (`firstObject`) was silently ignored by macOS 14+/26 Cooperative Activation when another app (`TextEdit`/`Antigravity`) held focus (`ret=True`, app stayed unswitched).
  2. **Top-Edge Close / Minimize / Fullscreen Buttons Revealed on Cursor Hover:**
     - Moving the mouse cursor to `y <= 7px` in Chrome `--kiosk` triggers macOS fullscreen slide-down menu bar & Red/Yellow/Green window buttons.
  3. **Trackpad / Dock Restoration & Registration Error Surfacing:**
     - `launch_exam_kiosk.sh` waited `4s` after `SIGTERM` before `pkill -KILL` (killing `stop()` mid-`_dock_restore()`), `_apply_posix_dock_restore()` ran `killall cfprefsd` / `Dock` / `activateSettings -u` back-to-back without respawn settle or distributed Multitouch notifications, `restore_workstation.sh` skipped Dock/Trackpad reset if `dock_state.json` was missing even when gesture keys remained `0`, and `/api/agent/register` lacked `-A "UAIExamLauncher/macos"` + explicit HTTP/network error reporting.
- **Implemented Fixes:**
  1. **`client_agent/proctor_agent_posix.py`:**
     - Rewrote `_mac_frontmost_bundle_id()` to use `HIServices` `GetFrontProcess` + `ProcessInformationCopyDictionary` (`~0.1 ms` live in background threads, zero RunLoop dependency), keeping AppKit only as fallback.
     - Updated `_mac_instant_activate(target_pid)` + `_call_mac_instant_activate()` to target cached `_kiosk_chrome_pid` + all Chrome instances and invoke SkyLight `_SLPSSetFrontProcessWithOptions(psn, 0, 0x200)` in-memory (`< 1 ms`), plus added `_mac_force_activate()` / `_mac_force_activate_async()` (`open -b com.google.Chrome` + unminimize + `System Events`) inside `_fast_foreground_loop()` & `_check_foreground()`.
     - Added `mac_top_bar_pointer_action()` and mouse event interception (`EVENT_MOUSE_MOVED`, `LEFT/RIGHT_MOUSE_DRAGGED`, `LEFT/RIGHT_MOUSE_DOWN`) in `MacEventTap`: clamps cursor downward when `dy < 8px` (`y -> disp_y + 12px`) to prevent macOS menu-bar/titlebar reveal, and swallows clicks on `dy < 10px` and top-left `dx < 110px, dy < 44px` traffic-light buttons while preserving `.ide-top` controls.
     - Added `_mac_post_distributed_prefs_notifications()` and `_mac_reload_trackpad_and_dock()` (`0.35s` settle between `cfprefsd`, `Dock`, `activateSettings -u`, and distributed Multitouch notifications), and explicitly reset Dock/global override booleans before deleting absent keys in `_apply_posix_dock_restore()`.
  2. **`launch_exam_kiosk.sh` & `restore_workstation.sh`:**
     - Passed `-A "UAIExamLauncher/${PLATFORM}"` on `/api/agent/register` and printed exact HTTP/network failure details; increased `SIGTERM` grace wait in `cleanup()` to `10s`.
     - Added `0.35s` respawn settle in `restore_workstation.sh` plus stuck-lock detection (`defaults read ... == 0` / `mcx-expose-disabled == 1` / `workspaces-auto-swoosh == 0`) so lingering Trackpad/Dock locks are cleared via `defaults delete` even if `dock_state.json` was already removed.
  3. **`tests/test_cross_platform_agent.py`:**
     - Added `test_macos_top_bar_pointer_blocking_and_launchservices_snapback`.
- **Rebuilt `universal2` Binary & Live / Suite Verification (Post-Final-Edit):**
  - `client_agent/dist/exam_proctor_agent_macos`: `Mach-O universal binary` (`lipo -archs`: `x86_64 arm64`), **`14,980,768`** bytes, SHA-256 **`d422c4754d494f55afc4b77d82ebb13dfd914c1cf39a0e8cb980866d843eb33b`**.
  - `arch -arm64` `--preflight-check` (`0`), Rosetta 2 `arch -x86_64` `--preflight-check` (`0`), background-thread `TextEdit -> Google Chrome` snapback (`BG_THREAD_INSTANT_SNAPBACK` passed), stuck-Trackpad recovery via `restore_workstation.sh` (`tp=1`, `mcx=1` cleared), `release-assets/UAI_Exam_Kiosk_macOS.zip` (`15,016,021` bytes served live via Docker `/api/kiosk/download.zip?os=macos` with exact binary SHA-256 `d422c475...`).
  - **Host `pytest` (`tests`):** **`703 passed, 26 skipped, 0 failed`** (`153.51s`).
  - **Docker Linux `pytest` (`uai-exam-server` `/app/tests`):** **`710 passed, 19 skipped, 0 failed`** (`154.76s`).

---

## 8. Chrome Kiosk, Top-Bar Notch Blocking, Sequential Voice & Restore UX Audit (2026-12-04 00:05 IST)

- **Root Causes Diagnosed Live on Apple Silicon M2 (`macOS 26.6.2`, Chrome `158.0.8127.89`):**
  1. **Chrome `--kiosk` Ignored Fullscreen on macOS (`(22, 55, 1200x817)`):**
     - Chrome 158 on macOS ignores `--kiosk` fullscreen and opens a standard `1200x817` window with traffic lights + menu bar visible.
     - Launching macOS Chrome with `--app="$KIOSK_URL" --start-fullscreen --noerrdialogs` enters true macOS native fullscreen `(0, 33, 1470x923)` with zero tab strip and zero address bar.
  2. **Notched Top-Edge Slide-Down Menu Bar & `MacEventTap.close()` ARM64 `SIGSEGV`:**
     - On M2 MacBook Air (`NSScreen.safeAreaInsets.top == 32.0`, menu bar height `33.0`), macOS slides down Control Centre + Chrome's `(0, 33, 1470, 32)` Red/Yellow/Green titlebar whenever cursor `y <= 33.0`. The previous static `dy < 8.0 -> 12.0` clamp remained inside the notch reveal zone, did not support multi-display bounds, and tapped `kCGSessionEventTap=1`.
     - `MacEventTap.close()` previously opened a fresh `ctypes.CDLL` handle without `argtypes`, truncating `tap_ref` on 64-bit ARM64 (`SIGSEGV` exit `139`, causing `"Python quit unexpectedly"` on tap teardown) and accessed `self._tap` inside `TAP_DISABLED_USER` after clearing it.
  3. **Simultaneous Overlapping Voice Warnings:**
     - `PosixWatchdog._speak()` spawned concurrent daemon `say` threads with no queue (`force=True` warnings spoke on top of each other), and browser `VoiceAnnouncer.speak()` (`frontend/src/services/voice.js`) called `this.synth.cancel()` mid-sentence and spoke alongside macOS `say` on lock events.
  4. **Launch (`sudo`/UID) & Failed-Launch Restore UX:**
     - If launched with `sudo bash ./launch_exam_kiosk.sh`, the macOS agent previously ran as `root` outside the Aqua GUI session (mismatching user Accessibility TCC & leaving root-owned state/profile locks), and `cleanup()` deleted `restore_workstation.sh` on 5-crash exit (`FAST_FAILS -ge 5`).
- **Implemented Fixes:**
  1. **`client_agent/proctor_agent_posix.py`:**
     - Added `_mac_screen_notch_insets()` + dynamic active-display tracking (`CGGetActiveDisplayList` + per-display `safeAreaInsets.top`) passing `(trigger_h=36.0, clamp_y=39.0)` on notched displays and `(8.0, 12.0)` otherwise, installed `MacEventTap` at `kCGHIDEventTap=0` (session `1` fallback), swallowed paired `MouseUp` after blocked clicks, warped initial cursor out of top edge, wrapped `NSEvent` in `NSAutoreleasePool`, fixed `MacEventTap.close()` ARM64 `argtypes` + `TAP_DISABLED_USER` guard, added `--app=...+--start-fullscreen` in `is_kiosk_chrome_process`, extended startup grace deadline to `25s`, and replaced concurrent `say` threads in `PosixWatchdog._speak()` with a strict sequential FIFO worker (`_speech_queue`, `RLock`, `_drain_speech_queue`).
  2. **`frontend/src/services/voice.js`, `StudentApp.jsx`, `StudentMCQView.jsx`:**
     - Replaced `synth.cancel()` in `VoiceAnnouncer` with sequential FIFO queue `_queue` + `_drainNext()` and `_hasAnnouncedLock` lock dedup (reset on `uai:unlock`); gated `announceQuarantineLock()` when macOS native `say` is online (`!(isMac() && window.__uaiAgentOnline)`).
  3. **`launch_exam_kiosk.sh`, `restore_workstation.sh`, `scripts/package_kiosk_releases.py`, `backend/main.py`, `PreExamBriefing.jsx`, `UnlockPortal.jsx`:**
     - Switched macOS Chrome launch to `--app="$KIOSK_URL" --start-fullscreen --noerrdialogs` (keeping Linux `--kiosk`), ensured macOS agent/`--check-ax` execute inside `run_as_user` (`launchctl asuser`), stripped `com.apple.quarantine` in `$HERE`, fixed `PROFILE_DIR` root-leftover cleanup, preserved recovery scripts if `FAST_FAILS -ge 5`, added distributed Multitouch notifications in `restore_workstation.sh` fallback, bundled double-clickable `Restore_Student_Mac.command` (`bash ./restore_workstation.sh --force`) into `UAI_Exam_Kiosk_macOS.zip` & backend ZIP generator, and clarified non-`sudo` launch + restore instructions.
- **Post-Final-Edit Build & Verification:**
  - `bash -n` (`4` scripts): exit `0`; `oxlint`: `0` warnings/`0` errors; `vite build`: `2.12s`.
  - `client_agent/dist/exam_proctor_agent_macos`: `Mach-O universal binary` (`x86_64 arm64`), **`14,987,984`** bytes, SHA-256 **`7ec90945ac8e979cb51a3de8fc475889d4d88ef99fe5474b7fdb8fa31ffbe44a`**.
  - Native `arm64 --preflight-check` (`0`), Rosetta 2 `arch -x86_64 --preflight-check` (`0`), `release-assets/UAI_Exam_Kiosk_macOS.zip` (`14,756,103` bytes), live Docker `/api/kiosk/download.zip?os=macos` verified matching `7ec90945...` + `Restore_Student_Mac.command`.
  - Live M2 Chrome `--app=http://localhost:8080/?kiosk=1 --start-fullscreen --noerrdialogs` + real `MacEventTap`: `_mac_screen_notch_insets` returned `{1: 32.0}`, hovering `y = 35, 25, 10, 0` kept top toolbar & Control Centre hidden (`alpha = 0.0`), and teardown exited `0` cleanly with zero crash.
  - **Host `pytest` (`tests`):** **`704 passed, 26 skipped, 0 failed`** (`160.31s`).
  - **Docker Linux `pytest` (`TMPDIR=/app/.test_tmp` on executable `/app`):** **`696 passed, 34 skipped, 0 failed`** (`119.17s`).
  - *(Local work ready; NOT pushed to `origin/main` yet per user request.)*

---

## 9. Round-2 M2 Live Feedback Fixes: Zero-Lag Top-Edge Pointer, Pre-Exam Gating & Anomaly Sync (2026-12-04 01:00 IST)

- **Root Causes Diagnosed in Round 2 Live Testing:**
  1. **Top-Edge Cursor Lag (`250 ms` HID Suppression + `120 Hz` IPC in `tap_cb`):**
     - `MacEventTap.run()` called `CGWarpMouseCursorPosition(pt)` on every `MouseMoved` event near the top strip (`dy < trigger_h`), triggering CoreGraphics' default `0.25s` local HID suppression freeze (`CGSetLocalEventsSuppressionInterval`), while calling `self.is_browser_fg()` (`GetFrontProcess`) at `120 Hz`.
  2. **Pre-Exam Voice Warnings & Zero Backend Anomalies While Entering Credentials:**
     - `Watchdog` did not gate native strike/voice tracking on server heartbeat `status == "ACTIVE"`, so typing credentials (`status == "REGISTERED"`) could speak warnings 1..3 and exhaust `_mac_switch_strikes` before the exam started while `exam_service.py` downgraded pre-exam telemetry to `INFO` (`0` points).
     - Furthermore, macOS blocked-shortcut switch strikes emitted `TAB_SWITCH_ATTEMPT`, whose default `EVENT_CATALOG` entry was `("INFO", 0)`, causing active-exam `Cmd+Tab`/`Cmd+T` attempts to log `0` anomalies even while counting toward lock.
- **Implemented Fixes:**
  1. **`client_agent/proctor_agent_posix.py`:**
     - Called `CGSetLocalEventsSuppressionInterval(0.0)` at `MacEventTap.run()` startup, cached `is_browser_fg()` for `50 ms`, updated pointer location smoothly via `CGEventSetLocation`, and throttled `CGWarpMouseCursorPosition` to `<= ~7 Hz` (`0.15s`).
     - Gated `_record_mac_switch_strike()`, `_on_block()`, `_speak()`, and `_mac_fg_armed()` behind `_is_exam_active()`.
  2. **`client_agent/proctor_agent.py` & `backend/main.py`:**
     - Added `_exam_started` state on `Watchdog` (`None` in standalone unit tests, initialized `False` inside `Watchdog.start()`), flipping `True` only when `/api/agent/heartbeat` reports `status == "ACTIVE"` and `not is_paused` (resetting `_mac_switch_strikes`, `_mac_switch_locked`, and `_has_announced_lock` cleanly upon entering `ACTIVE`, and polling at `1.0s` pre-exam).
  3. **`backend/exam_service.py`:**
     - Promoted active-exam macOS agent switch strikes (`platform == "macos"` and `switch_warning_count > 0` for `TAB_SWITCH_ATTEMPT` / `KEYBOARD_TRAP_BLOCKED` / `FOREGROUND_APP_CHANGED` / `WINDOW_MINIMIZED`) to `HIGH` (`2` violation points), while keeping Warnings 1..3 -> 4th-strike `MAC_SWITCH_LIMIT_LOCK` (`force_lock=True`).
- **Post-Final-Edit Build & Verification:**
  - `client_agent/dist/exam_proctor_agent_macos`: `Mach-O universal binary` (`x86_64 arm64`), **`14,988,496`** bytes, SHA-256 **`99225fcd2809e743d5722b0f69c807cc4eb61f1bde5ff1d93b5cb81333f8d42d`**.
  - Native `arm64 --preflight-check` (`0`), Rosetta 2 `arch -x86_64 --preflight-check` (`0`), `release-assets/UAI_Exam_Kiosk_macOS.zip` (`14,756,775` bytes).
  - Live `MacEventTap` + Chrome `--app=data:... --start-fullscreen --noerrdialogs`: **120** top-edge `MouseMoved` events completed in **`1.53 ms` (`0.013 ms/event`)** with top bars hidden (`[]`).
  - Targeted suites (`test_cross_platform_agent.py` + `test_voice_announcer_and_communication.py` + `test_pre_exam_sanitation_and_anomaly_suppression.py`): **`182 passed, 0 failed`** (`19.59s`); broadened kiosk/script/download batch: **`268 passed, 4 skipped`** (`21.94s`).
  - **Full Host `pytest` (`python3 -m pytest -q`, with Docker stopped):** **`689 passed, 41 skipped, 0 failed`** (`112.99s`; skips = 17 Windows-only tests + host-absent Docker DB/sandbox toolchains).

---

## 10. Post-75-Student Live Audit: Cross-Platform Fixes & Pending Physical macOS Verification (Commits `076faf6` & `c38cddd`)

Following live classroom testing (~75 students) and anomaly/screenshot telemetry inspection, two commits (`076faf6`, `c38cddd`) were implemented, verified on Windows/Docker Linux, and pushed to `origin/main`. **Physical macOS re-verification and rebuilding the Mach-O binary remain pending on a real Mac.**

- **Fixes Implemented in `076faf6` & `c38cddd`:**
  1. **Trackpad Gestures, Spaces & Tab-Switch Prevention (`client_agent/proctor_agent_posix.py`, `launch_exam_kiosk.sh`, `restore_workstation.sh`):**
     - Expanded `MacEventTap` interception to cover gesture/swipe/magnify/rotate event types (`19`, `20`, `29`, `30`, `31`, `33`).
     - Hardened `_dock_lock()` / `_apply_posix_dock_restore()` to apply and cleanly revert `-currentHost` Apple trackpad gesture preferences, Dock expose/Mission Control settings, Chrome trackpad swipe navigation preferences, and lossless `com.apple.symbolichotkeys` backup/restore.
     - Enforced extra Chrome tab closure (`count of tabs of w > 1`) in addition to foreground Chrome reactivation.
  2. **Expanded macOS Shortcut Blocking & Unconditional Paste Lock (`client_agent/proctor_agent_posix.py`, `frontend/src/hooks/useProctoring.js`):**
     - `mac_key_policy` expanded to cover `Ctrl+1..9` / `Ctrl+0` / `Ctrl+Arrows`, `Opt+Tab`, `Cmd+Ctrl+Q`, `Ctrl+Space`, `Opt+Space`, `Cmd+Shift+F`, `Ctrl+F2..F8`, `F1..F20`, `Cmd+Shift+3/4/5/6`, plus unconditional `Cmd+V` / `Ctrl+V` / `Shift+Insert` blocking (keeping `Ctrl+C` functional for terminal `SIGINT` infinite-loop interruption).
     - `useProctoring.js` blocks `Cmd+V` / `Ctrl+V` / `Shift+Insert` unconditionally while keeping `Ctrl+C` active.
  3. **MacBook Detection & HTTP LAN Camera/Entry (`frontend/src/services/api.js`, `client_agent/proctor_agent_posix.py`, `launch_exam_kiosk.sh`, `WebcamCapture.jsx`, `PreExamBriefing.jsx`, `StudentApp.jsx`):**
     - Updated `detectPlatform()` so MacBooks (including Touch Bar models) are detected cleanly on macOS rather than misclassified.
     - Added Chrome/Chromium policy keys (`VideoCaptureAllowed`, URL allowlists) via `build_browser_policy`, `--unsafely-treat-insecure-origin-as-secure` + `--use-fake-ui-for-media-stream` + stale `Singleton*` lock cleanup in `launch_exam_kiosk.sh`, and frontend `CAMERA_BLOCKED` reporting.
  4. **Idle Virtual Camera Noise vs. Active Virtual Camera (`backend/exam_service.py`, `client_agent/proctor_agent_posix.py`):**
     - `detect_virtual_camera_status()` distinguishes installed/idle DAL plugins (`VIRTUAL_CAMERA_DRIVER_REGISTERED`, `INFO`, `0`) from active virtual camera usage (`VIRTUAL_CAMERA_DETECTED`, `+5`, gated by a 300s backend cooldown), while `backend/exam_service.py` preserves `"AUTO_LOCKED"` on inactive state without `pre_exam: true`.
  5. **Sequential Cancellable TTS Queue (`client_agent/proctor_agent_posix.py`, `frontend/src/services/voice.js`):**
     - Enforced strict single-utterance-at-a-time speech playback with issue-scoped cancellation (`_cancel_speech` / `killall say` and `VoiceAnnouncer.cancelByIssue()`) so resolved anomalies immediately abort pending/queued warnings.
  6. **Pre-Exam App Cleanup & Daemon Filtering (`client_agent/proctor_agent_posix.py`, `launch_exam_kiosk.sh`):**
     - Added `--preclean` pre-launch mode (`preclean_posix()`) invoked before browser launch in `launch_exam_kiosk.sh`, and excluded non-GUI macOS background daemons (not in `_mac_running_regular_apps`) from false foreground/process anomaly noise.
  7. **Concluded Exam Timer Freeze (`backend/exam_service.py`, `CandidateDrawer.jsx`, `MonitorTab.jsx`):**
     - `ExamService.timing()` freezes timing at `submitted_at`/`completed_at` with `"stopped": True` once a candidate or slot finishes.

- **Pre-Doc-Edit Automated Verification on `c38cddd` (Windows Host & Docker Linux):**
  - Frontend: `npx oxlint src` (`0` warnings, `0` errors), `npm run build` (`vite build` in `4.14s`).
  - Windows `pytest tests -q`: **`732 passed, 10 skipped, 0 failed`** (`257.62s`).
  - Docker Linux `pytest /app/tests -q`: **`721 passed, 21 skipped, 0 failed`** (`240.84s`).
  - Targeted agent/cross-platform/voice/download tests: **`250 passed, 4 skipped`**.

- **Pending Actions for the Mac Team (Requires Physical macOS Hardware):**
  1. **Mach-O Binary Rebuild & Package Refresh:** Run `bash build_agent_posix.sh` on macOS (to rebuild `client_agent/dist/exam_proctor_agent_macos` from `c38cddd+`) and run `python3 scripts/package_kiosk_releases.py` to refresh `release-assets/UAI_Exam_Kiosk_macOS.zip` + `.sha256`.
  2. **Multi-Version macOS Live Audit (Ventura / Sonoma / Sequoia; Apple Silicon `arm64` & Intel `x86_64`):**
     - Verify sub-100ms automatic window refocus back to Chrome after any Space/Dock/notification/app focus steal.
     - Verify zero trackpad escape across 3/4-finger swipes, pinch/spread Mission Control/Show Desktop gestures, Dock hot-corners, Stage Manager, and multi-display Spaces.
     - Verify all macOS shortcuts + paste lock (`Cmd+V`/`Ctrl+V`/`Shift+Insert` blocked; `Ctrl+C` SIGINT preserved) with real `CGEventTap` (`Accessibility` + `Input Monitoring` TCC prompts/permissions).
     - Verify HTTP LAN access, macOS Sequoia **Local Network** permission UX (`Privacy & Security -> Local Network -> Google Chrome`), and webcam capture streaming to Faculty/Admin monitor portals.
     - Verify `--preclean` terminates prohibited user apps cleanly before Chrome kiosk starts, sequential `say` + browser `VoiceAnnouncer` never overlap and cancel cleanly when fixed, and `bash ./restore_workstation.sh --force` / `Restore_Student_Mac.command` restores all user preferences losslessly.

---

## 11. Post-`f51edbd` Deep macOS Audit, ABI/Sequoia/TCC Fixes, Live M2 + Rosetta `x86_64` Verification & Mach-O Rebuild (2026-12-04 15:00 IST)

After pulling `origin/main` through `f51edbd` (`076faf6`, `c38cddd`, `f51edbd`), audited all macOS agent, launcher, frontend, packaging, and restore code paths, fixed real macOS/Intel/Sequoia/Sonoma gaps, rebuilt the `universal2` Mach-O binary, refreshed `release-assets/`, and verified live on Apple Silicon M2 (`macOS 26.6.2`, Build `25G83`, `arm64`) plus Rosetta 2 `arch -x86_64`.

- **Key Bugs & Gaps Fixed:**
  1. **Intel `x86_64` ABI (`objc_msgSend_stret`) Fix (`client_agent/proctor_agent_posix.py`):**
     - `_mac_screen_notch_insets()` previously invoked `objc_msgSend` for the 32-byte `_NSEdgeInsets` struct return (`safeAreaInsets`), which breaks on SysV `x86_64` ABI (`> 16 bytes` requires `objc_msgSend_stret`). Routed `x86_64`/`amd64`/`i386` through `objc_msgSend_stret`, and verified live on both `arm64` (`{1: 32.0}`) and Rosetta 2 `arch -x86_64` (`{1: 32.0}`, exit `0`).
  2. **`sudo --policy restore` `symbolichotkeys` Permissions (`client_agent/proctor_agent_posix.py`):**
     - `tempfile.NamedTemporaryFile()` created `0600` root-owned temp plists before running `defaults import com.apple.symbolichotkeys` as the desktop user (`launchctl asuser ... sudo -u $REAL_USER`), which failed silently under `euid == 0`. Added `os.chmod(tmp_plist, 0o644)` in both `_dock_lock()` and `_apply_posix_dock_restore()`.
  3. **macOS `Fn`/Globe & Sequoia Window Tiling Shortcuts + Gesture Tap Coverage (`client_agent/proctor_agent_posix.py`, `restore_workstation.sh`):**
     - Added `MAC_FN = 0x800000` (`mac_key_policy`) blocking Sequoia Window Tiling (`Ctrl+Fn+F/C/R/Return/Arrows/Home/End`, `Ctrl+Opt+Arrows/Return`), Globe shortcuts (`Fn+H/F/C/N/A/E/D/Q/M`), and `Ctrl+Home/End` while keeping plain `Ctrl+C` terminal `SIGINT` intact.
     - Added `EVENT_ROTATE` (`18`), `EVENT_OTHER_MOUSE_DOWN` (`25`), `EVENT_OTHER_MOUSE_UP` (`26`), `EVENT_SMART_MAGNIFY` (`32`), and `EVENT_PRESSURE` (`34`) to `MacEventTap`.
     - Locked and cleanly restored `com.apple.WindowManager` (`GloballyEnabled`, `EnableStandardClickToShowDesktop`, `EnableTilingByEdgeDrag`, `EnableTopTilingByEdgeDrag`, `EnableTiledWindowMargins`, `EnableTilingOptionAccelerator`), Magic Mouse swipe domains (`com.apple.AppleMultitouchMouse`, `com.apple.driver.AppleBluetoothMultitouch.mouse`), and expanded `_MAC_SPACES_SYMBOLIC_HOTKEY_IDS` (`28..37`, `60..65`, `79..82`, `118..127`, `160`, `164`, `184`, `190`). Aligned `restore_workstation.sh` (`sleep 8`, `-currentHost`, `WindowManager`, Magic Mouse, matching CoreFoundation distributed notifications).
  4. **Browser Window/Tab Guard, Pre-Exam Camera/Clean & OBS `CMIOExtension` (`client_agent/proctor_agent_posix.py`):**
     - Tightened `_close_blacklisted_browser_windows()` (`keepIdx` forward scan defaulting to `tab 1` so exam tab 1 is never accidentally closed; removed overly broad `"Exam"` substring matching `"example"`; added `as_user=True`).
     - Added word-boundary `_POSIX_VCAM_PROCESS_RE` (avoiding false positives on `"observer"`/`"obsd"`) and `/Library/SystemExtensions` scan for macOS 13+ / OBS 30+ `CMIOExtension` plugins; fixed `preclean_posix()` `rem += 1` + `PROTECTED` guard; skipped pre-exam `capture_webcam_frame()` on macOS (`not self._is_exam_active()`) so Terminal does not pre-empt Chrome's Camera TCC grant.
  5. **Instant Focus Check, Sequenced Cancellable `say`, & Frontend/Launcher Polish (`proctor_agent_posix.py`, `useProctoring.js`, `voice.js`, `api.js`, `PreExamBriefing.jsx`, `launch_exam_kiosk.sh`, `backend/main.py`, `scripts/package_kiosk_releases.py`, `README.md`):**
     - Verified `_mac_instant_activate()` returns `_mac_frontmost_bundle_id() == "com.google.Chrome"` if `activateWithOptions:` succeeds cooperatively without SkyLight `_SLPSSetFrontProcessWithOptions`.
     - Tracked `self._speech_proc` under `_speech_lock` for targeted `say` cancellation without killing unrelated concurrent utterances; added `45 ms` WebKit `synth.cancel()` drain delay and preserved `issueKey` on `_pendingSpeech` in `voice.js`.
     - Fixed `useProctoring.js` macOS `Cmd` modifier check (`!MAC && (e.key === 'Meta' || e.metaKey)`) so `Cmd+C`/`Cmd+S` never trip Windows-key voice alerts, allowed `Opt+Left/Right` inside `.monaco-editor`, added `F13..F20`, hardened `detectPlatform()` for macOS touch monitors (`chPlat !== 'macos'`), surfaced macOS 15+ Local Network & Camera guidance in `api.js`, `PreExamBriefing.jsx`, `launch_exam_kiosk.sh`, `backend/main.py`, and `package_kiosk_releases.py`, and cleaned stale `Restore_Student_Mac.command` doc/rm refs while keeping student ZIPs cleanly limited to `launch_exam_kiosk.sh` + `restore_workstation.sh`.

- **Live Physical M2 (`macOS 26.6.2`) & Post-Final-Edit Build Verification:**
  - **Chrome Snapback Latency (`_mac_instant_activate`):** Stealing focus via TextEdit & Finder snapped `com.google.Chrome` back to foreground in **`26.35 ms`**, **`4.96 ms`**, and **`12.08 ms`** (all well under the 100 ms target).
  - **Live `MacEventTap` (`kCGHIDEventTap`) + Notch Clamp:** `AXIsProcessTrusted() == True`, `tap.ok == True` (`has_tap_handle == True`), notch `safeAreaInsets.top == 32.0` clamped `(400, 12) -> (400.0, 39.0)` cleanly on both native `arm64` and Rosetta 2 `arch -x86_64`.
  - **Lossless Dock / Trackpad / `-currentHost` / Magic Mouse / `WindowManager` / `symbolichotkeys` Lock & Restore:** Pre-lock vs post-restore defaults snapshot diff = **`{}`** (`0` lingering overrides).
  - **Live Speech Cancel & Non-GUI Filter:** `process_snapshot` = `682` procs, `regular_gui_apps` = `7`, `vcam = ('', False)`, background daemons ignored (`_is_sanitized == True`), `_cancel_speech("focus")` killed PID `3236` cleanly while advancing queued `lock` `say` PID `3237`.
  - **Frontend UA Matrix & Build (`Node v26.14.0`, `oxlint`, `vite`):** Apple Silicon Chrome & Touch-display macOS Chrome (`chPlat='macos'`) -> `'macos'` (`allowed: true`); Safari desktop -> `'macos'` (`allowed: false`); iPadOS spoof & iPhone -> `'unsupported'`. `npm run lint` (`0` warnings, `0` errors), `vite build` (`2.28 s`).
  - **Universal2 Mach-O Binary & Release Assets:**
    - `client_agent/dist/exam_proctor_agent_macos`: `Mach-O universal binary` (`x86_64 arm64`), **`15,010,128`** bytes, SHA-256 **`64987e822c2bdace74e56ef571d405bb7f83da1d66808ddfd76ce0c4926a7632`**.
    - Both native `arm64 --preflight-check` and Rosetta 2 `arch -x86_64 --preflight-check` exited **`0`**.
    - `release-assets/UAI_Exam_Kiosk_macOS.zip`: **`14,780,156`** bytes, SHA-256 **`0f806b3ad2993caa...`** (`SHA256SUMS.txt` regenerated).
  - **Test Suites:**
    - Targeted suites (`test_cross_platform_agent.py`, `test_voice_announcer_and_communication.py`, `test_cross_platform_downloads.py`, `test_client_agent_and_scripts.py`): **`252 passed, 3 skipped, 0 failed`** (`23.24 s`).
    - Full non-Docker host suite (`python3 -m pytest tests/ --ignore=tests/test_docker_comprehensive.py --ignore=tests/test_docker_privilege_and_runtime.py -q`): **`701 passed, 42 skipped, 0 failed`** (`116.94 s`; Docker-specific suites ignored on host with Docker stopped, plus Windows/Linux OS-specific skips).
  - **Hardware Scope Note:** Verified directly on physical Apple Silicon M2 (`macOS 26.6.2`) + Rosetta 2 (`arch -x86_64`); separate physical Intel hardware and standalone Ventura 13 / Sonoma 14 / Sequoia 15 boots were not separately available on this bench.

---

## 12. Multi-Agent Re-Verification: Same-PID Tab Switching, Hardware Keys, `AXUIElement` & Standalone `restore_workstation.sh` (2026-12-04 15:20 IST)

Prompted by production telemetry showing Mac users switching Chrome tabs in between checks and workstation settings remaining restricted on a test laptop, three independent research subagents re-audited key/gesture/policy escapes, focus/AppleEvents/anomaly escalation, and `restore_workstation.sh`. Every gap found was fixed and live-verified on hardware.

- **Critical Root Causes Found & Eliminated:**
  1. **Same-PID Chrome Tab Switching & `window.__uaiAgentOnline` Bypass (`frontend/src/hooks/useProctoring.js`):**
     - `onVis` previously skipped `handleMacSwitchEscalation()` whenever `window.__uaiAgentOnline` was `true`, assuming the native agent caught every switch—while `_fast_foreground_loop()` only saw `bid == "com.google.Chrome"` for intra-Chrome tab switches. Removed the `__uaiAgentOnline` gate on `document.hidden` (`onVis`), added a `BroadcastChannel('uai_exam_kiosk')` duplicate-tab detector, added `pagehide`, fixed the `IFRAME` `activeElement` blur blind spot (`1.2 s` re-check + `2.8 s` poll backstop), added `click`/`auxclick` link new-tab blocking, added `Cmd+0..9`, `Cmd+[/]`/`{/}`, ``Cmd+` ``, `Cmd+,`, `Cmd+Backspace`, `'y'`, `'f'`, excluded `.ovl-card` from Escape modal bypass, blocked `Cmd+H` inside Monaco on macOS, reset strikes inside `onUnlocked`, and passed `force_lock: true` on `LOCKDOWN_THRESHOLD_EXCEEDED`.
     - Updated [PdfViewer.jsx](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/frontend/src/components/Student/PdfViewer.jsx) (`#toolbar=0&navpanes=0`), [webviewUtils.js](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/frontend/src/services/webviewUtils.js), [StudentApp.jsx](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/frontend/src/components/Student/StudentApp.jsx) (pre-exam kiosk link/tab traps), [StudentView.jsx](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/frontend/src/components/Student/StudentView.jsx), and logged `set_lock` failures in [backend/main.py](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/backend/main.py).
  2. **Automation TCC (`-1743`) Silent Failures & Chrome Multi-Window Escape ([proctor_agent_posix.py](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/client_agent/proctor_agent_posix.py)):**
     - `_close_blacklisted_browser_windows()` previously depended solely on AppleEvents (`System Events` + `Google Chrome`), silently failing on `-1743` if Automation TCC was denied, while also whitelisting empty/`"Untitled"` windows. Added `_mac_chrome_window_count()` (`CGWindowListCopyWindowInfo`, requiring zero Automation/Screen Recording TCC — catching and fixing a 64-bit `CFRelease.argtypes = [c_void_p]` `SIGSEGV` during live hardware testing!) and `_mac_ax_cleanup_chrome_windows()` (`AXUIElementCreateApplication` under already-verified Accessibility TCC) to close extra Chrome windows immediately, logged `-1743` via `AUTOMATION_PERMISSION_DENIED`, wired extra-window/tab closure into `_record_mac_switch_strike()`, and added `"AllowFileSelectionDialogs": False`, `"DownloadBubbleEnabled": False`, `"DefaultNotificationsSetting": 2`, `"SavingBrowserHistoryDisabled": True`, `"ShowHomeButton": False`, `"TabCompareSettings": 2`, and `"NewTabPageLocation": origin` in `build_browser_policy()`.
  3. **Top-Row Hardware Keys, `kCGEventFlagsChanged` Globe Key, Non-QWERTY Layouts & Tap Auto-Repeat ([proctor_agent_posix.py](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/client_agent/proctor_agent_posix.py), [launch_exam_kiosk.sh](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/launch_exam_kiosk.sh)):**
     - Blocked Apple hardware media-mode keycodes (`160` Mission Control, `131` Launchpad, `177` Spotlight, `130` Dashboard, `144`/`145` Brightness, `176` Dictation, `178` DND, `179` Globe), added `EVENT_FLAGS_CHANGED` (`12`) + `com.apple.HIToolbox` (`AppleFnUsageType`, `AppleDictationAutoEnable`), added layout-independent `CGEventKeyboardGetUnicodeString` character checks (catching `Cmd+Q`/`Cmd+W`/`Cmd+V` on AZERTY/Dvorak/QWERTZ + ISO `Cmd+§` + Keypad `0..9` + `Cmd+[/]` + `Cmd+Shift+S` + `Cmd+.`), ignored key auto-repeat flood (`kCGKeyboardEventAutorepeat`) cleanly, blocked `Cmd+Click`/`Ctrl+Click`/right-click/middle-click (`base_mask`) in Chrome exam foreground, recovered `CGEventTapIsEnabled` in the runloop, checked `AXIsProcessTrusted` every `~2s`, and started the agent **before** Chrome in `launch_exam_kiosk.sh` with `TabSearch,DownloadBubble,DownloadBubbleV2,SideBySide,TabOrganization,HistoryEmbeddings,ProductSpecifications,Glic` disabled.
  4. **Standalone `restore_workstation.sh` & Root-Session Bluetooth Recovery ([restore_workstation.sh](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/restore_workstation.sh), [proctor_agent_posix.py](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/client_agent/proctor_agent_posix.py)):**
     - Added stock macOS JXA (`osascript -l JavaScript`) recovery requiring zero Python/agent binary for `symhotkeys:xml` / disabled stock hotkeys (`28..37, 64, 65, 79..82, 160, 184, 190` while leaving `60, 61, 164` untouched), user-session Bluetooth (`IOBluetoothPreferenceSetControllerPowerState(1)`), `volume_state.json`, and `NSDistributedNotificationCenter` reloads; added `autohide`/`autohide-delay >= 10`/`showAppExposeGestureEnabled`/`showLaunchpadGestureEnabled`/`showDesktopGestureEnabled`/`WindowManager GloballyEnabled`/`HIToolbox`/`com.google.Chrome` swipe checks; fixed `run_as_user` (`-H`, `HOME=$REAL_HOME`, preserving `SUDO_USER`); fixed root-context Bluetooth restore in `restore_posix_dock_state()`.

- **Post-Final-Edit Build & Verification Results:**
  - `MacEventTap` (`EVENT_FLAGS_CHANGED` + `CGEventKeyboardGetUnicodeString` + `CGEventTapIsEnabled`): **`ok=True`**.
  - Live `AXUIElement` 2-window cleanup on real scratch Chrome: `base=2 before=4 ax_closed=1 after=3`.
  - Live `HIToolbox` (`AppleFnUsageType=0`) + Dock/Trackpad/WindowManager/Magic Mouse/symhotkeys lock & restore: pre vs post diff **`{}`**.
  - Frontend: `npm run lint` (`0 warnings, 0 errors`), `vite build` (`2.04 s`).
  - `client_agent/dist/exam_proctor_agent_macos`: `Mach-O universal binary` (`x86_64 arm64`), **`15,018,272`** bytes, SHA-256 **`304eb9760ebb656818b63fca974b0d6afbbbd51cf3f95353764f27b46e70b130`**. Native `arm64` and Rosetta 2 `arch -x86_64 --preflight-check` both exited **`0`**.
  - `release-assets/UAI_Exam_Kiosk_macOS.zip`: **`14,789,663`** bytes (`18d5825be23e2214...`), `restore_workstation.sh`: **`27,859`** bytes.
  - Targeted suites: **`257 passed, 3 skipped, 0 failed`** (`22.78 s`).
  - Full non-Docker host suite (`python3 -m pytest tests/ --ignore=tests/test_docker_comprehensive.py --ignore=tests/test_docker_privilege_and_runtime.py -q`): **`702 passed, 42 skipped, 0 failed`** (`115.86 s`).

---

## 13. Iterative Cross-Version Audit (macOS 12–26, `arm64` + Intel `x86_64`), Apple Docs, `Dockerfile` & Host Restore Verification (2026-12-04 17:50 IST)

After `e312320`, two additional research subagents + Apple Developer documentation review + `otool -l` Mach-O binary inspection + Docker build verification uncovered subtle regressions and edge cases, all of which were fixed, rebuilt, and verified:

- **Additional Bugs & Regressions Fixed After `e312320`:**
  1. **`AXUIElement` Exam Window Matching & Chrome PID Fallback (`client_agent/proctor_agent_posix.py`):**
     - Added `"online examination"`, `"examination"`, `"exam"` (excluding `"example"`), `kAXRole == "AXWindow"` / `kAXSubrole in ("AXStandardWindow", "AXDialog")` filtering, `AXDocument` URL checks, oldest-non-rogue fallback (instead of z-order index `0`, which could misidentify a newly opened front window as the exam when the title was `"Online Examination System"`), enlarged UTF-8 buffer (`2048` bytes), `CFRelease` in `finally`, and `_mac_chrome_pids()` fallback when `_kiosk_chrome_pid` is initially `None`/stale.
     - Verified live on real Chrome windows: `"Online Examination System"` stayed open while `"ExternalTab"` closed cleanly (`before=2 closed=1 after=1`).
  2. **Reconnect Launch Grace Race & Stuck-Key Guard (`client_agent/proctor_agent.py`, `proctor_agent_posix.py`):**
     - Prevented `heartbeat_loop()` from cutting `_mac_grace_deadline` down to `2.0s` before Chrome has appeared on screen (`_mac_browser_seen == False`), eliminating false pre-launch lockouts on reconnecting `ACTIVE` candidates.
     - Cleared `swallowed_keycodes`, `swallow_next_mouse_up`, and `fn_flag_state` on `TAP_DISABLED_TIMEOUT`/`TAP_DISABLED_USER`, cleared `swallowed_keycodes` on allowed `EVENT_KEY_DOWN` (`res is None`), lowercased `_mac_force_activate()` comparison, set `IOBluetoothPreferenceSetControllerPowerState` `restype = None`, and pre-wrote macOS default `-int 2` / `-bool true` before deleting `com.apple.HIToolbox` keys.
  3. **`restore_workstation.sh` JXA Command-Substitution & Volume Zero Bugs (`restore_workstation.sh`):**
     - Replaced double-quoted `$(xml)` (which bash expanded as command substitution!) with single-quoted JXA reading `UAI_DOCK_FILE` / `UAI_OUT_PLIST` / `UAI_VOL_FILE` / `UAI_SYM_OUT` via `NSProcessInfo` environment variables; fixed `v.level || 0.5` so saved `0%` volume restores accurately as `0%`; used `mktemp /tmp/uai_sym_fix.XXXXXX`; gated stock hotkey repair when snapshot restore already succeeded.
     - Verified live JXA `symhotkeys` extraction (`OK`) and `0%` volume parsing (`pct=0`), plus verified host state after the user's `bash ./restore_workstation.sh --force` run (`/Users/abdulwasay/.uai_exam` and `/tmp/uai_exam` removed, `IOBluetoothPreferenceGetControllerPowerState() == 1`).
  4. **Frontend/Backend Synchronization & Monaco Shortcuts (`useProctoring.js`, `StudentApp.jsx`, `StudentView.jsx`, `backend/main.py`):**
     - Exempted Monaco/editor shortcuts (`Cmd+/` / `Ctrl+/`, `Cmd+[`/`]` / `Ctrl+[`/`]` indent/outdent when `!shift`, `Backspace` in inputs, `Ctrl+Y` redo on `!MAC`); restricted `onAuxClick` to `e.button === 1`; gated `useProctoring` switch/lock TTS and `StudentView.jsx` `onServerResult` lock TTS behind `!window.__uaiAgentOnline`; stopped `blurTimer` from double-invoking `onVis()`; gated `StudentApp.jsx` pre-exam traps when `status === 'ACTIVE'`.
     - Fixed `backend/main.py` `student_telemetry()` double-lock / `"macOS Switch Guard"` misattribution (`not res.get("is_locked")`, actor `"Lockdown Threshold Guard"`), and pointed `tempfile.mkstemp(..., dir=str(_kiosk_cache_dir()))` away from the `1G` `/tmp` tmpfs.
  5. **`Dockerfile` Silent `pip install` Swallowing Fix (`Dockerfile`):**
     - Fixed ungrouped `pip install -r /app/backend/requirements.txt && find ... || true` where `|| true` could swallow a PyPI `ReadTimeoutError` and leave a container without `uvicorn`; added `--timeout 120 --retries 10`, braced `{ find ... || true; }`, and gated x86_64-only `nvidia-*-cu12` wheels behind `uname -m = x86_64`.

- **Cross-macOS Version & Silicon/Intel Readiness Assessment:**
  - **`exam_proctor_agent_macos` (`15,020,720` bytes, SHA-256 `c0c94c1939883cc96bdc0621095d528c425f20a75abc6ca70d7eac4d9c7941e3`):** Universal2 Mach-O binary (`arm64` `minos 11.0`, `x86_64` `LC_VERSION_MIN_MACOSX 10.13`; bundled `_psutil_osx.abi3.so` also `arm64 minos 11.0` / `x86_64 10.13`). Both `arm64` and `arch -x86_64 --preflight-check` exit `0`.
  - **Apple API Compatibility:** `CGEventTapCreate` (macOS 10.0+), `CGEventKeyboardGetUnicodeString` (macOS 10.4+), `CGWindowListCopyWindowInfo` (macOS 10.5+), `AXUIElement` (macOS 10.2+), `NSScreen.safeAreaInsets` (macOS 12.0+, guarded by `respondsToSelector:`), `WindowManager` prefs (Ventura 13 / Sonoma 14 / Sequoia 15+ tiling & click-to-show-desktop; harmless no-ops on Monterey 12). Supports **macOS 12 Monterey through macOS 26 Tahoe on both Apple Silicon (`arm64`) and Intel (`x86_64`)** (tested physically on M2 `macOS 26.6.2` + Rosetta 2 `arch -x86_64`; separate physical Intel / macOS 12–15 machines were not physically available on this bench; also note `exam_proctor_agent_linux` predates `076faf6+` and should be rebuilt on x86_64 Linux before Linux exams).
  - **Post-Final-Edit Host Tests (`python3 -m pytest tests/ --ignore=tests/test_docker_comprehensive.py --ignore=tests/test_docker_privilege_and_runtime.py -q`):** **`702 passed, 42 skipped, 0 failed`** (`117.85 s`).

---

## 14. Trackpad 3/4-Finger Restore Bugfix, `MacEventTap` Teardown Guard, Frozen SSL CA Fallback & Final Universal2 Release Build (2026-12-04 18:35 IST)

Following final M1–M4 / Intel release readiness inspection and trackpad restoration diagnostics on the host MacBook Air (`macOS 26.6.2`, `arm64`):

- **Root Causes Diagnosed & Fixed:**
  1. **3-Finger & 4-Finger Trackpad Swipe / Spaces Restoration ([restore_workstation.sh](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/restore_workstation.sh)):**
     - When run under `sudo`, `mktemp /tmp/uai_sym_fix.XXXXXX` (and `/tmp/uai_sym_restore.XXXXXX`) created `root:wheel` `0600` files in sticky `/tmp`; the subsequent `run_as_user ... osascript` call could not overwrite them (`writeToFileAtomically`), silently leaving `com.apple.symbolichotkeys` Spaces keys `79, 80, 81, 82` at `{'enabled': False}`.
     - Meanwhile, `defaults delete com.apple.AppleMultitouchTrackpad TrackpadThreeFingerHorizSwipeGesture` (and the other 6 trackpad keys) removed keys from the built-in trackpad domain instead of restoring the non-zero value from `-currentHost -g com.apple.trackpad.*` / `com.apple.driver.AppleBluetoothMultitouch.trackpad`.
     - Fixed both temp plist files via `run_as_user mktemp ...`, extended hotkey repair to run whenever `FORCE_RESTORE=1`, added `_mac_restore_trackpad_key()` reading `-currentHost -g` -> sibling trackpad domain -> Apple default (`2` swipes/pinches, `3` edge swipe) without clobbering user preferences or snapshot restores, and restored the host MacBook Air's built-in trackpad keys (`2, 2, 2, 2, 2, 2, 3`) and `symbolichotkeys` `79–82` (`enabled: True`).
  2. **Frozen PyInstaller Public-CA SSL Verification ([client_agent/proctor_agent.py](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/client_agent/proctor_agent.py), [build_agent_posix.sh](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/build_agent_posix.sh)):**
     - Framework Python.org 3.13 builds reported `ssl.create_default_context().cert_store_stats()['x509_ca'] == 0`. Updated `_create_ssl_context()` to detect an empty CA store (`x509_ca == 0`) when no `server_ca.crt` is supplied and load `certifi.where()` or OS CA bundles (`/etc/ssl/cert.pem`, `/private/etc/ssl/cert.pem`, `/etc/ssl/certs/ca-certificates.crt`, `/etc/pki/tls/certs/ca-bundle.crt`), and updated `build_agent_posix.sh` to bundle `certifi` (`--hidden-import=certifi --collect-data=certifi`) when installed.
  3. **`MacEventTap` Teardown Race & iPhone Mirroring Cleanup ([client_agent/proctor_agent_posix.py](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/client_agent/proctor_agent_posix.py), [launch_exam_kiosk.sh](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/launch_exam_kiosk.sh)):**
     - Added `self._close_lock`, `CFRetain(loop)`, and paired `CFRelease` guards in `MacEventTap` (eliminating `SIGTRAP` on `CFRunLoopStop` shutdown and synchronizing `CGEventTapIsEnabled` polling with `close()`), and added `"iPhone Mirroring"` to `MAC_TERM_FIRST` in `launch_exam_kiosk.sh`.
  4. **Unit Tests ([tests/test_cross_platform_agent.py](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/tests/test_cross_platform_agent.py)):**
     - Added `test_create_ssl_context_zero_ca_fallback()` and regression assertions for `_mac_restore_trackpad_key`, `run_as_user mktemp`, `self._close_lock`, and `"iPhone Mirroring"`.

- **Post-Final-Edit Build & Verification (Read-Only / Non-Destructive):**
  - `bash -n launch_exam_kiosk.sh && bash -n restore_workstation.sh`: exit `0`.
  - Universal2 binary rebuilt (`bash ./build_agent_posix.sh`): [client_agent/dist/exam_proctor_agent_macos](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/client_agent/dist/exam_proctor_agent_macos) (**`15,146,528`** bytes, `x86_64 arm64`, `arm64 minos 11.0`, `x86_64 10.13`, `adhoc` signed, `certifi/cacert.pem` embedded, SHA-256 **`45317d1e23f8fba1a9d50d9712e076ea11a7c1b477a5c1a48a2f3fc28c870f91`**).
  - Read-only binary checks: `./client_agent/dist/exam_proctor_agent_macos --preflight-check` (`rc=0`), `arch -x86_64 ./client_agent/dist/exam_proctor_agent_macos --preflight-check` (`rc=0`), `--check-ax` (`rc=0`).
  - Release packaging (`python3 scripts/package_kiosk_releases.py` + `shasum -a 256 -c SHA256SUMS.txt`): `release-assets/UAI_Exam_Kiosk_macOS.zip` (**`14,918,486`** bytes, SHA-256 `edba04fb05275f28...`), `restore_workstation.sh` (**`30,895`** bytes, `c5a4fb9a97323b24...`), all **15/15** `SHA256SUMS.txt` entries **`OK`**.
  - Frontend: `npm run lint` (`0 warnings, 0 errors`), `npm run build` (`2.19 s`).
  - Full non-Docker host pytest suite (`python3 -m pytest tests/ --ignore=tests/test_docker_comprehensive.py --ignore=tests/test_docker_privilege_and_runtime.py -q`): **`703 passed, 42 skipped, 0 failed`** (`118.70 s`).

---

## 15. Line-by-Line Launch vs Restore Parity Audit, Sleep Prevention & Final Sign-Off (2026-12-04 18:52 IST)

Performed a complete line-by-line comparison between [launch_exam_kiosk.sh](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/launch_exam_kiosk.sh) + [proctor_agent_posix.py](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/client_agent/proctor_agent_posix.py) (`policy_apply`, `_dock_lock`, `preclean_posix`) and [restore_workstation.sh](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/restore_workstation.sh) + `_apply_posix_dock_restore()` / `restore_posix_dock_state()`:

- **Additional Parity Gaps Closed:**
  1. **Display/Idle Sleep Prevention During Exam (`launch_exam_kiosk.sh`, `restore_workstation.sh`):**
     - Added `run_as_user caffeinate -dims -w "$$"` on macOS during the kiosk exam so laptops on battery (`displaysleep` / `sleep`) do not sleep mid-exam or trigger Lock Screen focus loss, with cleanup in both `cleanup()` and `restore_workstation.sh` (without permanently modifying `pmset`).
  2. **Desktop 2–10 Shortcuts (`AppleSymbolicHotKeys` `119–127`, `restore_workstation.sh`):**
     - Extended the standalone JXA hotkey repair list in `restore_workstation.sh` from `"118"` only to include `"119"`–`"127"` matching `_MAC_SPACES_SYMBOLIC_HOTKEY_IDS` in `proctor_agent_posix.py`.
  3. **In-Process Trackpad Mirroring (`_TRACKPAD_GLOBAL_MAP`, `proctor_agent_posix.py`):**
     - Updated `_apply_posix_dock_restore()` (`L4793–4850`) so when a trackpad key was originally absent (`None`) from `com.apple.AppleMultitouchTrackpad`, it mirrors any active `-currentHost -g com.apple.trackpad.*` preference (`1`/`2`/`3`) or pre-writes Apple's default before deleting, eliminating stale `cfprefsd` zero caches on clean exit too.
  4. **`--force` Volume Unmute & Bluetooth Guard (`restore_workstation.sh`):**
     - Ensured `--force` also checks `if output muted of (get volume settings)` and `IOBluetoothPreferenceGetControllerPowerState() === 0` (unless `bt_state.json` recorded Bluetooth was originally `0`) even when snapshot files had already been cleaned up (`POLICY_RESTORE_RC=0`), and pre-wrote `AppleDictationAutoEnable -bool true` before deleting `com.apple.HIToolbox`.

- **Post-Final-Edit Verification:**
  - Rebuilt universal2 Mach-O binary (`bash ./build_agent_posix.sh`): [client_agent/dist/exam_proctor_agent_macos](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/client_agent/dist/exam_proctor_agent_macos) (**`15,148,080`** bytes, `x86_64 arm64`, SHA-256 **`f529f01a0cbf3900644226f14230b272fa9ad3304cb1836a5841824dd82c70d1`**).
  - Read-only binary checks: `./client_agent/dist/exam_proctor_agent_macos --preflight-check` (`rc=0`), `arch -x86_64 ./client_agent/dist/exam_proctor_agent_macos --preflight-check` (`rc=0`), `--check-ax` (`rc=0`).
  - Repackaged `release-assets/` (`python3 scripts/package_kiosk_releases.py`) and verified `(cd release-assets && shasum -a 256 -c SHA256SUMS.txt)` (**`15/15` `OK`**): `UAI_Exam_Kiosk_macOS.zip` (**`14,920,655`** bytes, SHA-256 `5bc257c74c23b1aa...`), `restore_workstation.sh` (**`31,342`** bytes, SHA-256 `8011489807cb80de...`).
  - Full non-Docker host pytest suite (`python3 -m pytest tests/ --ignore=tests/test_docker_comprehensive.py --ignore=tests/test_docker_privilege_and_runtime.py -q`): **`703 passed, 42 skipped, 0 failed`** (`111.44 s`).

---

## 16. Post-`UAI-TEST` Live Mac (`UAI05BT12538`) Fix: Face-Only Display, Zero False Shortcut/Trackpad Anomalies & Windows-Parity Toast Notifications

Following live testing in slot `UAI-TEST` (`UAI05BT12538` on `Abduls-MacBook-Air.local` vs Windows `UAI05BT22531` on `ASUSROGSTRIX`), telemetry showed two causes of false auto-locking (`12` pts in 41s) without the candidate ever leaving Chrome:
1. Broken YCbCr skin-cluster left/right margin heuristic (`MULTIPLE_FACES`, `+4` x2 = `+8` pts) in `WebcamCapture.jsx`.
2. Blocked trackpad swipes & shortcuts routing through `_record_mac_switch_strike()` and `exam_service.py` promotion (`TAB_SWITCH_ATTEMPT`, `[1/3]`/`[3/3]`, `+2` pts each -> `MAC_SWITCH_LIMIT_LOCK`).

- **Implemented Changes:**
  1. **Live Webcam Display Without Multi-Face / Gaze Scoring (`frontend/src/components/Student/WebcamCapture.jsx`):**
     - Removed `nativeFaceDetector`, skin-pixel clustering loops, `MULTIPLE_FACES`, `NO_FACE`, and `LOOKING_AWAY` telemetry triggers while keeping baseline & 60s live snapshot uploads (`uploadSnapshot`), `CAMERA_BLOCKED` (hardware denial/disconnect/muted/covered lens blackout `avgLuma < 10 || stdDev < 3.5`), virtual camera/audio detection, and Web Audio `AUDIO_ANOMALY`.
  2. **Blocked Shortcuts/Gestures Score `INFO (0 pts)` + Windows-Parity Toast Popups (`client_agent/proctor_agent_posix.py`, `frontend/src/hooks/useProctoring.js`, `frontend/src/components/Student/StudentApp.jsx`, `backend/exam_service.py`):**
     - `PosixWatchdog._on_block()` routes blocked shortcuts/gestures through `record_blocked_key()` (`INFO`, `0` pts -> WS `"blocked_action"` toast notification identical to Windows) instead of `_record_mac_switch_strike()`.
     - Added Windows-style `warn_text` notifications for OS-blocked right-click (`CONTEXT_MENU`), media/power keys, modified clicks (`Cmd/Ctrl+Click`), and trackpad swipes (`EVENT_SWIPE` / `EVENT_MAGNIFY`), while silently swallowing `EVENT_GESTURE` (`29`) so normal scrolling/palm rests do not spam warnings.
     - Kept `switch_warning_count` (`HIGH +2` -> 4th-strike `MAC_SWITCH_LIMIT_LOCK`) **strictly** for actual foreground escapes outside the exam window (`FOREGROUND_APP_CHANGED` / `WINDOW_MINIMIZED` / hidden `TAB_SWITCH`).
     - Removed `handleMacSwitchEscalation()` from `useProctoring.js` blocked shortcut/click-trap handlers and removed `TAB_SWITCH_ATTEMPT`/`KEYBOARD_TRAP_BLOCKED` from the `HIGH +2` promotion override in `backend/exam_service.py` and from the red-error `isSwitchEvent` list in `StudentApp.jsx`.

  3. **macOS Chrome Insecure-Origin Warning Bar & Post-Exam Chrome Sign-In Cleanup (`proctor_agent_posix.py`, `launch_exam_kiosk.sh`, `restore_workstation.sh`):**
     - Added `"OverrideSecurityRestrictionsOnInsecureOrigin": [origin]` to `build_browser_policy()` and `--test-type` to macOS Chrome kiosk launch flags in `launch_exam_kiosk.sh` to suppress the `"You are using an unsupported command-line flag: --unsafely-treat-insecure-origin-as-secure=..."` top banner.
     - Updated `policy_restore()` to scan all `/Library/Managed Preferences/*/com.google.Chrome.plist` and `com.microsoft.Edge.plist` targets and flush both root and user `cfprefsd` unconditionally, and updated `restore_workstation.sh` to purge residual Chrome/Edge policy keys (`BrowserSignin`, `URLBlocklist`, `SyncDisabled`, etc.) and flush both root and user `cfprefsd` so adding/signing into Gmail accounts in regular Chrome works cleanly after exam exit.

- **Pre-Binary-Rebuild Verification (Windows & Docker Linux):**
  - `npx oxlint src` (`0` warnings/errors), `npm run build` (`3.52 s`).
  - Windows targeted suites (`271 passed, 4 skipped, 0 failed` in `12.27 s`).
  - **Pending on macOS Hardware:** Pull `origin/main`, run `bash build_agent_posix.sh` to rebuild `client_agent/dist/exam_proctor_agent_macos` (`arm64` + `x86_64`) with these `proctor_agent_posix.py` updates, run `python3 scripts/package_kiosk_releases.py`, and re-verify live on Mac (`Cmd+C`/`Cmd+Tab`/`Opt+Tab`/trackpad toast notifications + `0` anomaly points while inside Chrome, `+2 HIGH` only when switching foreground to another app, and clean webcam display without `MULTIPLE_FACES`).

---

## 17. Deep Full-System macOS Audit: 1:1 Restore Parity, Chrome Sign-In Cleanup, `MacEventTap`/TTS Fixes & Hardening

Performed a complete line-by-line audit comparing every macOS workstation mutation (`launch_exam_kiosk.sh` + `client_agent/proctor_agent_posix.py`) against `restore_workstation.sh` + `policy_restore()` + `_apply_posix_dock_restore()`, alongside Apple `CGEventTap`/AppKit/`AXUIElement`/Chromium Enterprise Policy checks and backend/frontend integration:

- **1. Complete Launcher-vs-Restore Parity & Chrome/Gmail Sign-In Guarantee (`restore_workstation.sh`, `proctor_agent_posix.py`, `launch_exam_kiosk.sh`):**
  - **Self-Backup Poison Guard (`policy_apply` / `policy_restore`):** Added `_is_uai_lockdown_policy()` so a crashed prior session's leftover UAI lockdown `.plist`/`.json` can never be backed up as the user's pre-exam baseline and re-applied upon restore. `policy_apply()` now flushes both root and user `cfprefsd`, and `run_policy("restore")` verifies no UAI lockdown file remains on disk before returning `0`.
  - **Thorough Chrome/Edge Policy Sweep for Gmail Sign-In (`policy_restore` & `restore_workstation.sh`):** Sweeps `/Library/Managed Preferences/com.google.Chrome*.plist` (Chrome/Canary/Beta), `com.microsoft.Edge.plist`, and `/Library/Managed Preferences/*/com.google.Chrome*.plist`, deletes residual policy keys (`URLBlocklist`, `URLAllowlist`, `BrowserSignin`, `BrowserAddPersonEnabled`, `BrowserGuestModeEnabled`, `SyncDisabled`, `IncognitoModeAvailability`, `OverrideSecurityRestrictionsOnInsecureOrigin`, etc.) from both user `defaults` and `/Library/Preferences/com.google.Chrome` / `com.microsoft.Edge` (when present), and restarts both root and user `cfprefsd` with a settle delay.
  - **Pre-Exam Muted Audio & OFF Bluetooth Preservation (`restore_workstation.sh`):** Captured `HAD_VOL_STATE`, `HAD_BT_STATE`, and `ORIG_BT_POWER` *before* running `--policy restore` (so `--force` never unmutes a laptop that started muted and never turns Bluetooth ON when `bt_state.json` recorded `0`), added `ca_sha1.txt` SHA-1 cert cleanup (`security delete-certificate -Z`) + Fedora/RHEL `/etc/pki/ca-trust/source/anchors/uai-exam-ca.crt` cleanup, synced `AppleSymbolicHotKeys` fallback IDs (`60`, `61`, `164` added alongside `28..37`, `64..65`, `79..82`, `118..127`, `160`, `184`, `190`), created explicit disabled `AppleSymbolicHotKeys` entries on clean Macs (restoring/deleting cleanly via `symhotkeys:xml`), added `EnableStageManagerClickToShowDesktop` + `MouseOneFingerHorizSwipeGesture` + `killall WindowManager` reload parity, and stopped leftover exam `say` TTS cleanly on teardown.
  - **Quarantine, `agent.log` Ownership & Clean-Exit Sync (`launch_exam_kiosk.sh`, `proctor_agent.py`):** Guarded `xattr -dr com.apple.quarantine` so running directly from `~/Downloads`/`~/Desktop` only strips UAI exam files; removed dead `/api/kiosk/agent/exam_proctor_agent_${PLATFORM}_${HOST_ARCH}` 404 fetch and `LOCAL_BIN_SEEN` recovery blocker; filtered `MAC_TERM_FIRST` via `pgrep -ix` before AppleEvents; ensured `$STATE_DIR/agent.log` is user-owned; preserved `$STATE_DIR` if policy restore fails; added `Watchdog._has_valid_finish_flag()` (`UAI_FINISH_TOKEN` HMAC check) so launcher-verified normal exam submission never triggers a false `+5 CRITICAL AGENT_TERMINATED`; updated `/api/agent/heartbeat` to preserve cached `agent_info` on empty `{}` launcher probes.

- **2. `MacEventTap`, Off-HID Notch Cache, TTS Speech Cancel Fix, AX Fallbacks & Overlay Detection (`proctor_agent_posix.py`, `proctor_agent.py`, `useProctoring.js`, `backend/main.py`, `build_agent_posix.sh`):**
  - **CRITICAL TTS Fix (`_fast_foreground_loop` / `_check_foreground`):** Stopped Chrome foreground re-checks from cancelling `"focus"` `say` warnings 20ms after `_record_mac_switch_strike()` fired (`_last_focus_warn_ts` `7.0s` protection), polled `_speech_cancel_generation` every `50ms` in `_drain_speech_queue()`, and terminated `_speech_proc` / cleared `_speech_queue` cleanly inside `stop()`.
  - **`MacEventTap` Safety, Off-HID-Thread Notch Cache & Windows Volume/Brightness Parity:** Added NULL checks for `CFMachPortCreateRunLoopSource` and `CFRunLoopGetCurrent`, fixed `CFRelease` leaks (`_mac_post_distributed_prefs_notifications` + `CFRelease.restype = None` + `CFNumberType` `c_long`), moved `_mac_screen_notch_insets()` (`NSScreen.safeAreaInsets` AppKit call) off the `tap_cb` HID callback thread into a background 5s cache refresh (preventing `TAP_DISABLED_TIMEOUT`), tightened `CGWarpMouseCursorPosition` warp throttle to `0.02s`, pre-cached `NSEvent` ObjC selectors outside `tap_cb`, fixed `ns_ev is None` fallback in `EVENT_SYSTEM_DEFINED`, and silently swallowed hardware Volume/Brightness media keys (`key_code in (0, 1, 2, 3, 7, 21, 22)`) matching Windows `HARDWARE_KEYS`.
  - **Focus, `-1743` AX Fallback & Shared Agent Fixes:** Added synchronous `_mac_ax_cleanup_chrome_windows()` unminimize inside `_mac_unminimize_chrome()` (works even when Automation `-1743` is denied), added `CFGetTypeID == CFStringGetTypeID` type safety in AX string reads, unioned `_kiosk_chrome_pid` + `_mac_chrome_pids()`, debounced multi-window toast checks, detected banned/AI `Accessory` (`LSUIElement`) overlay owners (`Spotlight`, `Raycast`, `Alfred`, `Cluely`, `InterviewCoder`, `Siri`, etc.) in `_mac_blacklisted_visible_window()` without Screen Recording TCC, fixed `kill_tree()` `ProcessLookupError` handling, stopped bare `"chrome"` from triggering `launchctl stop org.chromium.chromoting`, expanded `SPAudioDataType` virtual/external audio detection (`BlackHole`, `Soundflower`, `Loopback`, `Krisp`, `USB`/`BT` speakers & headsets) and virtual camera patterns (`Camo`, `EpocCam`, `NDI`, `Ecamm`, `ChromaCam`, `SplitCam`, `Logi Capture`), fixed `single_instance()` `_POSIX_LOCK_FDS` list overwrite bug, preserved `_mac_switch_strikes` across Viva Pause/Resume (`_mac_initial_exam_started`), combined system/certifi CAs with `server_ca.crt` in `_create_ssl_context()`, blocked held `Escape` (`e.repeat`) fullscreen escapes inside Monaco/inputs (`useProctoring.js`), fixed `TelemetryReq.detail` -> `det.get("detail")` `AttributeError` on `force_lock` (`backend/main.py`), and fixed `build_agent_posix.sh` so fresh Macs always compile `universal2` `psutil` + bundle `certifi` with `MACOSX_DEPLOYMENT_TARGET=12.0`.

- **Post-Final-Edit Build & Verification (Windows Host & Docker Linux):**
  - **Frontend:** `npm run lint` (`0` warnings, `0` errors), `npm run build` (`4.27s`; Docker image `3.91s`).
  - **Windows Agent & Release Assets:** Verified `client_agent/dist/exam_proctor_agent.exe` (`7,707,169` bytes) and refreshed `release-assets/` via `scripts/package_kiosk_releases.py` (`UAI_Exam_Kiosk_Windows.zip` `7,535,699` bytes, `UAI_Exam_Kiosk_Linux.zip` `8,718,255` bytes, `UAI_Exam_Kiosk_macOS.zip` `14,922,225` bytes).
  - **Docker Image & Live Health:** Rebuilt `examproctor-cloud:v1`, `/api/health` -> `{"status":"ok","version":"1.0.0","database":"supabase","monitor":"healthy"}`.
  - **Full Windows Host `pytest -q`:** **`738 passed, 10 skipped, 0 failed`** (`305.60s`).
  - **Full Docker Linux `pytest -q` (`TMPDIR=/var/tmp/pytest_run`):** **`712 passed, 36 skipped, 0 failed`** (`143.90s`).
  - **Pending on macOS Hardware:** Pull `origin/main`, run non-interactive static/unit checks and `bash build_agent_posix.sh && python3 scripts/package_kiosk_releases.py` **without running the live kiosk/agent manually on the dev Mac**.

---

## 18. Cross-Platform Voice Fix, Offline Windows TTS & Faculty Text/Voice Clarification
- **1. Cross-Platform Voice Commands Restored (`PreExamBriefing.jsx`, `StudentApp.jsx`, `useProctoring.js`, `voice.js`):**
  - **Root Cause on Windows:** `announceExamStart` (`PreExamBriefing.jsx`, `StudentApp.jsx`), `announceAnomalyEscalation` (`StudentApp.jsx`), `announceRestrictedKeyWarning` / fullscreen exit voice (`useProctoring.js`), and WebSocket `blocked_action` speech (`StudentApp.jsx`) were gated behind `isMac()` / `MAC` / `clientIsMac`, suppressing `"Exam started..."` and browser voice alerts on Windows & Linux.
  - **Offline Kiosk Voice Selection Fix (`frontend/src/services/voice.js`):** Updated `_startUtterance()` to prioritize local OS voices (`v.localService !== false`, e.g., `Microsoft David`/`Microsoft Zira` on Windows, `Samantha` on macOS) before remote cloud voices (`Google US English`, `localService === false`) so air-gapped / `URLBlocklist` exam kiosks never stall silently on unreachable cloud TTS endpoints.
- **2. Faculty Text Only vs Text + Voice Controls (`CandidateDrawer.jsx`, `MonitorTab.jsx`, `SlotDetailPage.jsx`):**
  - Updated all 5 faculty alert modals (Individual Warning, Direct Message, Quick Warning, Monitor Broadcast, Slot Detail Broadcast) from `"Audio OFF"` / `"Audio ON"` to explicit **`Text Only`** (default `false`) vs **`Text + Voice`** (`true`), wired end-to-end to `announce_audio` on both Windows and macOS student clients.
- **3. Post-Edit Verification:**
  - `npm run lint`: `0 warnings, 0 errors`; `npm run build`: `4.27s`; `release-assets/` regenerated.
  - Windows `pytest -q`: **`738 passed, 10 skipped, 0 failed`** (`305.60s`).
  - Docker Linux `pytest -q` (`TMPDIR=/var/tmp/pytest_run --basetemp=/var/tmp/pytest_run/b`): **`712 passed, 36 skipped, 0 failed`** (`143.90s`).

---

## 19. Final Parity Fixes, Isolated `arm64` + Rosetta 2 `x86_64` Live Verification & Zero-Discrepancy Sign-Off (2026-12-05 10:33 IST)

Fixed all five discrepancies uncovered during the Section 18 read-only parity inspection, rebuilt the `universal2` Mach-O binary on physical Apple Silicon (M2) hardware, and verified safely across both native `arm64` and Rosetta 2 (`arch -x86_64`) without impacting Antigravity or altering live workstation state:

- **Fixes Applied:**
  1. **MDM Profile Preservation Under `--force` ([restore_workstation.sh](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/restore_workstation.sh)):** Added `_is_uai_mac_plist()` (`plutil -convert xml1 -o -` checking `URLBlocklist`, `ExtensionInstallBlocklist`, `BrowserSignin`, and `SyncDisabled` regardless of plist key ordering) so when `--policy restore` already succeeded (`POLICY_RESTORE_RC=0`), `--force` removes any lingering UAI plist without deleting a restored campus/enterprise MDM profile.
  2. **`AppleSymbolicHotKeys` `60`, `61`, `164` Default Preservation ([restore_workstation.sh](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/restore_workstation.sh)):** Removed `60`, `61`, `164` from the unconditional fallback re-enable list when `dock_state.json` is absent so `Ctrl+Space` IDE autocomplete is not unexpectedly hijacked on single-layout Macs (`symhotkeys:xml` still restores exact prior state when `dock_state.json` is present).
  3. **Full Chrome/Edge Policy Key Parity & Dead Code Removal ([client_agent/proctor_agent_posix.py](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/client_agent/proctor_agent_posix.py)):** Synced `_CHROME_CLEAR_KEYS` (26 keys across `com.google.Chrome`, `Chrome.canary`, `Chrome.beta`, and `com.microsoft.Edge`) with `restore_workstation.sh` and removed the duplicate dead `_TRACKPAD_GLOBAL_MAP` block inside `elif IS_LINUX:`.
  4. **Faculty Modal Subtitle Parity ([frontend/src/components/Faculty/pages/slot/MonitorTab.jsx](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/frontend/src/components/Faculty/pages/slot/MonitorTab.jsx)):** Updated line 664 subtitle to `"Delivery mode: Text Only (default) or Text + Voice."`.
  5. **Regression Tests ([tests/test_cross_platform_agent.py](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/tests/test_cross_platform_agent.py)):** Verified `_is_uai_mac_plist`, `60`/`61`/`164` fallback preservation, `118`/`119` hotkey restoration, `_CHROME_CLEAR_KEYS`, single `_TRACKPAD_GLOBAL_MAP`, and `MonitorTab.jsx` subtitle text.

- **Post-Final-Edit Build & Safe Hardware Verification (Apple Silicon M2 `macOS 26.6.2` + Rosetta 2):**
  - `bash -n launch_exam_kiosk.sh restore_workstation.sh build_agent_posix.sh`: exit `0`.
  - Universal2 binary rebuilt (`bash build_agent_posix.sh`): [client_agent/dist/exam_proctor_agent_macos](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/client_agent/dist/exam_proctor_agent_macos) (**`15,155,536`** bytes, `x86_64 arm64`, `arm64 minos 11.0`, `x86_64 10.13`, `sdk 15.5`, `adhoc` signed, SHA-256 **`93ca2d22ca1cc19bcbf630e904f17d38f920022e6d5268db0d25b3b9454dc9a4`**).
  - Release assets (`python3 scripts/package_kiosk_releases.py` + `shasum -a 256 -c`): `UAI_Exam_Kiosk_macOS.zip` (**`14,929,228`** bytes, SHA-256 **`20a821fbcbe26fdd356688834153ebdab0e6c6a30c549e70f7c281b359f335df`**), `restore_workstation.sh` (**`35,840`** bytes, SHA-256 **`0252d1cb13e6b939d9120f358a6469c7d48834e30867493d77cf026e8bbc3be0`**), **15/15 `OK`**.
  - Binary preflight & Accessibility checks: `--preflight-check` native `arm64` (`rc=0`), `arch -x86_64 --preflight-check` Rosetta 2 (`rc=0`), `--check-ax` (`rc=0`).
  - Temp plist helper validation (`_is_uai_mac_plist` evaluated on XML/binary UAI plists vs synthetic enterprise MDM plist): `uai.plist: MATCHED`, `uai_bin.plist: MATCHED`, `mdm.plist: PRESERVED`.
  - Live CoreGraphics / AppKit hardware tap & Notch inset verification (`MacEventTap` start -> 0.8s poll -> clean `close()` without process-killing or Dock changes):
    - `arm64`: `insets={1: 32.0} tap_created=True thread_alive=False`
    - `x86_64` (Rosetta 2 `objc_msgSend_stret` ABI): `insets={1: 32.0} tap_created=True thread_alive=False`
  - Frontend: `npm run lint` (`0 warnings, 0 errors`, `178ms`), `vite build` (`1.99s`).
  - Full non-Docker host pytest suite (`python3 -m pytest tests/ --ignore=tests/test_docker_comprehensive.py --ignore=tests/test_docker_privilege_and_runtime.py -q`): **`706 passed, 42 skipped, 0 failed`** (`120.65 s`).

---

## 20. Documentation, Student Instructions & Final Readiness Sign-Off (2026-12-05 11:08 IST)

Completed dedicated documentation & macOS/UI alignment review following commit `3da38c9`:

- **Updates Applied:**
  1. **[README.md](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/README.md):** Updated platform badge/summary to **macOS 12–26 (Intel & Apple Silicon M1–M4, `universal2`)** with accurate technical details (`kCGHIDEventTap`, `HIServices`/SkyLight/`AXUIElement`, `IOBluetooth`, `caffeinate -dims`, Chrome `--app=... --start-fullscreen --test-type`, 3-warning `say` TTS, MDM baseline preservation), removed broken `docs/GPU_SETUP_GUIDE.md` link, corrected Section 5 Windows/macOS archive tables, added full macOS student prerequisites (Chrome, no upfront `sudo`, Accessibility + Input Monitoring, Camera on all macOS + Local Network on 15+), and clarified single-build `universal2` macOS support.
  2. **Student Instructions & Recovery UI ([scripts/package_kiosk_releases.py](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/scripts/package_kiosk_releases.py), [backend/main.py](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/backend/main.py), [PreExamBriefing.jsx](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/frontend/src/components/Student/PreExamBriefing.jsx), [UnlockPortal.jsx](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/frontend/src/components/Student/UnlockPortal.jsx)):** Added `universal2` / M1–M4 & Intel / macOS 12–26 clarity, explicit `exam_proctor_agent` permission note, separated all-macOS Camera permission from macOS 15+ Local Network permission, and updated `/unlock` copy to cover macOS Dock/Trackpad/Hotkeys/Bluetooth/Audio/Chrome policies alongside Windows and Linux.
  3. **[MAC_VERIFICATION_LOG.md](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/MAC_VERIFICATION_LOG.md) & [logs/integration-test-results.md](file:///Users/abdulwasay/Projects/Online_Exam_Deployment/logs/integration-test-results.md):** Updated Section 1 baseline timestamp/commit, marked Section 4 historical fallback note as superseded, and added an archived currency note at the top of `logs/integration-test-results.md`.

- **Post-Final-Edit Verification:**
  - Frontend: `npm run lint` (`0 warnings, 0 errors`, `184ms`), `vite build` (`1.91s`).
  - Release assets (`python3 scripts/package_kiosk_releases.py` + `shasum -a 256 -c`): `UAI_Exam_Kiosk_macOS.zip` (`14,929,265` bytes, SHA-256 prefix `6b67987389cfb999...`), `exam_proctor_agent_macos` (`15,155,536` bytes, SHA-256 `93ca2d22ca1cc19b...`), **15/15 `OK`**.
  - Full non-Docker host pytest suite (`python3 -m pytest tests/ --ignore=tests/test_docker_comprehensive.py --ignore=tests/test_docker_privilege_and_runtime.py -q`): **`706 passed, 42 skipped, 0 failed`** (`148.14 s`).

---

## 21. Isolated Full-Stack macOS End-to-End Verification on Apple Silicon M2 + Rosetta 2 (2026-12-05 11:20 IST)

Ran a complete isolated end-to-end verification pass against a temporary `uvicorn` FastAPI server (`127.0.0.1:<port>`, temporary SQLite DB, zero host/Antigravity/Chrome mutation) combined with React hook checks and extracted macOS `.zip` binary execution:

- **Static React Hook Validation (`python3 tests/validate_frontend_and_system.py`):** **`PASSED: All React hooks across all JSX/JS files are properly imported!`**
- **Full-Stack E2E Results (All `6/6` Phases `PASS`, exit `0`):**
  1. **Live Server Health & Runtimes:** `GET /api/health` -> `{"status":"ok","version":"1.0.0","database":"sqlite","monitor":"healthy","dropped_events":0}`; `GET /api/public/languages` returned all **`13`** runtimes.
  2. **Headless Google Chrome UI Rendering (`Google Chrome --headless=new --dump-dom` with isolated `/tmp` user-data-dir):** Verified `/`, `/faculty`, and `/unlock` render React mounts cleanly (`#root` populated, zero blank screens).
  3. **Faculty Slot Lifecycle:** Logged in via `POST /api/faculty/login`, created slot `E2E-MAC-VERIFY-01`, uploaded `SET_A` Python paper/tests, enrolled student `MAC2026001`, and launched the exam.
  4. **Personalized macOS ZIP Download & Universal2 Binary Execution:** Verified CLI login block (`HTTP 403`) vs Chrome login (`HTTP 200`), downloaded `GET /api/student/kiosk-zip?os=macos` (`15,187,380` bytes), extracted `UAI_Exam_Kiosk_MAC2026001.command`, `launch_exam_kiosk.sh`, `restore_workstation.sh`, `exam_proctor_agent`, and `README_INSTRUCTIONS.txt`, verified `bash -n`, zero unreplaced `__*__` placeholders, `universal2` / `exam_proctor_agent` instructions, exact SHA-256 match against `client_agent/dist/exam_proctor_agent_macos`, and clean `rc=0` execution of the extracted binary for `--preflight-check` (`arm64` + `arch -x86_64`), and `--check-ax`.
  5. **Agent Heartbeat, Scoring, 3-Strike Switch Lock, Unlock & Live WebSocket Voice Alerts:** Verified `POST /api/agent/register`, `/api/agent/heartbeat` (`sanitized=True` preserved across empty `{}` probes), `/api/student/start`, `TAB_SWITCH_ATTEMPT` scoring **`0` pts**, 3x `FOREGROUND_APP_CHANGED` (`platform=macos`, `switch_warning_count=1..3`) + `MAC_SWITCH_LIMIT_LOCK` locking the candidate cleanly, `POST /api/faculty/.../unlock`, and simultaneous `announce_audio=False` (`Text Only`) & `announce_audio=True` (`Text + Voice`) warnings delivered live over `/ws/student`.
  6. **Submission, Signed Evidence & Self-Recovery:** Verified `POST /api/student/submit`, `GET /api/faculty/.../evidence` signed submission container, `POST /api/unlock/verify` (`verified=True`), and `GET /api/kiosk/restore_workstation.sh` (`_is_uai_mac_plist` present).

---

## 22. Pull Integration, Windows Binary & Docker Rebuild, and Faculty Portal End-to-End Fixes (2026-12-05 11:45 IST)

Pulled the Mac team's latest commits (`5d4f4a6` -> `9876b20`) onto Windows, verified all scripts/documentation updates (`_is_uai_mac_plist`, `AppleSymbolicHotKeys` `60`/`61`/`164` preservation, `_CHROME_CLEAR_KEYS`, single `_TRACKPAD_GLOBAL_MAP`, updated `README.md`, `PreExamBriefing.jsx`, `UnlockPortal.jsx`, `backend/main.py`, `scripts/package_kiosk_releases.py`, and `exam_proctor_agent_macos` `15,155,536` bytes), rebuilt Windows binaries/ZIPs and Docker, and completed a comprehensive Faculty Portal + Student alignment audit and bugfix pass:

- **Windows & Release Builds:**
  - Rebuilt `client_agent/dist/exam_proctor_agent.exe` via `build_agent_exe.bat --no-pause` (`7,707,872` bytes).
  - Regenerated `release-assets/` via `scripts/package_kiosk_releases.py` (`UAI_Exam_Kiosk_Windows.zip` `7,536,172` bytes, `UAI_Exam_Kiosk_macOS.zip` `14,929,265` bytes, `UAI_Exam_Kiosk_Linux.zip` `8,718,447` bytes).
- **Faculty Portal & Backend Bugfixes Applied:**
  1. **Critical Spoof-Filter Fix (`backend/exam_service.py`):** Allowed `source in ("SERVER", "FACULTY", "INVIGILATOR")` on `_SERVER_ONLY_EVENTS` so official `INVIGILATOR_WARNING`, `FACULTY_WARNING`, `INCIDENT_REPORT`, and `INCIDENT_NOTE` events are logged accurately instead of misfiring as `CLIENT_SPOOFED_EVENT`.
  2. **Official Incident Severity Preservation (`backend/exam_service.py`):** Preserved caller-selected `LOW`/`MEDIUM`/`HIGH`/`CRITICAL` severity on `INCIDENT_REPORT` and included `INCIDENT_REPORT` in `_preserve_when_inactive` so pre-exam, paused/locked, and post-submission incident logs stay visible in `AnomalyTable` and live WebSocket telemetry.
  3. **Completed MCQ Freeze (`frontend/src/components/Faculty/pages/slot/PapersTab.jsx`, `backend/exam_service.py`):** Locked MCQ question editing (`mcqFrozen = frozen || slot.status === 'COMPLETED'`) and blocked `POST .../mcq/propagate` (`HTTP 409`) on concluded slots.
  4. **Faculty Drawer Evaluation & Directory Fixes (`CandidateDrawer.jsx`, `CandidatesTab.jsx`, `FacultyView.jsx`, `SettingsPage.jsx`, `MonitorTab.jsx`, `SlotDetailPage.jsx`, `backend/main.py`):** Exposed auto-evaluated results immediately in the `Evaluation` tab and auto-prefilled Grading marks, hid `Remove Candidate` on completed slots, fixed `#/subjects` / `#/settings/subjects` routing directly to the `subjects` tab without lint warnings, fixed unrecognized-roll counting on `/enroll`, added `actionBusy` double-click guards on bulk Broadcast/Extend modals, hid `SQL:` metadata on MCQ headers, and distinguished individual invigilator messages (`is_broadcast=False`) from lab-wide announcements (`StudentApp.jsx`).
- **Final Post-Edit Verification:**
  - `npm run lint`: `0 warnings, 0 errors` (`69` files); `npm run build`: `5.06s`; `tests/validate_frontend_and_system.py`: `PASSED`.
  - Docker `examproctor-cloud:v1` rebuilt & healthy (`/api/health` -> `ok`, `supabase`, `monitor: healthy`); `/api/public/languages` (`13` languages) and live binary/script downloads verified over `http://localhost:8080`.
  - **Full Docker Linux `pytest -q` (`TMPDIR=/var/tmp/pytest_run`):** **`713 passed, 36 skipped, 0 failed`** (`176.35s`).
  - **Full Windows Host `pytest -q`:** **`739 passed, 10 skipped, 0 failed`** (`351.37s`).

---

## 23. Round 2 Live `UAI-TEST` Log Root Cause, Critical-Only Severity Alignment & Silent Shortcut Notifications (2026-12-05 12:39 IST)

Analyzed live Supabase `security_telemetry` for `UAI-TEST` (`UAI05BT12538`, MacBook Air M2) and fixed the exact cause of false `AUDIO_ANOMALY` counts right after voice prompts, tightened voice announcements across Windows & macOS, added repeated-key faculty escalation, and aligned `CRITICAL` anomaly rules:

- **Live Log Diagnosis (`UAI-TEST`, `UAI05BT12538`):**
  - `EXAM_STARTED` (`06:45:24Z`, `INFO`, `0` pts) and `EXAM_SUBMITTED` (`06:48:23Z`, `INFO`, `0` pts) were already `INFO`, and `Opt+Tab` / `Cmd+Tab` were already `KEYBOARD_TRAP_BLOCKED` (`INFO`, `0` pts).
  - However, `AUDIO_ANOMALY` (`MEDIUM`, `+1` pt each) fired right after `"Exam started..."` (`06:45:30Z`), background `zoom.us` TTS cleanup (`06:47:14Z`), and `Opt+Tab` voice warning (`06:47:30Z`) because the laptop microphone picked up the laptop's own speakers (volume locked at 100%).
- **Fixes Applied:**
  1. **Microphone Echo Suppression (`frontend/src/services/voice.js`, `frontend/src/components/Student/WebcamCapture.jsx`):** Added `voiceAnnouncer.isAudioOutputActive(4500)` + `noteExternalSpeech(6500)` and gated `checkAudio()` so exam speaker output (`"Exam started"`, `"Workstation locked"`, `"Examination completed"`, and Faculty `Text + Voice`) never triggers false `AUDIO_ANOMALY` strikes.
  2. **Voice Announcements Strictly Limited (`voice.js`, `StudentApp.jsx`, `useProctoring.js`, `proctor_agent_posix.py`, `proctor_agent.py`):** Kept voice ONLY for `"Exam started"`, `"Examination completed and submitted successfully"`, `"Workstation locked"`, and explicit Faculty `Text + Voice` broadcasts. Silenced all voice audio/chimes for blocked shortcuts (`Alt+Tab`, `Cmd+Tab`, `Opt+Tab`, function keys), Mac warnings `1..3`, fullscreen exit overlays, anomaly score tiers, process kills, display/USB warnings, and non-lock warnings — keeping visual toast notifications + `INFO` telemetry logs active across Windows and macOS.
  3. **Severity & Repeated-Key Faculty Escalation (`backend/exam_service.py`):**
     - Kept `EXAM_STARTED` and `EXAM_SUBMITTED` / `AUTO_SUBMITTED` strictly `INFO` (`0` pts).
     - Upgraded `FOREGROUND_APP_CHANGED` (active escape to Explorer/Finder/ChatGPT/external app, preserving benign transitions as `INFO`) and `BLACKLISTED_WINDOW_DETECTED` to `CRITICAL` (`2` pts), alongside `AUTO_LOCKED`, `MAC_SWITCH_LIMIT_LOCK`, `LOCKDOWN_THRESHOLD_EXCEEDED`, and `BLACKLISTED_PROCESS_DETECTED`.
     - Added `_maybe_escalate_restricted_key_burst` (`REPEATED_RESTRICTED_KEY_ATTEMPTS`, `HIGH`, `0` pts) when a student repeatedly attempts 5+ blocked keys/shortcuts within 45s, surfacing immediately to the faculty `LiveAlerts` & anomaly logs for manual invigilator action without auto-locking on single presses.
- **Post-Final-Edit Verification:**
  - `client_agent/dist/exam_proctor_agent.exe`: rebuilt (`7,706,553` bytes); `release-assets/` refreshed (`UAI_Exam_Kiosk_Windows.zip` `7,534,784` bytes).
  - `npm run lint`: `0 warnings, 0 errors`; `npm run build`: `5.47s`; Docker `examproctor-cloud:v1` rebuilt & `/api/health` -> `ok` (`supabase`, `monitor: healthy`).
  - **Full Docker Linux `pytest -q` (`TMPDIR=/var/tmp/pytest_run`):** **`713 passed, 36 skipped, 0 failed`** (`143.87s`).
  - **Full Windows Host `pytest -q`:** **`739 passed, 10 skipped, 0 failed`** (`291.88s`).
  - **Pending on macOS Hardware:** Run `git pull origin main && bash build_agent_posix.sh && python3 scripts/package_kiosk_releases.py` (without launching the live agent manually) so `exam_proctor_agent_macos` embeds the updated `proctor_agent_posix.py` (`_speak` lock-only filter). *(Completed in Section 24 below.)*

---

## 24. macOS Audit Fixes, Universal2 Binary Rebuild & Post-`def58d0` Verification (2026-12-05 15:39 IST)

- **Scope & Safety Constraint:** Pulled `origin/main` through commit `def58d0`, audited all macOS code & cross-platform TTS/telemetry integrations (`client_agent/proctor_agent.py`, `client_agent/proctor_agent_posix.py`, `launch_exam_kiosk.sh`, `restore_workstation.sh`, `build_agent_posix.sh`, `scripts/package_kiosk_releases.py`, `frontend/src/**`, `backend/exam_service.py`), fixed 3 concrete bugs, rebuilt the `universal2` macOS binary & frontend & release ZIPs cleanly, and ran non-locking verification only (NO live kiosk launch, NO `MacEventTap` activation, NO `--policy apply`, NO `--dock-lock`).
- **Issues Found & Fixed:**
  1. **Substring `"locked" in low` falsely matched `"blocked"` (`client_agent/proctor_agent_posix.py`, `client_agent/proctor_agent.py`):**
     - Replaced `if "locked" not in low:` with word-boundary `if not re.search(r"\blocked\b", low):` in both `MacProctorAgent._speak()` (`proctor_agent_posix.py`) and `speak()` (`proctor_agent.py`) so messages containing `"blocked"` cannot slip past the lock-only speech gate.
  2. **Duplicate Lock TTS on macOS 4th-Strike `MAC_SWITCH_LIMIT_LOCK` (`client_agent/proctor_agent_posix.py`):**
     - `_record_mac_switch_strike()` previously spoke the lock message via `self._speak(lock_msg, force=True)` without setting `self._has_announced_lock = True` or passing `issue_key="lock"`, allowing `heartbeat_loop()` to speak a duplicate lock announcement 2–4 seconds later.
     - Fixed by setting `self._has_announced_lock = True` and calling `self._speak(lock_msg, force=True, issue_key="lock")` in `_record_mac_switch_strike()`.
  3. **macOS Native `say` Lock Speech Could Trigger `AUDIO_ANOMALY` + Queued TTS Start Timing (`frontend/src/**`):**
     - In `frontend/src/components/Student/StudentApp.jsx`, `StudentView.jsx`, and `StudentMCQView.jsx`, when browser Web Speech lock TTS is skipped because `isMac() && window.__uaiAgentOnline` (the native macOS agent speaks via `say`), added `voiceAnnouncer.noteExternalSpeech(7500);` so `WebcamCapture.jsx`'s `isAudioOutputActive(4500)` suppresses microphone self-trigger `AUDIO_ANOMALY`.
     - In `frontend/src/services/voice.js`, set `this.lastSpeechStartedAt = now || Date.now();` immediately inside `_startUtterance()` before `window.speechSynthesis.speak(utter)` so queued utterances activate the suppression window right away even before async `onstart` fires.
  4. **Regression Coverage (`tests/test_voice_announcer_and_communication.py`):**
     - Extended `test_faculty_portal_bugfixes_and_alignment` with direct runtime tests for `proctor_agent.speak()` (`"blocked"` rejected, `"locked"` queued) and source assertions for `proctor_agent_posix.py`, `voice.js`, `StudentApp.jsx`, `StudentView.jsx`, and `StudentMCQView.jsx`.
- **Verification & Build Outputs (Observed After Final Code Edits):**
  - **Shell Syntax:** `bash -n launch_exam_kiosk.sh restore_workstation.sh build_agent_posix.sh` -> exited `0`.
  - **Frontend Lint, Hook Check & Build:**
    - `npm run lint` (`oxlint`): `Found 0 warnings and 0 errors.` (`69` files).
    - `npm run build` (`vite build`): `3264` modules transformed cleanly in `2.35s`.
    - `python3 tests/validate_frontend_and_system.py`: `PASSED: All React hooks across all JSX/JS files are properly imported!`
  - **`universal2` Native Agent Binary & Safe Read-Only CLI Checks:**
    - `bash build_agent_posix.sh` -> `client_agent/dist/exam_proctor_agent_macos` (`15,155,536` bytes), `lipo -archs`: `x86_64 arm64`, SHA-256: `50517206ee0422bf7c1ac4b278be6ae4e4a15ad6ae0feb17d6c16fe6b64fb3bd`.
    - Safe non-locking binary invocations: `--help` (`rc=0`), `--preflight-check` under `arm64` (`rc=0`) and `arch -x86_64` (`rc=0`), `--check-ax` (`rc=0`).
  - **Release Packaging & Checksums:**
    - `python3 scripts/package_kiosk_releases.py` refreshed `release-assets/UAI_Exam_Kiosk_macOS.zip` (`14,929,314` bytes, SHA-256 `44645d560b6a92c2b31a1a49221b1cc00e36d1c32eff0f02398fb160ac8e5745`) and `release-assets/SHA256SUMS.txt` (`shasum -a 256 -c SHA256SUMS.txt`: `15/15 OK`). *(Note: Windows `.exe` / Linux binaries in `client_agent/dist/` were not rebuilt from this macOS host; `client_agent/proctor_agent.py` received the `\blocked\b` `speak()` guard update.)*
  - **Automated Mocked Tests (after final test edit):**
    - `python3 -m pytest -q tests/test_cross_platform_agent.py tests/test_voice_announcer_and_communication.py tests/test_pre_exam_sanitation_and_anomaly_suppression.py`: **`189 passed`** in `22.71s`.
    - `python3 -m pytest tests/ --ignore=tests/test_docker_comprehensive.py --ignore=tests/test_docker_privilege_and_runtime.py -q`: **`707 passed, 42 skipped`** in `116.12s` *(Docker suites excluded for non-Docker host run).*

---

## 25. Final Sync, Windows Binary Rebuild & Production Server Readiness (2026-12-05 16:30 IST)

Pulled commit `e5ee543` (`def58d0..e5ee543`) onto the server host, verified the updated `universal2` macOS binary (`15,155,536` bytes, SHA-256 `50517206ee0422bf7c1ac4b278be6ae4e4a15ad6ae0feb17d6c16fe6b64fb3bd`), rebuilt the matching Windows executable (`r"\blocked\b"` word-boundary fix in `client_agent/proctor_agent.py`), regenerated all release packages, rebuilt Docker `examproctor-cloud:v1`, and verified live serving & test suites:

- **Windows & Cross-Platform Release Builds:**
  - `build_agent_exe.bat --no-pause` -> `client_agent/dist/exam_proctor_agent.exe` (`7,707,046` bytes, SHA-256 prefix `9ed2ad4d5075900d...`).
  - `npm run lint`: `0 warnings, 0 errors` (`69` files); `npm run build`: `4.71s`; `tests/validate_frontend_and_system.py`: `PASSED`.
  - `scripts/package_kiosk_releases.py`: `UAI_Exam_Kiosk_Windows.zip` (`7,534,985` bytes), `UAI_Exam_Kiosk_macOS.zip` (`14,929,314` bytes), `UAI_Exam_Kiosk_Linux.zip` (`8,718,447` bytes), plus updated `SHA256SUMS.txt`.
- **Docker Server (`examproctor-cloud:v1`) & Live Endpoints (`http://localhost:8080`):**
  - `GET /api/health` -> `{"status":"ok","version":"1.0.0","database":"supabase","monitor":"healthy","dropped_events":0}` (`HTTP 200`).
  - Verified live `HTTP 200` on `/`, `/faculty`, `/unlock`, `/api/public/languages` (`1,265` B), `/api/kiosk/exam_proctor_agent.exe` (`7,707,046` B), `/api/kiosk/exam_proctor_agent_macos` (`15,155,536` B), `/api/kiosk/exam_proctor_agent_linux` (`8,824,072` B), `/api/kiosk/restore_workstation.sh` (`35,840` B), and `/api/kiosk/launcher.zip` (`7,734,316` B).
- **Post-Rebuild Automated Verification:**
  - **Docker Linux `pytest -q` (`TMPDIR=/var/tmp/pytest_run`):** **`713 passed, 36 skipped, 0 failed`** (`189.11s`).
  - **Windows Host `pytest -q`:** **`726 passed, 23 skipped, 0 failed`** (`318.25s`), plus `17 passed` in `tests/test_docker_comprehensive.py` & `tests/test_docker_privilege_and_runtime.py` and `13 passed` in `tests/test_languages.py`.

---

## 26. Remaining UI Polish, Batch Cleanup & Persistent Windows Lab Desktop Pack (2026-12-05 17:00 IST)

Completed every remaining optional UI item, cleaned obsolete batch scripts, updated documentation, created the non-self-deleting Lab Desktop Windows bundle, rebuilt binaries/ZIPs/Docker, and verified end-to-end:

- **Frontend Fixes & Consistency:**
  - **`SettingsPage.jsx`:** Added `'None'` (`''`) prefix option to `PREFIX_OPTIONS` across `Profile`, `EditFacultyModal`, and `Access`, preventing plain names such as `"Super Administrator"` from defaulting to `'Dr.'`.
  - **`StudentMCQView.jsx`:** Added header **Messages** button (with unread badge) and collapsible `MessagesPanel` drawer (`Invigilator Messages`) matching the Coding IDE layout, marking messages read cleanly.
  - **Replaced All `window.prompt` Calls & Wired Async Archive Exports:**
    - Converted quick-lock reason prompts in `AnomaliesPage.jsx` & `SlotAnomaliesTab.jsx`, slot-clone prompts in `SlotsPage.jsx` & `SlotDetailPage.jsx`, and starter-file prompt in `PapersTab.jsx` into styled `<Modal>` dialogs (`0` remaining `window.prompt` calls across `frontend/src/`).
    - Added `facultyApi.downloadArchive(slotId, fallbackName)` (`frontend/src/services/api.js`) using `POST /export-job` + polling `GET /export-job/{job_id}` (with graceful `404`/`405` fallback) across `SlotDetailPage.jsx`, `ResultsTab.jsx`, and `DeleteSlotModal.jsx`.
- **Windows Batch Audit, Cleanup & Persistent Lab Desktop ZIP:**
  - Removed obsolete `START_WITH_GPU.bat` (superseded by `SETUP_GPU_DOCKER.bat`) and unreferenced `configure_student_firewall.bat` (auto-configured dynamically by `launch_exam_kiosk.bat`), and updated `README.md` and `docs/GPU_SETUP_GUIDE.md` (plus `MAC_VERIFICATION_LOG.md`).
  - Updated `launch_exam_kiosk.bat` and `RESTORE_STUDENT_LAPTOP.bat` to support `KEEP_LAB_FILES.flag`, `--keep-files` / `--lab-mode`, and `UAI_KEEP_LAB_FILES=1`: temporary `%ProgramData%\ExamProctor` session flags and Windows lockdown policies/hotkeys still restore completely on exit, while all launcher, restore, agent `.exe`, and `.zip` files remain preserved on shared lab desktops (BYOD downloads without `KEEP_LAB_FILES.flag` continue to self-clean).
  - Created persistent Lab Desktop archive at `C:\Users\venka\OneDrive - Universal Ai University\UAI_Exam_Lab_Desktop_Windows.zip` (`7,535,378` bytes, SHA-256 `93526ade9515d912bec9e255be1e852c19790b0e2f21a394b94640396fd1f82b`) containing `launch_exam_kiosk.bat`, `RESTORE_STUDENT_LAPTOP.bat`, freshly rebuilt `exam_proctor_agent.exe`, `KEEP_LAB_FILES.flag`, and `README_LAB_SETUP.txt`.
- **Observed Final Verification (Post-Final Code Edits):**
  - **Frontend Lint & Build:** `oxlint` `0 warnings, 0 errors` (`69` files); `vite build` (`3,264` modules) `3.60s`; `tests/validate_frontend_and_system.py` `PASSED`.
  - **Windows Agent EXE & Release ZIPs:** `build_agent_exe.bat --no-pause` -> `7,706,982` bytes; `scripts/package_kiosk_releases.py` refreshed `UAI_Exam_Kiosk_Windows.zip` (`7,535,301` bytes), `UAI_Exam_Kiosk_Linux.zip` (`8,718,447` bytes), `UAI_Exam_Kiosk_macOS.zip` (`14,929,314` bytes), and `SHA256SUMS.txt`.
  - **Docker (`examproctor-cloud:v1`) & Live Endpoints:** `docker compose up -d --build` healthy; `GET /api/health` returned `HTTP 200` (`"status":"ok","database":"supabase","monitor":"healthy","dropped_events":0`).
  - **Docker Linux `pytest -q` (`TMPDIR=/var/tmp/pytest_run`):** **`712 passed, 38 skipped, 0 failed`** (`227.72s`, excluding `test_docker_comprehensive.py`).
  - **Windows Host `pytest -q`:** **`740 passed, 10 skipped, 0 failed`** (`293.51s`, excluding Docker suites), plus **`17 passed`** (`67.04s`) in `tests/test_docker_comprehensive.py` + `tests/test_docker_privilege_and_runtime.py`.

---

## 27. Faculty Interactive Terminal (`/ws/faculty/run`), Slot-Only Temp Password, Kiosk Duplicate/Recycle Bin Cleanup & Final Verification (2026-12-05 17:23 IST)

- **Faculty Interactive Execution Terminal (`/ws/faculty/run`):**
  - Added owner-gated WebSocket `/ws/faculty/run` (`backend/main.py`) reusing `sandbox.interactive_session` + `_RateLimitedWebSocket` + shared `_load_candidate_files_sync`, supporting unsaved starter/solution buffers (`expect_init=1`) as well as candidate submission/draft viva execution.
  - Parameterized `frontend/src/components/Student/TerminalPanel.jsx` and wired dark `xterm.js` interactive terminals into `PapersTab.jsx` (**"Run in Interactive Terminal"**) and `CandidateDrawer.jsx` (**"Interactive Terminal"**) so faculty can compile, inspect live diagnostics, and type interactive `cin`/`scanf`/`input()` values directly like VS Code.
- **Slot-Scoped Temporary Candidate Password After Exam Launch:**
  - Confirmed and hardened `POST /api/faculty/slots/{slot_id}/candidates/{roll}/reset-password` (`scope: "SLOT_ONLY"`) to work during `DRAFT` and `LAUNCHED` exams while returning `409 Conflict` if the slot is `COMPLETED` or candidate `SUBMITTED`, updating only the slot's `candidates` row (`academic_students` Admin directory password remains 100% untouched).
  - Enhanced `CandidatesTab.jsx` and added a **"Temp Password"** modal directly inside `CandidateDrawer.jsx` with a random generator (`TMP-XXXXXX`), copy button, and slot-only scope notice.
- **Duplicate Kiosk Folder & Targeted Recycle Bin / Trash Cleanup:**
  - Updated `launch_exam_kiosk.bat` and `launch_exam_kiosk.sh` (BYOD mode only, strictly skipped when `KEEP_LAB_FILES.flag` / `--keep-files` / `UAI_KEEP_LAB_FILES=1` is present) to remove duplicate extracted `UAI_Exam_Kiosk*` / `Exam_Kiosk*` folders and purge matching `UAI_Exam_Kiosk*` / `Exam_Kiosk*` entries from Windows Recycle Bin (`Shell.Application` `Namespace(10)` `$R`/`$I` pairs) and macOS/Linux Trash without touching unrelated user files.
- **New Regression Suite (`tests/test_faculty_terminal_and_temp_password.py`):**
  - Covers slot-only temp password isolation after launch vs `academic_students`, `/ws/faculty/run` interactive Python & `g++` C++ BST runs + RBAC, `grading.output_matches` modes (`exact`, `contains`, `ignore_whitespace`), and cleanup script guards.
- **Observed Final Parallel Verification (Post-Final Edit):**
  - `oxlint`: **`0 warnings and 0 errors`** (`69` files); `vite build`: `3,264` modules (`6.09s`).
  - `release-assets/` + OneDrive persistent Lab Desktop archive (`UAI_Exam_Lab_Desktop_Windows.zip`: `7,535,696` bytes, SHA-256 `d93aefcdf06cf48dbf26cb003d4b06e031fdc4b463c7ad5d291ceb986a6bbc85`).
  - Docker `GET http://localhost:8080/api/health`: `HTTP 200` (`"status":"ok","database":"supabase","monitor":"healthy","dropped_events":0`).
  - **Docker Linux `pytest -q` + `bash -n`:** **`716 passed, 38 skipped, 0 failed`** (`225.18s`, including live `g++` C++ BST interactive terminal & test-case evaluation).
  - **Windows Host `pytest -q`:** **`744 passed, 10 skipped, 0 failed`** (`294.78s`).
  - **Docker Live Comprehensive & Runtime Suites:** **`17 passed, 0 failed`** (`77.03s`).

---

## 28. Default Logo Asset Removal & Faculty Portal Performance Optimization (2026-12-05)

- **Default Logo Removal (Zero Code-Bundled Image Assets):**
  - Removed `DefaultCrestSvg` from `frontend/src/components/Common/ExamLogo.jsx`; only renders the logo `<img>` wrapper when an optional custom `branding.logo_url` is configured (`banner && !logoSrc` returns `null`).
  - Deleted `frontend/public/favicon.svg` and removed `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />` from `frontend/index.html`.
  - Updated `frontend/src/context/BrandingContext.jsx` to remove the `/favicon.svg` fallback `<link>` injection and added `uai_branding_ts` (`60s` client `localStorage` cache) so `/api/public/branding` does not block mount on repeat page loads.
  - Note: If an administrator previously uploaded a custom logo PNG into live Supabase `system_settings`, it remains stored until cleared via **Settings -> Branding & Logo -> Remove Custom Logo**.
- **Backend & Faculty Portal Latency Optimization:**
  - `backend/exam_service.py` & `backend/main.py`:
    - Raised `get_branding()` cache TTL from `5.0s` to `300.0s` (still invalidated immediately in `update_branding()`) and added `Cache-Control: public, max-age=60` on `GET /api/public/branding`.
    - Added `_slots_overview_cache` (`4.0s` TTL) in `list_slots()` with write-through invalidation on slot/candidate/question-set/telemetry writes.
    - Added `_qsets_cache` (`30.0s` TTL) in `get_question_sets()`, invalidated on slot/question-set/clone mutations.
    - Added `_cand_names_cache` (`20.0s` TTL) and replaced the N+1 `for sid in slot_ids:` loop in `service.telemetry()` with a single batch `IN` query (`candidates`, `columns="slot_id,roll_number,full_name,assigned_set"`).
    - Pruned `candidate_summaries()` `security_telemetry` columns to `roll_number,severity,event_type,timestamp,points` and parallelized `v_candidate_summary` + `telemetry_batch` via `ThreadPoolExecutor(max_workers=2)`.
    - Parallelized `service.dashboard()`, `_slot_detail()`, and `all_telemetry()` queries via `ThreadPoolExecutor(max_workers=2)`.
  - Frontend Polling & WebSocket Throttling (`DashboardPage.jsx`, `SlotsPage.jsx`, `SlotDetailPage.jsx`, `MonitorTab.jsx`, `AnomaliesPage.jsx`, `SlotAnomaliesTab.jsx`):
    - Lengthened background poll intervals (`15s->30s`, `20s->30s`, `30s->45s`, `10s->20s`).
    - Separated high-frequency WebSocket bursts (`telemetry`, `presence`, `draft_saved`) onto an `8000ms` debounced `bgRefresh` while preserving `600ms`/`700ms` fast refresh for structural mutations (`slot_changed`, `candidate_changed`, `submission`, `submission_removed`).
    - Reduced initial telemetry fetch limits in `AnomaliesPage.jsx` (`1500 -> 500`) and `SlotAnomaliesTab.jsx` (`3000 -> 600`).
  - Updated `tests/test_voice_announcer_and_communication.py` to assert default logo removal cleanly against `frontend/dist/index.html` and optional `frontend/index.html`.
- **Observed Live & Parallel Verification (Post-Final Edit):**
  - `GET http://localhost:8080/api/health`: `HTTP 200` (`x-request-time: 0.001s`, `"status":"ok","database":"supabase","monitor":"healthy","dropped_events":0`).
  - `GET http://localhost:8080/api/public/branding`: `HTTP 200`, `0.545s` cold -> `0.024s` warm (`size=30927B`).
  - Faculty endpoint benchmarks against live Docker server (`http://localhost:8080` after backend/frontend build):
    - `/api/faculty/slots`: `619.8ms / 487.2ms` -> `15.6ms / 17.9ms`
    - `/api/faculty/telemetry`: `1,304.1ms / 1,131.0ms` (`limit=1500`, `525,670B`) -> `514.4ms / 416.9ms` (`limit=500`, `288,848B`)
    - `/api/faculty/slots/slot-356edfed749a4a97`: `711.4ms / 652.2ms` -> `482.9ms / 204.3ms`
    - `/api/faculty/slots/slot-356edfed749a4a97/telemetry`: `761.4ms / 746.0ms` -> `347.1ms / 349.8ms`
  - `oxlint`: **`0 warnings and 0 errors`** (`69` files, `105` rules); `python tests/validate_frontend_and_system.py`: `PASSED`.
  - **Docker Linux `pytest -q`:** **`716 passed, 38 skipped, 0 failed`** (`237.00s`).
  - **Windows Host `pytest -q`:** **`744 passed, 10 skipped, 0 failed`** (`312.15s`).
  - **Docker Live Comprehensive & Runtime Suites:** **`17 passed, 0 failed`** (`78.11s`).

---

## 29. CI/CD Pipeline Fix, Container Rename, Branding Neutralization & Restoration Hardening (2026-12-05)

- **CI/CD Pipeline Fix (`docker-compose.yml`, `.github/workflows/ci.yml`):**
  - Updated `docker-compose.yml` `env_file` from required `.env` to `{ path: .env, required: false }` so `docker compose -f docker-compose.yml -f docker-compose.gpu.yml config --quiet` succeeds cleanly in fresh CI runners where `.env` is absent/gitignored.
  - Updated `.github/workflows/ci.yml` launcher verification check (`curl ... /api/kiosk/launcher.bat | grep -q "SECURE STUDENT KIOSK LAUNCHER"`).
- **Removed `.toUpperCase()` from `short_name`:**
  - Removed forced `.toUpperCase()` transformations on branding `short_name` in `SettingsPage.jsx`, `ExamLogo.jsx`, `UnlockPortal.jsx`, `StudentLoginModal.jsx`, and `SlotFormModal.jsx` so any casing configured by the administrator is preserved verbatim.
  - Added `test_branding_short_name_dynamic` mixed-case verification and `test_frontend_short_name_preserves_admin_casing` in `tests/test_in_person_unlock.py`.
- **Docker Container Rename & Removal of Hardcoded Institution Defaults:**
  - Renamed Compose stack (`examproctor`) and container names across `docker-compose.yml`, `docker-compose.gpu.yml`, `.github/workflows/docker-publish.yml`, `SETUP_GPU_DOCKER.bat`, `quick_deploy.bat`, `pre_exam_check.bat`, `open_server_firewall.bat`, `clear_database.bat`, `cleanup_old_data.bat`, `stop_server.bat`, `stop_server.sh`, `scripts/backup_exam_data.py`, `README.md`, and `tests/conftest.py`:
    - `uai-exam-server` -> `exam-server`
    - `uai-exam-mysql` -> `exam-mysql`
    - `uai-exam-postgres` -> `exam-postgres`
  - Removed hardcoded institution branding/emails/names from defaults across `.env.example`, `backend/config.py`, `backend/main.py`, `backend/exam_service.py`, `backend/evidence_packager.py`, `backend/*.py` headers, `Dockerfile`, `docker-entrypoint.sh`, `supabase_schema.sql`, `client_agent/proctor_agent.py`, `launch_exam_kiosk.bat`, `launch_exam_kiosk.sh`, `restore_workstation.sh`, `RESTORE_STUDENT_LAPTOP.bat`, `unlock.ps1`, and `scripts/package_kiosk_releases.py` (while retaining backward-compatible cleanup of legacy `UAI Exam*` / `uai-exam-*` artifacts/rules).
- **Hardened `RESTORE_STUDENT_LAPTOP.bat` & Rebuilt Binaries/Archives:**
  - Added `Policies\Explorer` `NoLogoff`/`NoClose` and `Policies\System` `NoLogoff`/`HideFastUserSwitching` cleanup to Step 1 & Step 5/7, `VideoCaptureAllowed`/`AudioCaptureAllowed` cleanup to Step 4, `orig_touchpad_hklm.reg` + per-SID snapshot imports across both `ExamProctor` and `UAIExam` state directories before `ExamKernUnlock`, dual secondary blanker destruction (`ExamProctor - Secondary Display Disabled` + legacy `UAI Exam - Secondary Display Disabled`), and scoped firewall rule cleanup (`^(ExamProctor|UAI Exam) - (HTTP|HTTPS|Dev Port|WebSocket)`) that avoids removing server firewall rules.
  - Added `test_restore_student_laptop_bat_complete_parity` in `tests/test_kiosk_restoration_guarantee.py`.
  - Rebuilt `client_agent/dist/exam_proctor_agent.exe` (`7,707,145` bytes), regenerated `release-assets/` ZIPs/SHA256SUMS (`UAI_Exam_Kiosk_Windows.zip` `7,536,625` bytes), and updated `C:\Users\venka\OneDrive - Universal Ai University\UAI_Exam_Lab_Desktop_Windows.zip` (`7,536,135` bytes).
- **Observed Final Parallel Verification:**
  - `oxlint`: **`0 warnings, 0 errors`** (`69` files); `npm test` + `vite build` (`3,264` modules); `python tests/validate_frontend_and_system.py`: `PASSED`.
  - Docker containers (`exam-server`, `exam-mysql`, `exam-postgres`): all **`Up (healthy)`**; `GET http://localhost:8080/api/health` returned `HTTP 200`.
  - **Docker Linux `pytest -q`:** **`718 passed, 38 skipped, 0 failed`** (`212.08s`).
  - **Windows Host `pytest -q`:** **`746 passed, 10 skipped, 0 failed`** (`296.50s`).
  - **Docker Live Comprehensive & Runtime Suites:** **`17 passed, 0 failed`** (`76.31s`).


## 30. Classroom Voice Commands, Neighbor Audio Crosstalk Grace & Completion Timer Fix (2026-12-05)

- **Root Cause Analysis on Live `UAI-TEST` (`slot-356edfed749a4a97`, `126` candidates, `56` events):**
  - `13` of `56` events (`~23%`) were `AUDIO_ANOMALY` (`MEDIUM`, `src=BROWSER`, `pts=1`), including events firing `6s` after `EXAM_STARTED` (`UAI05BT12538`) and within `1s` across adjacent seats (`UAI05BT22531` and `UAI05BT22550` at `16:26 UTC`) with RMS `0.062-0.097` due to `autoGainControl: true`, `noiseSuppression: false`, and loud speaker TTS (`100%` volume) on neighboring laptops.
  - Verified webcam snapshot persistence for `UAI-TEST`: images are stored on the server Docker volume `/app/data/snapshots/<slot_id>/<roll>/` (keeping baseline `{ROLL}.jpg` plus latest `snapshot_<ts>.jpg`) rather than inside Supabase Postgres tables.
- **Prevented Neighbor Laptop TTS Crosstalk (`backend/exam_service.py`, `backend/main.py`, `frontend/src/components/Student/StudentApp.jsx`, `frontend/src/components/Student/WebcamCapture.jsx`):**
  - Added `trigger_slot_audio_grace` / `is_slot_in_audio_grace` (`_slot_audio_grace_until`) to `ExamService`: whenever any candidate receives an audible warning (`cand_warn` with `announce_audio=True`), audible broadcast (`send_message` with `announce_audio=True`), start (`EXAM_STARTED`), lock (`AUTO_LOCKED`/`FACULTY_LOCK`/`MAC_SWITCH_LIMIT_LOCK`/`LOCKDOWN_THRESHOLD_EXCEEDED`), or submission/completion (`EXAM_SUBMITTED`/`AUTO_SUBMITTED`/`FORCE_SUBMITTED`/`complete_slot`), the server enters a `10-12s` room-TTS grace window and broadcasts `audio_grace` over WebSocket (`voiceAnnouncer.noteExternalSpeech`). During this window, neighbor `AUDIO_ANOMALY` / `VOICE_DETECTED` events are suppressed (`suppressed: True, reason: "slot_tts_grace"`) with zero points added.
  - Hardened `WebcamCapture.jsx` microphone capture (`noiseSuppression: true`, `autoGainControl: false`), raised sustained vocal trigger thresholds (`rms > 0.08 && vocalAvg > 45` for `4` consecutive ticks), and set a `25000ms` cooldown on `AUDIO_ANOMALY`.
- **Preserved Full `"Exam completed."` Voice Output on Conclusion (`frontend/src/services/voice.js`, `frontend/src/components/Student/StudentApp.jsx`, `client_agent/proctor_agent.py`):**
  - Added `waitForSpeechCompletion(maxWaitMs = 7000)` to `VoiceAnnouncer` and updated `StudentApp.jsx` auto-close effect to wait for both a `6000ms` minimum timer and `voiceAnnouncer.waitForSpeechCompletion(7500)` before closing the window.
  - Updated `client_agent/proctor_agent.py` `heartbeat_loop` (`is_finished` when not an emergency evacuation) to flush telemetry, disable enforcement, and wait `6.5s` + `wait_for_speech_completion(2.0)` before calling `_write_flag()` and `_terminate_kiosk_browser()`.
- **Shortened Voice Commands & Eliminated Duplicate Lock Voice (`frontend/src/services/voice.js`, `frontend/src/components/Student/*.jsx`, `client_agent/proctor_agent.py`, `client_agent/proctor_agent_posix.py`):**
  - Shortened announcements to `'Exam started.'`, `'Exam completed.'`, and `'System locked. Contact invigilator.'`.
  - Removed the `isMac() &&` guard in `StudentApp.jsx`, `StudentView.jsx`, and `StudentMCQView.jsx` so whenever the desktop agent (`window.__uaiAgentOnline`) is active on either Windows or macOS, the browser suppresses its duplicate lock speech and delegates to the OS agent (`noteExternalSpeech(7500)`).
- **Rebuilt Packages & Observed Verification:**
  - `oxlint`: **`0 warnings, 0 errors`** (`69` files); `npm test` + `vite build` (`3,264` modules); `python tests/validate_frontend_and_system.py`: `PASSED`.
  - Rebuilt `client_agent/dist/exam_proctor_agent.exe` (`7,708,332` bytes), regenerated `release-assets/` (`UAI_Exam_Kiosk_Windows.zip` `7,537,878` bytes, `UAI_Exam_Kiosk_Linux.zip` `8,718,634` bytes, `UAI_Exam_Kiosk_macOS.zip` `14,929,704` bytes), and updated `C:\Users\venka\OneDrive - Universal Ai University\UAI_Exam_Lab_Desktop_Windows.zip` (`7,536,950` bytes).
  - Rebuilt & started Docker stack (`exam-server`, `exam-mysql`, `exam-postgres` healthy; `GET http://localhost:8080/api/health` -> `HTTP 200`, `monitor: healthy`, `dropped_events: 0`).
  - **Docker Live Comprehensive & Privilege Suites:** **`17 passed, 0 failed`** (`66.98s`).
  - **Docker Linux `pytest -q` (`TMPDIR=/var/tmp/pytest_run`):** **`721 passed, 36 skipped, 0 failed`** (`188.40s`).
  - **Windows Host `pytest -q`:** **`747 passed, 10 skipped, 0 failed`** (`276.18s`). *(Held locally per user instruction — NOT pushed to GitHub.)*

## 31. Slot Audio Recognition Toggle (Default OFF), Baseline Webcam ZIP Export & Temporary Warning Pause (2026-12-05)

- **Added Per-Slot `audio_proctoring` Toggle (Default `False` / OFF):**
  - Updated `supabase_schema.sql` (`audio_proctoring BOOLEAN NOT NULL DEFAULT FALSE`), `backend/database.py` (`BOOL_COLUMNS`, `TABLE_COLUMNS["exam_slots"]`, `_enrich_rows`, and SQLite migration), `backend/main.py` (`SlotIn`), and `backend/exam_service.py` (`_clean_slot_input`, `create_slot`, `clone_slot`, live `LAUNCHED` `update_slot` + `slot_updated` WebSocket broadcast, `student_state`, and `log_event` enforcement).
  - Updated `frontend/src/components/Faculty/SlotFormModal.jsx` to place the **`Audio Recognition (Speech Detection)`** toggle alongside **`Auto-lock on threshold`** and **`Auto-lock threshold (violation points)`**, defaulting `false`, and editable both at slot creation and live during an active exam; added live `Audio scan: ON/OFF` status badge to `SlotDetailPage.jsx`.
  - Updated `frontend/src/components/Student/StudentApp.jsx` and `frontend/src/components/Student/WebcamCapture.jsx` to decouple audio scanning into an independent `useEffect([audioProctoringEnabled])`: when `audio_proctoring` is `false`, Chrome does not open microphone capture or run `AudioContext` scanning; when enabled (`true`), `WebcamCapture.jsx` uses `noiseSuppression: true`, `autoGainControl: false`, sustained vocal detection (`rms > 0.065 && vocalAvg > 38` for `3` ticks, `18000ms` cooldown), and automatically pauses scanning cleanly during any system/faculty TTS or `audio_grace` warning window (`voiceAnnouncer.isAudioOutputActive(4500)`).
  - Expanded temporary warning pause in `backend/main.py` (`cand_warn`) and `backend/exam_service.py` (`send_message`) so faculty warnings (`12.0s` spoken / `8.0s` silent) and announcements (`12.0s` / `6.0s`) trigger `audio_grace` across the slot.
- **Included Student Baseline Webcam Images in Slot Archive & Deletion ZIPs (`backend/main.py`):**
  - Updated `_build_export_zip_file()` (used by synchronous `/export.zip`, background export jobs, and Delete Slot Archive) to embed each student's baseline webcam JPEG snapshot (falling back to latest captured frame) at `WEBCAM_SNAPSHOTS/<assigned_set>/<roll>_baseline.jpg` (`ZIP_STORED`) and record `auto_lock` and `audio_proctoring` inside `EXAM_SLOT_DETAILS.json`.
- **Rebuilt & Verified Across All Suites (Held Locally, Not Pushed):**
  - Frontend `oxlint` (`0 warnings, 0 errors`, `69` files), `npm test`, `vite build` (`3,264` modules), and `python tests/validate_frontend_and_system.py` (`PASSED`).
  - Rebuilt & restarted Docker stack (`exam-server`, `exam-mysql`, `exam-postgres` healthy; `GET http://localhost:8080/api/health` -> `HTTP 200`, `monitor: healthy`, `dropped_events: 0`).
  - **Docker Live Comprehensive & Privilege Suites:** **`17 passed, 0 failed`** (`61.95s`).
  - **Docker Linux `pytest -q` (`TMPDIR=/var/tmp/pytest_run`):** **`721 passed, 36 skipped, 0 failed`** (`180.55s`).
  - **Windows Host `pytest -q`:** **`747 passed, 10 skipped, 0 failed`** (`280.33s`).

## 32. DB-Backed First & Last Webcam Snapshots, Per-Set Folder ZIP Export & Industrial System Hardening (2026-12-05)

- **DB-Backed First & Last Webcam Persistence (`supabase_schema.sql`, `backend/database.py`, `backend/snapshot_manager.py`, `backend/main.py`):**
  - Added `first_snapshot_b64`, `latest_snapshot_b64`, `first_snapshot_at`, `latest_snapshot_at` columns to `candidates` (plus lightweight `has_first_snapshot`, `has_latest_snapshot`, `first_snapshot_at`, `latest_snapshot_at` flags in `v_candidate_summary`), along with `TABLE_COLUMNS["candidates"]`, `_enrich_rows` defaults, and SQLite `_ensure_cols("candidates")` migrations for unmigrated-Postgres resilience.
  - Added `SnapshotManager.get_latest_only_snapshot(slot_id, roll_number)` so `latest` queries do not silently fall back to the baseline `{ROLL}.jpg` when only one frame exists on disk.
  - Added `_detect_image_media_and_ext()`, `_persist_candidate_snapshots()` (persisting up to `250 KB` baseline + latest frames on upload in `agent_snapshot_upload` and `student_snapshot_upload`), and `_load_cand_first_last_snapshots()` (disk-first with transparent database fallback) across `faculty_get_snapshot` and `faculty_snapshot_info`.
- **Per-Set Student Folder Organization in Archive & Deletion ZIPs (`backend/main.py`, `backend/exam_service.py`):**
  - Updated `_build_export_zip_file()` to write temp ZIPs under `DATA_DIR / "exports_tmp"` (swept on startup), sanitize `starter/` and `UNSUBMITTED_DRAFTS/` relative paths via `sandbox.safe_rel_path()`, decode `__BASE64__:`/`data:` payloads via `_decode_draft_content()`, raise telemetry cap to `50,000` events, and embed both first & last webcam images (`webcam_first.<ext>` and `webcam_last.<ext>`) inside **`ANSWER_SCRIPTS_BY_SET/{assigned_set}/{roll}/webcam/`**, **`UNSUBMITTED_DRAFTS/{assigned_set}/{roll}/webcam/`**, and **`WEBCAM_SNAPSHOTS/{assigned_set}/`**.
- **Industrial-Standard Hardening Across Stack:**
  - **Backend (`backend/main.py`, `backend/exam_service.py`, `backend/sql_engines.py`):** Added `agent_limiter` on `/api/agent/snapshot`; closed TOCTOU race in `cand_reset_password` by loading & validating `SUBMITTED` status inside `service.lock_for(...)`; upgraded `/api/health` to run `repo.ping()` (`503` on DB failure) and verify `data_dir_writable`; bounded `ws_student`/`ws_faculty` `send_json` with `5.0s` timeouts; swept `exports_tmp` & bounded background export job TTL (`1800s`) with executor shutdown in `lifespan`; fixed SQL `split_sql()` `CASE ... END` `begin_depth` tracking, added thread-locking + `4,096` eviction cap on SQL engine caches, enforced MySQL `--local-infile=0`, and blocked `ATTACH`/`DETACH DATABASE` + sleep benchmarks in `_SQL_INLINE_DIRECTIVE_RE`.
  - **Frontend (`frontend/src/components/Faculty/*`, `frontend/src/components/Student/*`, `frontend/src/styles/faculty.css`):** Preserved prior `AuthImage` frame during refreshes, added click-to-zoom lightbox `Modal` for both Baseline & Live webcam panels in `CandidateDrawer.jsx`, added `role="dialog" aria-modal="true"` & button `aria-label`s to `Modal`/`Drawer`, made `.f-toggle` keyboard-focusable, hid `"Switch to Code & Run"` in MCQ mode, guarded binary runs & stopped non-`LAUNCHED` file polling, added `ResultsTab` load/error/action guards; added MCQ `30/10/5/1 min` milestone warnings, inline `Live / Reconnecting…` indicator, error toasts on save failure, and `submitAck` confirm check in `StudentMCQView.jsx`; cleared browser speech lock & emitted `AUDIO_BLOCKED` telemetry when mic permission is denied; fixed `TerminalPanel.jsx` `activeEntry` handoff, debounced `WebviewPreview.jsx`, cleared `UnlockPortal.jsx` form state on reset, and converted `PreExamBriefing.jsx` accordion header to `<button type="button">`.
  - **Kiosk Agents, Launchers & CI (`client_agent/proctor_agent.py`, `client_agent/proctor_agent_posix.py`, `launch_exam_kiosk.sh`, `restore_workstation.sh`, `launch_exam_kiosk.bat`, `scripts/package_kiosk_releases.py`, `.github/workflows/ci.yml`):** Added `127.0.0.1` loopback policy alias, blocked `Ctrl+R`/`Ctrl+Shift+R/P/K` in Linux key policy, allowed forced `"locked"` speech and `spd-say --wait` + `wait_for_speech_completion()`, gated watchdog/volume/clipboard loops cleanly on `enforcing`, cleaned Windows webcam/origin policy subkeys on restore, fixed POSIX `--keep-files`/`--lab-mode` arg order, Wayland/GDM `Xauthority` probing, root `_agent_alive` (`sudo -n kill -0`), and `7s` finish-flag polling, hardened deterministic `release-assets/` ZIP builds, and updated CI path triggers.
- **Rebuilt Packages & Observed Final Verification (Held Locally — NOT Pushed to GitHub):**
  - Frontend: `oxlint` **`0 warnings, 0 errors`** (`69` files), `npm test` passed, `vite build` (`3,264` modules), and `python tests/validate_frontend_and_system.py` (`PASSED`).
  - POSIX syntax: `bash -n /app/launch_exam_kiosk.sh /app/restore_workstation.sh` (`BASH_SYNTAX_OK`).
  - Rebuilt `client_agent/dist/exam_proctor_agent.exe` (`7,707,283` bytes), `release-assets/` (`UAI_Exam_Kiosk_Windows.zip` `7,735,831` bytes, `UAI_Exam_Kiosk_Linux.zip` `8,844,730` bytes, `UAI_Exam_Kiosk_macOS.zip` `15,188,242` bytes), and `C:\Users\venka\OneDrive - Universal Ai University\UAI_Exam_Lab_Desktop_Windows.zip` (`7,735,164` bytes, SHA-256 `169277aa7c2326a4423978ca2c4153db9a64c0221688d129ab0750b4ef220ddc`).
  - Docker stack (`exam-server`, `exam-mysql`, `exam-postgres`): all **`Up (healthy)`**; `GET http://localhost:8080/api/health` returned `HTTP 200` (`database: supabase`, `database_ok: true`, `data_dir_writable: true`, `monitor: healthy`, `dropped_events: 0`).
  - **Live Browser Verification (`http://localhost:8080/`, `/faculty`, `/unlock`):** **`0` console errors, `0` failed network requests** (`HTTP 200` across all 3 routes; interactive `/unlock` form validation & route switching verified).
  - **Docker Live Comprehensive & Privilege Suites:** **`17 passed, 0 failed`** (`71.02s`).
  - **Targeted Snapshot & Voice Regression Suite:** **`182 passed, 4 skipped, 0 failed`** (`6.15s`).
  - **Docker Linux `pytest -q` (`TMPDIR=/var/tmp/pytest_run`):** **`721 passed, 36 skipped, 0 failed`** (`213.69s`).
  - **Windows Host `pytest -q`:** **`747 passed, 10 skipped, 0 failed`** (`295.45s`).
