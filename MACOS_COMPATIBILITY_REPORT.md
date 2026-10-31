> **Update (v7.3):** macOS and Linux student support has been implemented — see [CROSS_PLATFORM_SUPPORT.md](CROSS_PLATFORM_SUPPORT.md). The effort estimates below are historical; the agent did not need PyObjC or a full rewrite.

# macOS Compatibility Analysis Report

## Executive Summary

**Will this project work on macOS?** **PARTIAL - with significant development effort required**

The Online_Exam_Deployment project can run on macOS, but requires substantial modifications. The backend server, frontend, and Docker infrastructure are largely compatible with minimal changes. However, **the critical Windows-only proctoring agent (`proctor_agent.py`) requires a complete platform-specific rewrite** using macOS APIs, representing 2-4 weeks of development effort.

The project architecture is split between server-side components (95% portable) and a Windows OS security watchdog agent (0% portable). Running the exam server on macOS for Windows students is straightforward (1-2 days). Supporting macOS students requires reimplementing 600+ lines of Windows-specific system calls with macOS equivalents using PyObjC frameworks.

**Estimated Total Effort**: 3-6 weeks for full macOS student support; 1-2 days for server-only deployment.

---

## Compatibility Matrix

| Component | Status | Effort | Notes |
|-----------|--------|--------|-------|
| Backend Server | ✅ | Trivial (path fixes) | Python/FastAPI + POSIX sandbox; works on macOS |
| Frontend React App | ✅ | None | Node.js/Vite; platform-agnostic |
| Client Agent | ❌ | **4+ weeks** | 90%+ Windows-only APIs; requires complete macOS rewrite |
| Docker Deployment | ✅ | None | Works via Docker Desktop for Mac |
| Deployment Scripts | ⚠️ | 4-8 hours | 8 `.bat` files need conversion to shell scripts |
| Database | ✅ | None | Supabase (HTTP) + SQLite; cross-platform |

---

## Detailed Component Analysis

### Backend Server

**Current Status**: ✅ **Works as-is with minor path handling verification**

**Key Findings**:
- **POSIX-aware design**: `polyglot_sandbox.py` already checks `os.name == "posix"` and uses platform-specific imports
- **Cross-platform paths**: Uses `Path` and `pathlib` throughout; no hardcoded Windows backslashes found
- **POSIX privilege dropping**: `os.setuid()`, `os.setgid()`, `os.setgroups()` are standard POSIX - **fully supported on macOS**
- **Resource limits**: `resource.setrlimit()` for `RLIMIT_CPU`, `RLIMIT_AS`, `RLIMIT_NPROC`, `RLIMIT_FSIZE` work on macOS
  - **Note**: Some limits differ (e.g., macOS may have different `RLIMIT_NPROC` behavior)
- **PTY support**: `pty`, `fcntl`, `termios` modules work natively on macOS for interactive terminals
- **Database**: Pure Python (httpx for Supabase REST, sqlite3 stdlib) - platform-agnostic

**Required Changes**: 
- Verify all backend/*.py files for any missed Windows-specific code (preliminary check shows none)
- Test resource limits on macOS to confirm sandbox isolation behavior matches Linux

**Effort**: **2-4 hours** (verification + testing)

---

### Frontend Application

**Current Status**: ✅ **Platform-agnostic**

**Key Findings**:
- React + Vite + Monaco Editor
- Pure JavaScript/TypeScript; no OS-specific dependencies
- Build: `npm run build` (works identically on macOS, Linux, Windows)
- Runtime: Runs in any modern browser

**Required Changes**: None

**Effort**: **0 hours**

---

### Client Proctoring Agent (`proctor_agent.py`)

**Current Status**: ❌ **Windows-only - 90%+ of code uses Windows-specific APIs**

This is the **critical blocker** for macOS student support. The agent is 610+ lines of enterprise-grade Windows OS lockdown code that cannot run on macOS without a complete rewrite.

#### Critical Windows Dependencies

##### 1. **Keyboard Hooking (Low-Level Global Interception)**
   - **Current**: `ctypes.WinDLL("user32")`, `SetWindowsHookExW(WH_KEYBOARD_LL, ...)`
     - Installs a system-wide keyboard hook that intercepts *every* keystroke before applications see them
     - Blocks: Alt+Tab, Win key, F12 (DevTools), Ctrl+Shift+Esc (Task Manager), PrintScreen, etc.
   - **macOS Equivalent**: `Quartz.CGEventTapCreate()` with `kCGEventKeyDown`, `kCGEventKeyUp`
     - Requires **Accessibility permission** granted by user in System Settings
     - Code example (PyObjC):
       ```python
       from Quartz import (
           CGEventTapCreate, kCGSessionEventTap, kCGHeadInsertEventTap,
           CGEventMaskBit, kCGEventKeyDown, kCGEventKeyUp, kCGEventFlagsChanged,
           CGEventTapEnable, CFMachPortCreateRunLoopSource, CFRunLoopGetCurrent,
           CFRunLoopAddSource, kCFRunLoopCommonModes, CGEventGetIntegerValueField,
           kCGKeyboardEventKeycode
       )
       
       def tap_callback(proxy, event_type, event, refcon):
           keycode = CGEventGetIntegerValueField(event, kCGKeyboardEventKeycode)
           # Block based on keycode (e.g., 48=Tab, 53=Esc, 122=F1)
           if keycode in BLOCKED_KEYS:
               return None  # swallow event
           return event
       
       event_mask = (CGEventMaskBit(kCGEventKeyDown) | 
                     CGEventMaskBit(kCGEventKeyUp) |
                     CGEventMaskBit(kCGEventFlagsChanged))
       tap = CGEventTapCreate(kCGSessionEventTap, kCGHeadInsertEventTap, 0, 
                              event_mask, tap_callback, None)
       CGEventTapEnable(tap, True)
       ```
   - **Effort**: **Significant** (3-5 days)
   - **Limitations**: 
     - User can revoke Accessibility permission at any time
     - Cannot be enforced without MDM (Mobile Device Management)
     - Less restrictive than Windows hooks

##### 2. **Registry Manipulation (Task Manager, Browser Policies, System Lockdown)**
   - **Current**: `winreg` module
     - Disables Task Manager: `HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\System\DisableTaskMgr`
     - Locks workstation features: `DisableLockWorkstation`, `DisableChangePassword`, `DisableRegistryTools`
     - Browser DevTools lockdown: `HKLM\SOFTWARE\Policies\Google\Chrome\DeveloperToolsAvailability = 2`
     - Accessibility shortcuts: `HKCU\Control Panel\Accessibility\StickyKeys\Flags`
   - **macOS Equivalent**: **No Registry on macOS** - use `plistlib`, `defaults` command, or managed preferences
     - Task Manager equivalent: Cannot disable Activity Monitor via policy (requires MDM + restrictions profile)
     - Browser policies: Chrome managed preferences at `/Library/Managed Preferences/`
       ```python
       import plistlib
       policy = {
           'DeveloperToolsAvailability': 2,  # Disable DevTools
           'PrintingEnabled': False,
           'IncognitoModeAvailability': 1    # Disabled
       }
       with open('/Library/Managed Preferences/com.google.Chrome.plist', 'wb') as f:
           plistlib.dump(policy, f)
       ```
     - System lockdown: Use `launchd` restrictions, ScreenTime API (requires 10.15+), or Parental Controls
   - **Effort**: **Moderate to Significant** (2-3 days)
   - **Approach**: Custom solution combining plist files, `launchd` agents, and macOS Single App Mode (requires MDM for enterprise deployment)

##### 3. **Process Enumeration & Termination**
   - **Current**: `CreateToolhelp32Snapshot`, `Process32First`, `Process32Next`, `TerminateProcess`
     - Enumerates all running processes by name
     - Kills prohibited apps (chatgpt.exe, discord.exe, code.exe, etc.)
   - **macOS Equivalent**: 
     - **Option A** (Cross-platform): `psutil` library (already imported but not required on Windows)
       ```python
       import psutil
       for proc in psutil.process_iter(['name']):
           if proc.info['name'].lower() in BLACKLIST_PROCESSES:
               proc.kill()
       ```
     - **Option B** (Native): `subprocess.run(['ps', 'aux'])` + `os.kill(pid, signal.SIGKILL)`
   - **Effort**: **Trivial to Low** (4-8 hours) - `psutil` makes this nearly identical

##### 4. **Window Focus Enforcement (Guaranteed Foreground Lock)**
   - **Current**: `SetForegroundWindow`, `BringWindowToTop`, `SetWindowPos`, thread input queue attachment
     - Forces exam browser to stay in the foreground with DWM Z-order manipulation
     - Restores focus if any other app comes forward
   - **macOS Equivalent**: `NSApplication.activateWithOptions_()` via PyObjC
     ```python
     from AppKit import NSWorkspace, NSRunningApplication, NSApplicationActivateIgnoringOtherApps
     
     def force_foreground(pid):
         app = NSRunningApplication.runningApplicationWithProcessIdentifier_(pid)
         if app:
             app.activateWithOptions_(NSApplicationActivateIgnoringOtherApps)
     ```
   - **Effort**: **Moderate** (1-2 days)
   - **Limitation**: macOS apps can resist activation; less forceful than Windows

##### 5. **System Lockdown (Kiosk Mode)**
   - **Current**: Registry keys + keyboard hooks + process killing
     - Disables Cmd+Tab, Task Manager, Lock Workstation, Change Password, Registry Editor
     - Blocks Accessibility shortcuts (Sticky Keys, Filter Keys)
   - **macOS Equivalent**: **No direct equivalent**
     - **Option A**: Single App Mode (iOS-style) - requires Supervised Device + MDM profile
     - **Option B**: Kiosk Mode via `launchd` + fullscreen browser + keyboard event tap
     - **Option C**: Guided Access (requires manual user activation) - not suitable for exams
     - **Option D**: Third-party MDM (Jamf, Mosyle) with custom restrictions profile
   - **Effort**: **Significant to Major** (1-2 weeks)
   - **Approach**: 
     ```bash
     # launchd agent for auto-login kiosk mode
     <?xml version="1.0" encoding="UTF-8"?>
     <plist version="1.0">
       <dict>
         <key>Label</key>
         <string>com.uai.exam.kiosk</string>
         <key>ProgramArguments</key>
         <array>
           <string>/usr/bin/open</string>
           <string>-a</string>
           <string>Google Chrome</string>
           <string>--args</string>
           <string>--kiosk</string>
           <string>--app=http://exam-server:8000/</string>
         </array>
         <key>RunAtLoad</key>
         <true/>
         <key>KeepAlive</key>
         <true/>
       </dict>
     </plist>
     ```

##### 6. **Volume Control (Core Audio COM API)**
   - **Current**: Raw COM vtable calls to `IAudioEndpointVolume` (300+ lines of ctypes magic)
     - Reads/sets master volume via MMDeviceEnumerator CLSID
     - Forces volume to 100% and unmuted
     - Restores original volume on exit
   - **macOS Equivalent**: CoreAudio framework via PyObjC
     ```python
     from CoreAudio import *
     import subprocess
     
     # Option A: osascript (simple but less control)
     subprocess.run(['osascript', '-e', 'set volume output volume 100'])
     subprocess.run(['osascript', '-e', 'set volume without output muted'])
     
     # Option B: CoreAudio framework (full control)
     from CoreAudio import (
         AudioObjectGetPropertyData, kAudioHardwarePropertyDefaultOutputDevice,
         kAudioDevicePropertyVolumeScalar, kAudioObjectPropertyScopeOutput
     )
     # Implementation requires 50-100 lines of CoreAudio calls
     ```
   - **Effort**: **Moderate** (1 day for osascript; 2-3 days for native CoreAudio)

##### 7. **Clipboard Clearing**
   - **Current**: `OpenClipboard`, `EmptyClipboard`, `CloseClipboard`
     - Clears clipboard every second
   - **macOS Equivalent**: `NSPasteboard` via PyObjC
     ```python
     from AppKit import NSPasteboard
     
     def clear_clipboard():
         pasteboard = NSPasteboard.generalPasteboard()
         pasteboard.clearContents()
     ```
   - **Effort**: **Low** (2-4 hours)

##### 8. **Display Enumeration (Multiple Monitor Detection)**
   - **Current**: `EnumDisplayDevicesW`, `GetSystemMetrics(SM_CMONITORS)`
   - **macOS Equivalent**: Quartz Display Services
     ```python
     from Quartz import CGGetActiveDisplayList
     
     def get_display_count():
         max_displays = 16
         (err, active_displays, count) = CGGetActiveDisplayList(max_displays, None, None)
         return count
     ```
   - **Effort**: **Low** (2-4 hours)

##### 9. **Remote Desktop & VM Detection**
   - **Current**: `GetSystemMetrics(SM_REMOTESESSION)` (RDP), process name checks (vmtoolsd.exe)
   - **macOS Equivalent**:
     ```python
     from Quartz import CGSessionCopyCurrentDictionary
     import subprocess
     
     def is_remote_session():
         session = CGSessionCopyCurrentDictionary()
         return session and session.get('CGSSessionScreenIsLocked') == 1
     
     def is_vm():
         hw = subprocess.check_output(['sysctl', 'hw.model']).decode()
         return any(vm in hw.lower() for vm in ['vmware', 'virtualbox', 'parallels', 'qemu'])
     ```
   - **Effort**: **Low to Moderate** (4-8 hours)

##### 10. **Speech Synthesis (Audible Warnings)**
   - **Current**: PowerShell `System.Speech.Synthesis.SpeechSynthesizer`
   - **macOS Equivalent**: `say` command or `NSSpeechSynthesizer`
     ```python
     import subprocess
     subprocess.run(['say', 'Prohibited action detected'])
     
     # Or via PyObjC:
     from AppKit import NSSpeechSynthesizer
     synth = NSSpeechSynthesizer.alloc().init()
     synth.startSpeakingString_('Prohibited action detected')
     ```
   - **Effort**: **Trivial** (1 hour)

##### 11. **Admin Elevation**
   - **Current**: PowerShell `Start-Process -Verb RunAs` (UAC prompt)
   - **macOS Equivalent**: `osascript` with administrator privileges
     ```bash
     osascript -e 'do shell script "whoami" with administrator privileges'
     ```
   - **Effort**: **Low** (2-4 hours)

#### **Overall Agent Assessment**

The proctoring agent requires a **complete platform-specific implementation** for macOS. The architecture should use a **platform abstraction layer**:

```python
# platform_adapter.py
class PlatformAdapter:
    def install_keyboard_hook(self, callback): ...
    def force_window_foreground(self, pid): ...
    def kill_process(self, name): ...
    def clear_clipboard(self): ...
    def set_volume(self, level): ...
    # ... etc

# proctor_agent.py
if sys.platform == 'darwin':
    from macos_adapter import MacOSAdapter as Adapter
elif sys.platform == 'win32':
    from windows_adapter import WindowsAdapter as Adapter
else:
    raise RuntimeError("Unsupported platform")

agent = ProctorAgent(Adapter())
```

**Estimated Effort**: **3-4 weeks** (new macOS implementation + testing + integration)

---

### Docker Deployment

**Current Status**: ✅ **Works with Docker Desktop for Mac**

**Key Findings**:
- Dockerfile uses `python:3.12-slim-bookworm` (Debian Linux base) - runs in VM on macOS via Docker Desktop
- docker-compose.yml: Standard MariaDB, PostgreSQL, FastAPI services - all Linux-based, fully supported
- `cap_add: NET_ADMIN` for iptables sandbox firewall - works (Docker Desktop runs Linux VM)
- Volume mounts use relative paths - portable

**Required Changes**: None

**Effort**: **0 hours**

**Note**: Docker containers run **Linux** on macOS (via HyperKit/QEMU VM), so the backend server inside Docker is actually running Linux, not macOS. This means the POSIX sandbox code works identically.

---

### Deployment Scripts

**Current Status**: ⚠️ **Windows batch - must convert to shell scripts**

8 Windows batch files need conversion to bash/zsh shell scripts:

| File | Purpose | Complexity | Effort |
|------|---------|------------|--------|
| `deploy_server.bat` | Docker compose up + firewall config | Medium | 1-2 hours |
| `deploy_server_https.bat` | Docker compose with Caddy TLS | Medium | 1-2 hours |
| `launch_exam_kiosk.bat` | **Critical** - Registry lockdown + agent + browser kiosk | **High** | 2-3 hours |
| `build_agent_exe.bat` | PyInstaller compilation | Low | 30 min |
| `restore_workstation.bat` | Cleanup script | Low | 30 min |
| `run_server.bat` | Dev server launch | Low | 30 min |
| `push_to_github.bat` | Git helper | Trivial | 15 min |
| `client_agent\launch_student_locked_exam.bat` | Duplicate of main kiosk launcher | High | 2-3 hours |

**Total Effort**: **8-12 hours**

#### Key Conversion Notes

1. **deploy_server.bat → deploy_server.sh**
   - Remove Windows Firewall (`netsh`) commands (macOS uses pf/Application Firewall, no equivalent batch config)
   - `where docker` → `which docker`
   - Docker commands identical
   - LAN IP detection: Replace PowerShell with `ifconfig | grep "inet " | grep -v 127.0.0.1`

2. **launch_exam_kiosk.bat → launch_exam_kiosk.sh**
   - **Major rewrite required** (not just syntax conversion)
   - No Registry on macOS - use plist files or skip (see Agent section)
   - Admin elevation: `sudo` or `osascript ... with administrator privileges`
   - Process killing: `pkill -9` or `killall`
   - Browser launch: `open -a "Google Chrome" --args --kiosk ...`
   - Requires integration with macOS agent implementation

---

## Required Changes Summary

### High Priority (Blockers for macOS Student Support)

1. **Rewrite proctoring agent for macOS** - **3-4 weeks**
   - Implement keyboard event tap (Quartz)
   - Replace Registry with plist/launchd
   - Use psutil for process management
   - Implement NSPasteboard clipboard clearing
   - Use osascript for volume control
   - Build foreground enforcement with NSApplication

2. **Create platform abstraction layer** - **3-5 days**
   - Define common interface for Windows/macOS
   - Refactor existing Windows code into `windows_adapter.py`
   - Implement `macos_adapter.py`

3. **Convert deployment scripts** - **8-12 hours**
   - All `.bat` → `.sh` with bash equivalents
   - Test on macOS (Intel and Apple Silicon)

### Medium Priority (Important but not blocking)

1. **Test backend sandbox on macOS** - **1-2 days**
   - Verify resource limits (RLIMIT_*) behavior
   - Test PTY interactive sessions
   - Confirm privilege dropping works correctly

2. **PyInstaller macOS build** - **4-8 hours**
   - Modify `build_agent_exe.bat` → `build_agent_macos.sh`
   - Build `.app` bundle or standalone binary for macOS
   - Code sign for distribution (requires Apple Developer account, $99/year)

3. **Handle Apple Silicon (ARM) compatibility** - **1-2 days**
   - Test on M1/M2/M3 Macs
   - Ensure PyInstaller builds universal binaries or separate arm64/x86_64 versions

### Low Priority (Nice to have)

1. **Documentation for macOS deployment** - **4-8 hours**
2. **Homebrew installation guide** - **2-4 hours**
3. **macOS-specific environment variable defaults in config.py** - **1-2 hours**

---

## Platform API Mapping Reference

| Windows API/Module | Purpose | macOS Equivalent | PyObjC Package | Notes |
|--------------------|---------|------------------|----------------|-------|
| `ctypes.WinDLL("user32")` | Window management | `AppKit`, `Quartz` | `pyobjc-framework-Cocoa`, `pyobjc-framework-Quartz` | Requires Accessibility permission |
| `SetWindowsHookExW(WH_KEYBOARD_LL)` | Keyboard hooks | `CGEventTapCreate` | `pyobjc-framework-Quartz` | Less forceful than Windows |
| `winreg` | Registry access | `plistlib`, `defaults` | stdlib + subprocess | No direct equivalent |
| `CreateToolhelp32Snapshot` | Process enumeration | `psutil.process_iter()` | `psutil` (pip) | Cross-platform! |
| `TerminateProcess` | Kill process | `os.kill(pid, SIGKILL)` | stdlib | POSIX standard |
| `OpenClipboard`, `EmptyClipboard` | Clipboard control | `NSPasteboard` | `pyobjc-framework-Cocoa` | Simple |
| `SetForegroundWindow` | Force window focus | `NSApplication.activateWithOptions_` | `pyobjc-framework-Cocoa` | macOS apps can resist |
| Core Audio COM (IAudioEndpointVolume) | Volume control | `osascript set volume` | subprocess | Or `pyobjc-framework-CoreAudio` |
| `EnumDisplayDevicesW` | Display detection | `CGGetActiveDisplayList` | `pyobjc-framework-Quartz` | Straightforward |
| `GetSystemMetrics(SM_REMOTESESSION)` | RDP detection | `CGSessionCopyCurrentDictionary` | `pyobjc-framework-Quartz` | Check for screen sharing |
| PowerShell `Start-Process -Verb RunAs` | Admin elevation | `osascript ... with administrator privileges` | subprocess | Prompts user |
| Task Manager disable (Registry) | System lockdown | **No equivalent** | MDM profile required | Major limitation |

---

## Implementation Roadmap

### Phase 1: Server-Only macOS Deployment (1-2 days)

**Goal**: Run exam server on macOS for Windows students

1. Install Docker Desktop for Mac
2. Verify `.env` configuration
3. Convert `deploy_server.bat` → `deploy_server.sh` (2 hours)
4. Test backend sandbox on macOS (4 hours)
5. Deploy: `./deploy_server.sh`

**Deliverable**: Exam server running on macOS, serving Windows students

---

### Phase 2: macOS Agent Prototype (1 week)

**Goal**: Prove feasibility with minimal working agent

1. Set up PyObjC dependencies (4 hours)
   ```bash
   pip install pyobjc-core pyobjc-framework-Cocoa pyobjc-framework-Quartz pyobjc-framework-CoreAudio psutil
   ```
2. Implement keyboard event tap (2 days)
3. Implement process killing with psutil (4 hours)
4. Implement clipboard clearing with NSPasteboard (4 hours)
5. Test on real macOS hardware (1 day)

**Deliverable**: Proof-of-concept agent blocking basic shortcuts

---

### Phase 3: Full macOS Agent (3-4 weeks)

**Goal**: Feature parity with Windows agent

1. **Week 1**: Core enforcement
   - Complete keyboard blocking (all shortcuts)
   - Window focus enforcement
   - Volume control
   - Display detection
   
2. **Week 2**: System lockdown
   - Browser policy via plist
   - launchd kiosk mode integration
   - MDM profile generation (optional)
   - Admin elevation handling

3. **Week 3**: Detection features
   - Remote desktop detection
   - VM detection
   - USB storage detection (IOKit)
   - Agent heartbeat + server communication

4. **Week 4**: Testing & polish
   - Intel Mac testing
   - Apple Silicon (M1/M2/M3) testing
   - Edge case handling
   - Documentation

**Deliverable**: Production-ready macOS agent

---

### Phase 4: Distribution & Deployment (1 week)

1. PyInstaller build for macOS (`.app` or standalone binary) - 1 day
2. Code signing with Apple Developer certificate - 1 day
3. Convert all deployment scripts to shell - 2 days
4. Integration testing (server + agent + frontend) - 2 days
5. Documentation - 1 day

**Deliverable**: Complete macOS exam system

---

## Effort Estimation

**Total Estimated Effort**: **5-7 weeks** (full-time)

**Breakdown**:
| Component | Effort | Priority |
|-----------|--------|----------|
| macOS Agent Rewrite | 3-4 weeks | **Critical** |
| Platform Abstraction Layer | 3-5 days | High |
| Script Conversion | 8-12 hours | High |
| Backend Testing & Fixes | 1-2 days | Medium |
| PyInstaller macOS Build | 4-8 hours | Medium |
| Documentation | 1 week | Low |
| **TOTAL** | **5-7 weeks** | |

**Accelerated Path** (server-only): **1-2 days**

---

## Recommendations

### 1. **Server-Only macOS Support (Recommended First Step)**

**Effort**: 1-2 days  
**Outcome**: Exam server runs on macOS; students continue using Windows

- Deploy backend on macOS with Docker Desktop
- Serve Windows students with existing `.exe` agent
- No agent rewrite needed
- Ideal for faculty/admin running server on MacBook

**Next Steps**:
1. Convert `deploy_server.bat` to `deploy_server.sh`
2. Test on macOS: `./deploy_server.sh`
3. Windows students download kiosk launcher as before

---

### 2. **Full macOS Student Support (Long-Term)**

**Effort**: 5-7 weeks  
**Outcome**: macOS students can take exams with native agent

- Requires complete agent rewrite
- Platform abstraction layer for maintainability
- Code signing ($99/year Apple Developer account)
- Ongoing maintenance for macOS updates

**Decision Factors**:
- How many students use macOS? (If <10%, may not justify effort)
- Budget for development time
- Apple Developer Program membership
- MDM infrastructure for enterprise lockdown (optional but recommended)

**Next Steps**:
1. Validate demand (survey students)
2. Allocate 5-7 weeks development time
3. Hire macOS developer or train existing team
4. Budget for Apple Developer account + code signing certificate

---

### 3. **Hybrid Approach (Pragmatic)**

**Effort**: 2-3 weeks  
**Outcome**: Basic macOS agent without full lockdown parity

- Implement keyboard blocking + process killing (core monitoring)
- Skip deep system lockdown (no Task Manager equivalent)
- Accept reduced security vs. Windows
- Use browser kiosk mode + honor system for prohibited apps

**Trade-offs**:
- Faster to market
- Lower security than Windows version
- May be acceptable for low-stakes exams or trusted environments

---

### 4. **Alternative: Web-Based Proctoring Only**

**Effort**: 1-2 weeks (modify frontend)  
**Outcome**: Platform-agnostic exam with browser-based monitoring

- Remove OS agent requirement
- Rely on browser-based detection:
  - Tab visibility API
  - Fullscreen API
  - DevTools detection (limited)
  - Webcam proctoring (requires permission)
- Accept lower security (students can Alt+Tab, use second device)

**Trade-offs**:
- Works on macOS, Linux, Windows, ChromeOS
- Significantly weaker enforcement
- Suitable for open-book/low-stakes exams only

---

## Risks and Limitations

### macOS-Specific Constraints

1. **Accessibility Permissions**
   - Keyboard event taps require user approval
   - Can be revoked at any time in System Settings
   - No way to force-enable without MDM

2. **System Integrity Protection (SIP)**
   - Cannot be disabled in production
   - Prevents modification of system processes
   - Limits some lockdown capabilities

3. **No Task Manager Equivalent Disable**
   - Activity Monitor cannot be blocked via policy
   - User can always force-quit apps (Cmd+Opt+Esc)
   - Requires honor system or MDM restrictions

4. **Code Signing Requirements**
   - Unsigned apps trigger Gatekeeper warnings
   - Requires Apple Developer account ($99/year)
   - Certificate renewal every year

5. **Apple Silicon (ARM) Compatibility**
   - Must build universal binaries or separate arm64/x86_64 versions
   - Some ctypes code may need adjustment
   - Rosetta 2 emulation available but adds overhead

6. **macOS Updates**
   - Apple regularly changes security APIs
   - Annual macOS releases may break agent
   - Requires ongoing maintenance

---

## Conclusion

**Is macOS support feasible?** **Yes, but with significant caveats:**

1. **Server-side**: Ready in 1-2 days (highly recommended as first step)
2. **Client-side**: Requires 5-7 weeks of focused development
3. **Security parity**: macOS agent will be less restrictive than Windows due to OS architecture differences

**Recommended Path Forward**:

1. **Immediate** (1-2 days): Deploy server on macOS for Windows students
2. **Evaluate** (1 week): Survey student platform usage; assess demand for macOS support
3. **Decide**: 
   - If >20% macOS users → Full agent rewrite (5-7 weeks)
   - If 5-20% → Hybrid approach (2-3 weeks)
   - If <5% → Server-only or defer

**Key Success Factor**: The project's Windows-centric design is **not a flaw** - it delivers enterprise-grade exam security on Windows. Supporting macOS requires accepting either:
- **Significant development investment** (5-7 weeks), OR
- **Reduced security posture** (browser-only monitoring)

The codebase is well-architected for a platform abstraction layer. With proper resourcing, full macOS support is achievable in 6-8 weeks.

---

## Appendix: macOS Development Requirements

### Software Dependencies

```bash
# Homebrew (macOS package manager)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Python 3.12
brew install python@3.12

# Docker Desktop for Mac
brew install --cask docker

# Node.js (for frontend)
brew install node@22

# PyObjC frameworks (for agent)
pip install pyobjc-core pyobjc-framework-Cocoa pyobjc-framework-Quartz \
            pyobjc-framework-CoreAudio pyobjc-framework-IOKit psutil

# PyInstaller (for building .app bundle)
pip install pyinstaller
```

### System Requirements

- macOS 12 Monterey or later (for modern Quartz APIs)
- Intel or Apple Silicon (universal binary recommended)
- 8 GB RAM minimum
- Docker Desktop 4.0+ (for server deployment)
- Xcode Command Line Tools: `xcode-select --install`

### Code Signing Setup

```bash
# Requires Apple Developer account ($99/year)
# 1. Join Apple Developer Program
# 2. Create Developer ID Application certificate
# 3. Sign app:
codesign --deep --force --verify --verbose \
         --sign "Developer ID Application: YOUR NAME" \
         uai_proctor_agent.app

# 4. Notarize for distribution (required for macOS 10.15+)
xcrun notarytool submit uai_proctor_agent.zip \
      --apple-id your@email.com \
      --password app-specific-password \
      --team-id YOUR_TEAM_ID
```

### Testing Checklist

- [ ] Backend runs on macOS (Intel)
- [ ] Backend runs on Apple Silicon (M1/M2/M3)
- [ ] Docker compose up succeeds
- [ ] Frontend builds and serves correctly
- [ ] Agent installs keyboard event tap
- [ ] Accessibility permission prompt appears
- [ ] Blocked keys are intercepted (Cmd+Tab, Cmd+Q, etc.)
- [ ] Process killing works (kill VS Code, Discord, etc.)
- [ ] Clipboard clearing works
- [ ] Volume control works
- [ ] Display detection works
- [ ] Browser launches in kiosk mode
- [ ] Agent heartbeat reaches server
- [ ] Submission workflow completes
- [ ] Workstation cleanup runs successfully
- [ ] No crashes on 2-hour exam duration

---

**Report Generated**: 2025-01-27  
**Analysis Version**: 1.0  
**Project**: Online_Exam_Deployment (ExamProctor v7.0)  
**Analyst**: Kiro AI Development Environment
