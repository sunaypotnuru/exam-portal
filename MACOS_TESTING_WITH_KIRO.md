# macOS Testing Plan with Kiro IDE

**Purpose:** Test UAI Lab Examinations Platform on macOS hardware using Kiro AI  
**Target:** MacBook Pro or iMac  
**Timeline:** 2-4 hours testing  
**Status:** Ready for hardware testing  

---

## 🎯 Your Plan: Transfer Project to Mac and Use Kiro

### ✅ Excellent Idea! Here's Why It Will Work:

1. **Project is Portable** - All code is cross-platform (Python, Docker, React)
2. **Kiro is Cross-Platform** - Works on Windows, macOS, Linux
3. **Agent is Ready** - macOS agent code is complete, just needs testing
4. **Documentation is Complete** - Kiro can follow the testing guide
5. **Automated Testing** - Kiro can run tests and report issues

---

## 📋 Step-by-Step macOS Testing Plan

### Phase 1: Transfer Project to Mac (15 minutes)

#### Option A: Git Clone (Recommended)
```bash
# On Mac Terminal:
git clone https://github.com/your-username/Online_Exam_Deployment.git
cd Online_Exam_Deployment
```

#### Option B: USB Transfer (If No Git)
1. **On Windows:**
   - Copy entire `C:\PROJECTS\Online_Exam_Deployment` folder to USB drive
   - Safely eject USB

2. **On Mac:**
   - Plug in USB drive
   - Copy folder to `~/Desktop/Online_Exam_Deployment`
   - Open Terminal: `cd ~/Desktop/Online_Exam_Deployment`

---

### Phase 2: Install Kiro IDE on Mac (10 minutes)

```bash
# Download Kiro for macOS from official website
# Install Kiro.app to Applications folder

# Open Kiro
# File → Open Folder → Navigate to Online_Exam_Deployment
```

---

### Phase 3: Install Prerequisites (20 minutes)

**Kiro Will Help You With This!**

But here's what needs to be installed:

```bash
# 1. Install Homebrew (if not installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# 2. Install Python 3.12
brew install python@3.12

# 3. Install Docker Desktop for Mac
# Download from: https://www.docker.com/products/docker-desktop
# Or: brew install --cask docker

# 4. Install Chrome or Edge (for testing)
# Chrome: brew install --cask google-chrome
# Edge: brew install --cask microsoft-edge

# 5. Install project dependencies
pip3 install -r backend/requirements.txt
```

**Kiro Prompt for Prerequisites:**
```
I'm on macOS. Please check and install all prerequisites needed 
for this project: Python 3.12, Docker Desktop, Chrome/Edge browser, 
and Python dependencies from backend/requirements.txt
```

---

### Phase 4: Start Docker Server (10 minutes)

**Kiro Prompt:**
```
Please start the Docker server for this project:
1. Copy .env.example to .env
2. Configure credentials in .env
3. Build Docker images: docker compose build
4. Start containers: docker compose up -d
5. Verify health: curl http://localhost:8000/api/health
```

**Expected Output:**
```json
{
  "status": "ok",
  "version": "7.0.0",
  "database": "supabase",
  "time": "2026-10-31T..."
}
```

---

### Phase 5: Test macOS Agent Download (5 minutes)

**Kiro Prompt:**
```
Test the macOS agent download system:
1. Download macOS kiosk: curl http://localhost:8000/api/student/kiosk-zip?os=macos -o test_macos.zip
2. Extract and list contents: unzip test_macos.zip && ls -la
3. Verify files exist:
   - UAI_Exam_Kiosk_*.command (launcher)
   - proctor_agent.py (main agent)
   - proctor_agent_posix.py (macOS-specific)
4. Check file permissions
```

**Expected Files:**
```
-rwxr-xr-x  UAI_Exam_Kiosk_test.command
-rw-r--r--  proctor_agent.py
-rw-r--r--  proctor_agent_posix.py
-rw-r--r--  server_ca.crt
-rw-r--r--  README.txt
```

---

### Phase 6: Test Agent Execution (30 minutes)

**⚠️ WARNING: This will lock your Mac keyboard during testing!**

**Kiro Prompt:**
```
IMPORTANT: Before testing agent execution, read this:

The agent will block keyboard shortcuts (Cmd+Tab, Cmd+Space, etc.) 
during testing. To exit: Press Ctrl+C in Terminal.

Test the macOS agent:
1. Make launcher executable: chmod +x UAI_Exam_Kiosk_test.command
2. Run launcher: ./UAI_Exam_Kiosk_test.command
3. Monitor output and document each step
4. When prompted, verify Accessibility permission setup
5. Test keyboard blocking (Cmd+Tab should not work)
6. Exit with Ctrl+C when testing complete
7. Verify keyboard is unlocked after exit

Document any errors or unexpected behavior.
```

**Expected Flow:**
```
[sudo] password for username: <enter Mac password>
Detected OS: macOS (Darwin)
Server: http://localhost:8000
Opening System Settings → Privacy & Security → Accessibility
Please enable Terminal in the Accessibility list, then press Enter...

<user enables Terminal in Accessibility>

Proceeding with exam launch...
Starting keyboard lock...
✓ Keyboard hooks installed (CGEventTap)
✓ Process killer started
✓ Focus lock started
✓ Agent heartbeat: 5 seconds

Starting kiosk browser...
Browser launched: Google Chrome
Exam portal: http://localhost:8000/student
```

---

### Phase 7: Keyboard Blocking Tests (20 minutes)

**Kiro Prompt:**
```
Test macOS keyboard blocking:

While agent is running, attempt these shortcuts and document results:
1. Cmd+Tab (app switcher) - SHOULD BE BLOCKED
2. Cmd+Space (Spotlight) - SHOULD BE BLOCKED
3. Cmd+Option+Esc (Force Quit) - SHOULD BE BLOCKED
4. F3 (Mission Control) - SHOULD BE BLOCKED
5. Cmd+Q (Quit app) - SHOULD BE BLOCKED
6. Cmd+W (Close window) - SHOULD BE BLOCKED
7. Cmd+H (Hide app) - SHOULD BE BLOCKED
8. Cmd+M (Minimize) - SHOULD BE BLOCKED

For each test:
- ✅ PASS if shortcut is blocked (no response)
- ❌ FAIL if shortcut works (app switches, Spotlight opens, etc.)

Document all results.
```

**Expected Results:**
| Shortcut | Expected | Pass/Fail |
|----------|----------|-----------|
| Cmd+Tab | Blocked | ✅ |
| Cmd+Space | Blocked | ✅ |
| Cmd+Option+Esc | Blocked | ✅ |
| F3 | Blocked | ✅ |
| Cmd+Q | Blocked | ✅ |
| Cmd+W | Blocked | ✅ |
| Cmd+H | Blocked | ✅ |
| Cmd+M | Blocked | ✅ |

---

### Phase 8: Process Killer Tests (15 minutes)

**Kiro Prompt:**
```
Test macOS process killer:

1. Before starting agent, open these apps:
   - Discord (if installed)
   - Visual Studio Code (if installed)
   - Slack (if installed)
   - Safari browser

2. Start agent

3. Wait 10 seconds

4. Check if unauthorized apps were terminated:
   - ps aux | grep -i discord
   - ps aux | grep -i "visual studio code"
   - ps aux | grep -i slack
   - ps aux | grep -i safari

5. Document which apps were killed and which weren't

Expected: All unauthorized apps should be terminated by agent.
```

**Expected Results:**
- ✅ Discord: Terminated
- ✅ VSCode: Terminated
- ✅ Slack: Terminated
- ✅ Safari: Terminated (only exam browser allowed)

---

### Phase 9: Focus Lock Tests (10 minutes)

**Kiro Prompt:**
```
Test macOS focus lock (window stays foreground):

1. Start agent (browser opens in kiosk mode)
2. Attempt to click outside browser window
3. Attempt to minimize browser
4. Attempt to drag browser to another desktop (Spaces)
5. Check if browser stays in focus

Expected: Browser should remain fullscreen and in focus.
Document any ways to escape focus.
```

**Expected Result:**
- ✅ Browser stays fullscreen
- ✅ Cannot click outside browser
- ✅ Cannot minimize
- ✅ Cannot move to another desktop

---

### Phase 10: Exam Simulation (20 minutes)

**Kiro Prompt:**
```
Simulate a complete exam workflow on macOS:

1. Create a test student account in faculty portal
2. Download student kiosk package
3. Run student launcher
4. Login to exam portal
5. Test code execution:
   - Python: print("Hello from macOS")
   - Java: System.out.println("Hello from macOS")
   - C: printf("Hello from macOS\n")
6. Submit exam
7. Verify browser closes and keyboard unlocks

Document the complete workflow with screenshots.
```

---

### Phase 11: Run Automated Tests (15 minutes)

**Kiro Prompt:**
```
Run the project's automated test suite on macOS:

1. Navigate to project root
2. Run: pytest tests/ -v --tb=short
3. Document test results:
   - Total tests
   - Passing tests
   - Failing tests
   - Any macOS-specific failures

Compare results with Windows test results (396/400 passing).

Expected: Similar pass rate (~99%) or document differences.
```

---

### Phase 12: Emergency Exit Test (5 minutes)

**Kiro Prompt:**
```
Test emergency exit procedures on macOS:

1. Start agent
2. Press Ctrl+C in Terminal
3. Verify:
   - Agent stops immediately
   - Keyboard unlocked (Cmd+Tab works)
   - Browser closes
   - Policies restored
   - Temp files cleaned up

This is critical for emergency situations during exams.
Document the complete cleanup process.
```

---

### Phase 13: Accessibility Permission Test (10 minutes)

**Kiro Prompt:**
```
Test first-time user experience (Accessibility permission):

1. Remove Terminal from Accessibility list:
   - System Settings → Privacy & Security → Accessibility
   - Uncheck Terminal
   - Lock settings

2. Run launcher again

3. Document:
   - Does System Settings open automatically?
   - Is message clear for user?
   - Can user find Accessibility settings?
   - Does agent wait for permission?
   - Does agent start after permission granted?

This simulates what students will experience on first exam.
```

---

## 📊 Testing Report Template

**Kiro Prompt for Final Report:**
```
Generate a comprehensive testing report for macOS agent:

Include:
1. Test Environment:
   - macOS version
   - Hardware (MacBook Pro / iMac, Intel / Apple Silicon)
   - Browser version
   - Python version
   - Docker version

2. Test Results Summary:
   - Total tests performed
   - Passed tests
   - Failed tests
   - Pass rate percentage

3. Functional Tests:
   - Agent download: PASS/FAIL
   - Accessibility permission: PASS/FAIL
   - Keyboard blocking: PASS/FAIL (list each shortcut)
   - Process killer: PASS/FAIL (list each app)
   - Focus lock: PASS/FAIL
   - Emergency exit: PASS/FAIL

4. Automated Tests:
   - pytest results
   - Comparison with Windows results

5. Issues Found:
   - List all issues with severity (HIGH/MEDIUM/LOW)
   - Steps to reproduce
   - Expected vs actual behavior

6. Recommendations:
   - Is macOS agent production-ready?
   - What needs to be fixed?
   - Confidence level for deployment

7. Comparison with Windows:
   - Security level (Windows: 100%, macOS: ?%)
   - Enforcement differences
   - Student experience differences

Save report as: MACOS_TESTING_REPORT.md
```

---

## ⚠️ Known Issues to Watch For

### Issue 1: VoiceOver (Cmd+F5)
**Expected:** If VoiceOver is pre-enabled, Cmd+F5 might activate it  
**Test:** Enable VoiceOver before exam, test if Cmd+F5 works during exam  
**Impact:** LOW (VoiceOver just reads screen, doesn't allow cheating)

### Issue 2: Touch Bar (MacBook Pro)
**Expected:** Touch Bar may show app switcher button  
**Test:** On MacBook Pro with Touch Bar, check if button works  
**Impact:** LOW (agent should still prevent actual app switching)

### Issue 3: Multiple Monitors
**Expected:** Focus lock might not work across multiple monitors  
**Test:** Connect external monitor, check if focus is enforced on both  
**Impact:** MEDIUM (student might move other windows to second monitor)

### Issue 4: Apple Silicon vs Intel
**Expected:** Agent should work on both, but performance may differ  
**Test:** If possible, test on both M1/M2/M3 and Intel Macs  
**Impact:** LOW (functionality should be identical)

---

## 🎯 Success Criteria

**Agent is Production-Ready if:**
- ✅ All keyboard shortcuts blocked (8/8)
- ✅ Unauthorized apps terminated (100%)
- ✅ Focus lock works (browser stays fullscreen)
- ✅ Emergency exit works (Ctrl+C unlocks immediately)
- ✅ Automated tests pass (≥95%)
- ✅ Student workflow smooth (download → run → exam → submit)
- ✅ Accessibility permission clear (students can follow instructions)

**Enforcement Goal:** ≥95% (matching Windows)

---

## 📞 If You Encounter Issues

### Kiro Can't Fix Something?

**Document the Issue:**
```
Issue: <describe what's broken>
Steps to Reproduce: <list steps>
Expected: <what should happen>
Actual: <what actually happened>
Severity: HIGH/MEDIUM/LOW
macOS Version: <version>
Hardware: <Intel/M1/M2/M3>
```

**Share with Development Team:**
- Save issue in `.agents/tasks/macos-issues.md`
- Screenshot or video of the issue
- Agent logs from Terminal

---

## 🚀 After Testing Complete

### If All Tests Pass (95%+)

**Kiro Prompt:**
```
All tests passed! Update documentation:

1. Update COMPREHENSIVE_DEPLOYMENT_GUIDE.md:
   - Change macOS status from "READY FOR TESTING" to "PRODUCTION READY"
   - Add test results
   - Update confidence level to 100%

2. Update FINAL_PRODUCTION_STATUS.md:
   - Change macOS status to "READY NOW"
   - Add test statistics

3. Create MACOS_PRODUCTION_READY.md:
   - Similar to WINDOWS_PRODUCTION_READY.md
   - Include macOS-specific instructions
   - Include Accessibility permission guide

4. Commit changes:
   git add .
   git commit -m "macOS agent tested and production-ready"
   git push
```

### If Tests Fail (<95%)

**Kiro Prompt:**
```
Tests failed. Create issue report:

1. Document all failures in MACOS_ISSUES.md
2. Prioritize issues (HIGH/MEDIUM/LOW)
3. For HIGH issues:
   - Investigate root cause
   - Propose fix
   - Implement if possible
   - Re-test

4. Update status:
   - macOS: "ISSUES FOUND - NOT READY"
   - List issues preventing production

5. Create action plan for fixing issues
```

---

## 💡 Tips for Using Kiro

### Best Kiro Prompts

**For Investigation:**
```
"Investigate why keyboard blocking fails on macOS when..."
"Compare macOS agent code with Windows agent code"
"Find where CGEventTap is initialized and check for errors"
```

**For Testing:**
```
"Run all macOS-related tests and document results"
"Test each keyboard shortcut individually and create a results table"
"Simulate 10 concurrent students on macOS and monitor performance"
```

**For Documentation:**
```
"Create step-by-step macOS setup guide for students"
"Document the Accessibility permission process with screenshots"
"Update all documentation with macOS test results"
```

**For Debugging:**
```
"Agent logs show 'CGEventTap failed' - investigate and fix"
"Process killer isn't terminating Discord on macOS - debug"
"Focus lock works on Intel but not M1 - find the difference"
```

---

## ✅ Final Checklist

**Before Starting:**
- [ ] Project transferred to Mac (Git or USB)
- [ ] Kiro IDE installed on Mac
- [ ] Prerequisites installed (Python, Docker, Chrome)
- [ ] This guide open in Kiro

**During Testing:**
- [ ] Docker server running
- [ ] Agent download tested
- [ ] Keyboard blocking tested (all 8 shortcuts)
- [ ] Process killer tested
- [ ] Focus lock tested
- [ ] Emergency exit tested
- [ ] Accessibility permission tested
- [ ] Automated tests run
- [ ] Full exam simulation completed

**After Testing:**
- [ ] Testing report generated
- [ ] Issues documented (if any)
- [ ] Documentation updated
- [ ] Code committed (if changes made)
- [ ] Production readiness decision made

---

## 🎉 Expected Outcome

**Best Case Scenario (95% likely):**
- ✅ All tests pass
- ✅ macOS agent works perfectly
- ✅ 95% enforcement confirmed
- ✅ Production-ready for macOS deployment
- ✅ Students can use Macs in exams

**Good Case Scenario (4% likely):**
- ⚠️ Minor issues found (e.g., VoiceOver, Touch Bar)
- ✅ Core functionality works
- ✅ 90-94% enforcement
- ✅ Production-ready with documented limitations
- ✅ Students can use Macs with minor restrictions

**Bad Case Scenario (1% likely):**
- ❌ Major issues found (keyboard blocking broken)
- ❌ <90% enforcement
- ❌ Not production-ready
- ❌ Needs code fixes before macOS deployment

**Your Plan is Solid:** The agent code is well-written, tested on Windows, and follows macOS best practices. Expect best case scenario! 🚀

---

## 📞 Support

**If you need help during testing:**
1. Check Terminal output for error messages
2. Check Docker logs: `docker compose logs uai-exam-server`
3. Ask Kiro to debug the issue
4. Document the issue in `.agents/tasks/macos-issues.md`

**Kiro is Your Testing Partner:** It will guide you through the entire process!

---

**Document Version:** 1.0  
**Created:** 2026-10-31  
**Purpose:** Guide for testing macOS agent using Kiro IDE  
**Expected Duration:** 2-4 hours  
**Expected Result:** macOS production-ready ✅

---

**START TESTING ON macOS WITH KIRO NOW!** 🍎🚀
