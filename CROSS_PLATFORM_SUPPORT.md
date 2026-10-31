# Multi-OS Support — Windows, macOS, Linux (v7.3)

Students can now sit the exam from **Windows 10/11, macOS 12+ and Linux** (Ubuntu/Debian/Fedora-class,
X11 or Wayland). The exam server itself runs anywhere Docker runs (Windows, macOS, Linux).
This document supersedes the effort estimates in `MACOS_COMPATIBILITY_REPORT.md`: the macOS agent was built
without the PyObjC dependency chain and the plan to "rewrite 600+ lines" turned into a platform adapter that
reuses the existing heartbeat/reporting core.

## 1. Support matrix

| | Windows | macOS | Linux | Phone / tablet / Chromebook |
|---|---|---|---|---|
| Student exam portal (browser) | ✅ | ✅ | ✅ | ✅ (browser-only) |
| Kiosk launcher | `.bat` / `.zip` | `.command` / `.zip` | `.sh` / `.zip` | — |
| Security agent | native `.exe` | Python 3.8+ (no pip packages) | Python 3.8+ (no pip packages) | **none exists** |
| Keyboard lock | low-level hook | CGEventTap (Accessibility permission) | evdev grab + uinput (needs `sudo`; X11 **and** Wayland) | — |
| Block banned apps | ✅ | ✅ | ✅ | — |
| Keep exam window in front | ✅ | ✅ (`lsappinfo` + `open -a`) | X11 only (`xdotool`); Wayland: not possible | — |
| Clipboard flush (1 s) | ✅ | ✅ `pbcopy` | ✅ `xsel`/`xclip`/`wl-copy` | — |
| Volume lock to 100 % | ✅ | ✅ `osascript` | ✅ `pactl`/`wpctl` | — |
| Speech warnings | SAPI | `say` | `spd-say`/`espeak` | — |
| Multi-monitor / VM / remote / USB detection | ✅ | ✅ | ✅ | — |
| Browser policies (DevTools off, URL allow-list…) | registry | managed-preferences plist | `/etc/*/policies/managed/*.json` | — |
| Mission Control / hot corners | n/a | disabled during exam, restored after | n/a | — |

**Tablets, phones, Chromebooks** cannot run an OS-level agent. A faculty member can switch off
*Require security agent* on a slot to allow them in browser-only mode (fullscreen / tab-switch / paste / DevTools
detection still apply). The briefing page tells such a candidate clearly when the slot requires the agent.

## 2. What the agent cannot do (and says so)

The agent reports **what it can actually enforce** to the faculty portal as an `AGENT_CAPABILITIES` event at start-up,
and raises `KEYBOARD_HOOK_UNAVAILABLE` (HIGH) when the keyboard lock failed — so an invigilator never assumes more
protection than exists.

* **macOS** has no equivalent of disabling Task Manager without MDM. Cmd+Opt+Esc is blocked by the tap, but the
  student can revoke the Accessibility permission mid-exam; the tap then dies and the event above is raised.
  Trackpad swipes between Spaces cannot be blocked from user space (Mission Control keys and hot corners are).
* **Linux/Wayland** compositors expose no API for "which window has focus", so the foreground lock is off there
  (use an *Xorg* login for full enforcement). The evdev keyboard grab, process killer and browser policies do work.
* **Everyone**: a student with admin rights and enough time can defeat any user-space agent; the agent key is derived
  from the slot+roll and visible in the launcher's command line. These are inherited design limits, not regressions.

## 3. How a student starts (per OS)

1. Log in, open the briefing page — the OS tab for the current device is pre-selected.
2. **Download .zip** (recommended) and extract.
3. * **Windows**: right-click the `.bat` → *Run as administrator* (unchanged).
   * **macOS**: right-click the `.command` → *Open*; enter the Mac password; enable **Terminal** under
     *Privacy & Security → Accessibility* **and** *Input Monitoring* (the launcher opens the page).
   * **Linux**: `bash ./UAI_Exam_Kiosk_<roll>.sh`; enter the sudo password.
4. When the badge turns **AGENT CONNECTED**, press *Enter lockdown & begin*.

Requirements on macOS/Linux student machines: Chrome, Chromium or Edge; Python 3.8+ (macOS:
`xcode-select --install`); Linux extras recommended: `xdotool xsel` (`wl-clipboard` on Wayland), `libnss3-tools`
(only needed for HTTPS with the private CA).

The launcher ignores Ctrl+C, restores everything on exit (also on a closed terminal), removes its temp data, and
`restore_workstation.sh` (lab assistants) undoes a crashed session.

## 4. Server hosts

`deploy_server.sh [--https]`, `stop_server.sh`, `run_server.sh` mirror the `.bat` files for macOS/Linux hosts.
`build_agent_unix.sh` is an *optional* PyInstaller build if you prefer a single binary (build on the target OS/arch;
sign + notarize on macOS).

## 5. What changed in the code

| Area | Change |
|---|---|
| `client_agent/proctor_agent_posix.py` | **new** — mac/Linux watchdog built on the Windows `Watchdog` base class (reuses heartbeat, event queue, shutdown). Pure functions for key policy / process matching / browser policy are unit-tested. |
| `client_agent/proctor_agent.py` | entry point picks the Windows or POSIX watchdog; new `--policy apply|restore`. Windows code path untouched. |
| `launch_exam_kiosk.sh`, `restore_workstation.sh`, `deploy_server.sh`, `stop_server.sh`, `run_server.sh`, `build_agent_unix.sh` | **new** shell equivalents of the `.bat` files (bash 3.2 compatible). |
| `backend/main.py` | launcher/zip endpoints accept `?os=windows\|macos\|linux` (auto-detected from the User-Agent when omitted); new `/api/kiosk/launcher.sh`, `.command`, `/api/kiosk/agent/<file>` (allow-list), `/api/public/platforms`. Shell substitutions use a strict character whitelist. Zips keep the launcher's executable bit. |
| `backend/exam_service.py` | telemetry events `AGENT_CAPABILITIES`, `KEYBOARD_HOOK_UNAVAILABLE`. |
| Frontend | OS tabs + per-OS instructions on the briefing page; **macOS ⌘ handling** (previously every Cmd+key press was reported as a "Windows key" violation and Option+Arrow was blocked); ⌘/⌥ labels in the shortcuts dialog. |
| `Dockerfile` | ships the new launcher/restore scripts. |

## 6. Verification status — be precise about what was actually run

| Check | Result |
|---|---|
| Unit tests for both key policies, process matching, policy files, evdev state machine | ✅ 116 pass on Windows; 119 pass on real Linux (Ubuntu 24.04 / WSL) |
| Server endpoints, templating, injection rejection, zip permissions | ✅ 33 tests |
| Linux agent end-to-end against a stub exam server (heartbeat, `AGENT_CAPABILITIES`, banned process killed, innocent process spared, clean exit on server command) | ✅ real Linux |
| Browser-policy write/remove as root in real `/etc` | ✅ real Linux |
| `uinput` virtual-keyboard ioctl sequence accepted by a real kernel | ✅ (WSL has no `/dev/input`, so the physical-keyboard grab itself was **not** exercised) |
| `bash -n` on every shell script | ✅ |
| macOS: CGEventTap, Accessibility flow, `lsappinfo`, managed-prefs plist honoured by Chrome, Dock settings | ⚠️ **written to Apple's documented APIs but NOT run on a Mac** |
| Linux: evdev grab on a physical keyboard, `xdotool` focus loop, Chrome reading `/etc/opt/chrome/policies` | ⚠️ **not run on a desktop session** |

### Hardware checklist (please run once per OS before a real exam)

- [ ] Launcher completes; badge turns AGENT CONNECTED; exam starts in kiosk fullscreen
- [ ] macOS: Cmd+Tab, Cmd+Space, Cmd+Q, Cmd+Shift+4, Ctrl+←/→, F3 are swallowed and appear in the faculty portal
- [ ] Linux: Super, Alt+Tab, Ctrl+Alt+F3, Ctrl+Alt+T, PrintScreen are swallowed; typing (incl. AltGr characters) works
- [ ] Cmd/Ctrl+S saves inside the IDE; Cmd/Ctrl+C/V work in the editor only; no violation points for normal typing
- [ ] Start Discord/Slack/Firefox → killed within ~2 s; Chrome and Terminal untouched
- [ ] Plug a second monitor and a USB stick → events raised
- [ ] Revoke Accessibility (mac) / run without sudo (Linux) → `KEYBOARD_HOOK_UNAVAILABLE` shows up
- [ ] After submit and after a forced `Ctrl+C`/closed terminal: keyboard, Dock, volume, policies all restored; `~/.uai_exam` gone
- [ ] Two-hour soak without crashes

## 7. Troubleshooting

| Symptom | Fix |
|---|---|
| macOS: "agent could not start" | Install Python 3 (`xcode-select --install`); run from *Terminal*, not a sandboxed shell |
| macOS: keyboard lock inactive | System Settings → Privacy & Security → Accessibility **and** Input Monitoring → enable Terminal, relaunch |
| Linux: "cannot create the virtual keyboard" | `sudo modprobe uinput` (and make it persistent with `/etc/modules-load.d/uinput.conf`) |
| Linux: keyboard seems dead after a crash | Unplug/replug or `sudo pkill -f proctor_agent.py`; the grab is released when the process ends |
| Linux Wayland: focus not enforced | Log in with an *Xorg* session |
| Chrome still shows DevTools | Open `chrome://policy`; the managed policy must be listed. Snap/Flatpak builds read different directories |
| HTTPS deployment: certificate error | Ship `server_ca.crt` in the zip (Caddy root); on Linux install `libnss3-tools` so Chrome can trust it |
