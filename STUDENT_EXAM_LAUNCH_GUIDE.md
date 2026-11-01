# Student Exam Launch Guide — macOS Edition

**Version:** 7.4.0  
**Last Updated:** 2024-11-01  
**Target Platform:** macOS 12+ (Monterey, Ventura, Sonoma, Sequoia)

---

## Quick Start — Step-by-Step Instructions

### 1️⃣ Download Your Exam Kiosk Package

1. Log in to the exam portal at the URL provided by your instructor
2. Enter your credentials (Roll Number and Password)
3. On your exam dashboard, click **"Download Kiosk"** button
4. Your browser will download a file named: `UAI_Exam_Kiosk_<your_roll_number>.zip`
5. Save it to your **Desktop** or **Downloads** folder

---

### 2️⃣ Extract the Kiosk Package

1. Locate the downloaded ZIP file in Finder
2. **Double-click** the ZIP file to extract it
3. A new folder will appear: `UAI_Exam_Kiosk_<your_roll_number>`
4. **Open this folder** — you should see:
   - `launch_exam_kiosk.command` (the launcher script)
   - `proctor_agent.py` (the monitoring agent)
   - `proctor_agent_posix.py` (macOS-specific code)
   - `README_INSTRUCTIONS.txt` (quick reference)

---

### 3️⃣ Remove macOS Security Quarantine (Important!)

macOS **Gatekeeper** blocks files downloaded from the internet by default. You must remove this security attribute:

**Option A: Using Finder (Easiest)**
1. **Right-click** (or Control-click) on the folder `UAI_Exam_Kiosk_<your_roll_number>`
2. Select **"Get Info"**
3. At the bottom of the Info window, check if there's an **"Unblock"** checkbox
4. If present, **check the box** and click **"Apply"** or **"OK"**

**Option B: Using Terminal (Recommended)**
1. Open **Terminal** app (Applications → Utilities → Terminal)
2. Type this command (replace `<your_roll_number>` with your actual roll number):
   ```bash
   cd ~/Desktop
   xattr -dr com.apple.quarantine UAI_Exam_Kiosk_<your_roll_number>
   ```
3. Press **Enter**

---

### 4️⃣ Grant Accessibility Permissions (Required)

The exam agent needs special permissions to prevent window switching and keyboard shortcuts during the exam.

**Before Starting the Exam:**
1. Open **System Settings** (or **System Preferences** on older macOS)
2. Navigate to:
   - **Privacy & Security** → **Accessibility**
3. Look for **Terminal** in the list
   - If Terminal is **already listed**, ensure the toggle is **ON** (blue/green)
   - If Terminal is **not listed**, click **"+"** button and add:  
     `/Applications/Utilities/Terminal.app`
4. If macOS shows a warning about restarting Terminal, click **OK**

**Optional but Recommended:**
- Also grant **"Input Monitoring"** permission to Terminal (same process)
- This allows the agent to block clipboard paste outside the exam browser

---

### 5️⃣ Launch the Exam Kiosk

1. **Important:** Close all other applications (Safari, Chrome, VS Code, Discord, WhatsApp, etc.)
2. In Finder, navigate to the extracted folder: `UAI_Exam_Kiosk_<your_roll_number>`
3. **Double-click** `launch_exam_kiosk.command`
4. macOS may show a warning: **"This file is from an unidentified developer"**
   - Click **"Open"** (or right-click → Open → confirm)
5. A Terminal window will open and ask for your **password**
   - Type your **macOS user password** (the one you use to log in)
   - Press **Enter** (note: you won't see the password as you type — this is normal)
6. The launcher will:
   - ✅ Check system requirements (Python 3.8+, Accessibility permission)
   - ✅ Start the proctoring agent in the background
   - ✅ Open Google Chrome (or Microsoft Edge) in kiosk mode
   - ✅ Navigate to your exam page

---

### 6️⃣ During the Exam — What to Expect

Once the exam starts:

✅ **Working Correctly:**
- Chrome opens in fullscreen (no address bar, no tabs)
- Your exam questions appear automatically
- You can type code, run tests, see terminal output
- **Cmd+C** (copy) and **Cmd+V** (paste) work **inside the browser**
- **Cmd+A** (select all), **Cmd+Z** (undo), **Cmd+S** (save) work normally

🚫 **Blocked for Security:**
- **Cmd+Tab** → Window switching disabled
- **Cmd+Space** → Spotlight search disabled
- **Cmd+Q** → Cannot quit Chrome
- **Cmd+W** → Cannot close exam window
- **Cmd+Opt+Esc** → Force Quit disabled
- **Cmd+Shift+3/4/5** → Screenshots blocked
- **F12 / DevTools** → Browser developer tools disabled
- **Cmd+V outside browser** → Clipboard paste blocked in other apps
- **Application switching** → All non-exam apps auto-closed if launched

⚠️ **Warning Messages:**
- If you try to open Discord, VS Code, WhatsApp, or other blacklisted apps, they will be **automatically terminated** within 2-3 seconds
- If you lose focus (trackpad gesture switch), the agent will **bring Chrome back to front** within 1.5 seconds
- If Chrome crashes, the launcher will **automatically restart** it

---

### 7️⃣ Finishing the Exam

**When you complete your exam:**
1. Click the **"Submit Exam"** button in the browser
2. Confirm your submission when prompted
3. The exam page will show: **"Exam Submitted Successfully"**
4. The agent will automatically:
   - Unlock your keyboard shortcuts
   - Remove browser lockdown policies
   - Close Chrome
   - Clean up temporary files
   - Restore your system to normal

**If you need to exit manually (emergency only):**
1. In the Terminal window running the agent, press **Ctrl+C**
2. The restoration script will run automatically
3. Close the Terminal window

---

## Troubleshooting

### ❌ Error: "Python 3.8+ is required but not found"
**Solution:**
1. Install Python from [python.org](https://www.python.org/downloads/)
2. Or install Xcode Command Line Tools:
   ```bash
   xcode-select --install
   ```

### ❌ Error: "Accessibility permission is required"
**Solution:**
- See **Step 4** above to grant Accessibility permission to Terminal
- You **must** restart the launcher after granting permission

### ❌ Error: "Operation not permitted" when entering password
**Solution:**
- Ensure you're typing your **macOS user password** (not your exam password)
- If you have FileVault enabled, use that password
- If you use Touch ID normally, you may need to look up your password in System Settings

### ❌ Chrome doesn't open or closes immediately
**Solution:**
- Check that Google Chrome is installed in `/Applications/Google Chrome.app`
- If you only have Safari, the launcher will try Microsoft Edge as fallback
- Ensure you have **stable internet connection** to the exam server

### ❌ Keyboard shortcuts still work during exam
**Solution:**
- Verify Accessibility permission was granted (System Settings → Privacy & Security → Accessibility)
- Restart the launcher after granting permission
- Check Terminal window for error messages like `KEYBOARD_HOOK_UNAVAILABLE`

### ❌ Agent keeps closing my legitimate apps
**Solution:**
- Close **all apps** before starting the exam (the agent has a 300+ app blacklist)
- Only the exam browser (Chrome/Edge) is allowed during the exam
- Even system apps like Activity Monitor are closed for security

### ❌ "No route to server" or "Connection refused"
**Solution:**
- Check you're connected to the correct Wi-Fi network (usually the exam lab network)
- Verify the server URL in the launcher matches what your instructor provided
- Ask your instructor to verify the exam server is running

---

## Technical Details (For IT Staff)

### System Requirements
- **OS:** macOS 12.0 (Monterey) or newer
- **Python:** 3.8+ (pre-installed on macOS 12+)
- **RAM:** 4 GB minimum (8 GB recommended)
- **Browser:** Google Chrome 90+ or Microsoft Edge 90+
- **Internet:** Stable connection to exam server (minimum 2 Mbps)

### Security Features Implemented
- **Keyboard Hook:** CGEventTap (requires Accessibility permission) — blocks Cmd+Tab, Cmd+Space, Cmd+Option+Esc, Cmd+Q, Cmd+W, Cmd+H
- **Process Watchdog:** Terminates 459+ blacklisted POSIX apps + 83+ macOS bundles
- **Foreground Lock & Space Snap-Back:** `lsappinfo` + `open -a` re-focus loop (0.5s interval)
- **Trackpad Defense:** Writes multitouch domain preferences; any swipe attempt to another Space or Desktop is intercepted by the 0.5s refocus watchdog, snapping the exam window back to the front
- **Clipboard Flush:** `pbcopy < /dev/null` every 1 second
- **Browser Lockdown:** Managed Preferences plist in `/Library/Managed Preferences/`
- **Volume Lock:** `osascript` locks volume at 100%
- **Multi-Monitor Detection:** Fails if >1 display connected
- **VM Detection:** Checks `sysctl hw.model` for hypervisor flags

### Known macOS Architecture Details
1. **Trackpad Gestures:** On macOS, raw multitouch gesture bindings are cached directly inside the kernel/WindowServer. Without an Apple MDM configuration profile or logging out/rebooting, the OS does not dynamically unbind gestures mid-session. Therefore, macOS relies on the **0.5-second auto-refocus watchdog**: if a student swipes to another Space or Desktop, the agent immediately snaps Google Chrome / Edge back to the front within 0.5s, issues an audible voice alert, and logs a violation strike.
2. **Touch Bar Quick Switcher:** Shows app icons but actual switch is blocked
3. **Accessibility Permission:** Can be revoked by student (agent detects, reports violation, and exits)
4. **Activity Monitor:** Terminated within 0.5s by proctor watchdog
5. **VoiceOver:** Cmd+F5 not blocked (accessibility compliance requirement)

### Files Created During Exam
- `~/.uai_exam/` — Temporary agent workspace (auto-deleted on exit)
- `/Library/Managed Preferences/com.google.Chrome.plist` — Browser policies (auto-removed)
- `/tmp/uai_agent_*.log` — Debug logs (auto-deleted)

### Restoration Process (Automatic)
When the exam ends or launcher is terminated:
1. `restore_workstation.sh` runs automatically
2. Removes browser lockdown policies
3. Kills any remaining agent processes
4. Deletes `~/.uai_exam/` directory
5. Restores Dock visibility
6. Clears temp files

---

## Contact & Support

**During Exam Emergency:**
- Raise your hand and notify the exam proctor immediately
- Do **not** force-restart your laptop (you may lose your work)
- The proctor can remotely unlock your session if needed

**Technical Issues Before Exam:**
- Contact your instructor or IT helpdesk with:
  - Your macOS version (Apple menu → About This Mac)
  - Screenshot of any error messages
  - Output from Terminal window if launcher fails

**Post-Exam Issues:**
- If your system is still locked after exam ends:
  ```bash
  sudo bash ~/Desktop/UAI_Exam_Kiosk_*/restore_workstation.sh
  ```
- If browser policies remain active:
  ```bash
  sudo rm /Library/Managed\ Preferences/com.google.Chrome.plist
  sudo killall Google\ Chrome
  ```

---

## Changelog

**v7.4.0 (2024-11-01):**
- Expanded blacklist: 459 POSIX apps + 83 macOS bundles
- Fixed: System .appex extensions no longer wrongly terminated
- Added: Docker Desktop and container platforms to blacklist
- Improved: Better error messages for permission issues
- Updated: Compatibility with macOS Sequoia (26.x)

**v7.3.0 (2024-10-15):**
- Initial macOS support with CGEventTap keyboard blocking
- Cross-platform parity with Windows agent features
- Browser policy enforcement via Managed Preferences

---

**Good luck with your exam! 🎓**
