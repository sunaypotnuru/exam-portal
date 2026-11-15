"""
Tests for Windows Client Agent, lockdown scripts, and packaging.
Audits and verifies:
1. Low-level keyboard hook (WH_KEYBOARD_LL) & Win32 message loop
2. 64-bit alignment of KBDLLHOOKSTRUCT
3. Keystroke filter intercepts (Alt+Tab, Win+Tab, Ctrl+Shift+Esc, Win+Shift+S, PrintScreen, Alt+PrintScreen, etc.)
4. Process scanner and blacklist coverage (Cheat Engine, TeamViewer, AnyDesk, Discord, etc.)
5. psutil.NoSuchProcess and psutil.AccessDenied handling
6. SSL context creation with server_ca.crt and graceful exam completion detection
7. Batch scripts integrity (launch_exam_kiosk.bat, restore_workstation.bat, build_agent_exe.bat)
"""

import ctypes
import ssl
import sys
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest

# Ensure client_agent is importable
PROJECT_ROOT = Path(__file__).resolve().parent.parent
CLIENT_AGENT_DIR = PROJECT_ROOT / "client_agent"
sys.path.insert(0, str(CLIENT_AGENT_DIR))

import proctor_agent  # noqa: E402
from proctor_agent import (  # noqa: E402
    BLACKLIST_PROCESSES,
    BLACKLIST_WINDOW_TITLES,
    VK,
    Watchdog,
    _create_ssl_context,
    _find_ca_cert,
    _keyboard_proc,
    is_blacklisted_process,
)


# -----------------------------------------------------------------------------
# 1. Low-Level Keyboard Hook & 64-Bit Struct Alignment
# -----------------------------------------------------------------------------
def test_kbdllhookstruct_64bit_alignment():
    """Verify KBDLLHOOKSTRUCT ctypes struct alignment and size."""
    if ctypes.sizeof(ctypes.c_void_p) != 8:
        pytest.skip("64-bit alignment test")

    KBDLLHOOKSTRUCT = proctor_agent.KBDLLHOOKSTRUCT
    assert ctypes.sizeof(KBDLLHOOKSTRUCT) == 24, "KBDLLHOOKSTRUCT size must be 24 bytes on 64-bit architecture"
    assert KBDLLHOOKSTRUCT.vkCode.offset == 0
    assert KBDLLHOOKSTRUCT.scanCode.offset == 4
    assert KBDLLHOOKSTRUCT.flags.offset == 8
    assert KBDLLHOOKSTRUCT.time.offset == 12
    assert KBDLLHOOKSTRUCT.dwExtraInfo.offset == 16, "dwExtraInfo (ULONG_PTR) must align at offset 16"


def test_keyboard_intercept_combinations():
    """Test that all required key combinations are blocked by _keyboard_proc."""
    mock_agent = MagicMock()
    mock_agent.enforcing = True
    proctor_agent._agent = mock_agent

    KBDLLHOOKSTRUCT = proctor_agent.KBDLLHOOKSTRUCT
    WM_KEYDOWN = 0x0100
    WM_SYSKEYDOWN = 0x0104
    WM_KEYUP = 0x0101
    LLKHF_ALTDOWN = 0x20

    def simulate_key(vk_code, flags=0, w_param=WM_KEYDOWN, down_keys=()):
        kb = KBDLLHOOKSTRUCT(vkCode=vk_code, scanCode=0, flags=flags, time=0, dwExtraInfo=0)
        l_param = ctypes.addressof(kb)
        with patch.object(proctor_agent, "_down", side_effect=lambda k: k in down_keys):
            with patch.object(proctor_agent, "speak"):
                return _keyboard_proc(0, w_param, l_param)

    # 0. Ctrl+S must reach the exam IDE ("Save all") while the browser has focus, but stay blocked elsewhere
    mock_agent.is_browser_foreground.return_value = True
    with patch.object(proctor_agent.user32, "CallNextHookEx", return_value=0):
        assert simulate_key(ord("S"), down_keys=(VK["CONTROL"],)) == 0
    mock_agent.report.reset_mock()
    mock_agent.is_browser_foreground.return_value = False
    assert simulate_key(ord("S"), down_keys=(VK["CONTROL"],)) == 1
    mock_agent.is_browser_foreground.return_value = True

    # 1. Alt+Tab
    assert simulate_key(VK["TAB"], flags=LLKHF_ALTDOWN, w_param=WM_SYSKEYDOWN) == 1
    assert mock_agent.report.call_args[0][0] == "KEYBOARD_TRAP_BLOCKED"
    assert "Alt+Tab" in mock_agent.report.call_args[0][1]

    # 2. Alt+Esc
    assert simulate_key(VK["ESCAPE"], flags=LLKHF_ALTDOWN, w_param=WM_SYSKEYDOWN) == 1
    assert "Alt+Esc" in mock_agent.report.call_args[0][1]

    # 3. Alt+F4
    assert simulate_key(VK["F4"], flags=LLKHF_ALTDOWN, w_param=WM_SYSKEYDOWN) == 1
    assert "Alt+F4" in mock_agent.report.call_args[0][1]

    # 4. Win key down & key up
    assert simulate_key(VK["LWIN"]) == 1
    assert "Windows key" in mock_agent.report.call_args[0][1]
    assert simulate_key(VK["LWIN"], w_param=WM_KEYUP) == 1  # Swallowed on release

    # 5. Win+Tab
    assert simulate_key(VK["TAB"], down_keys=(VK["LWIN"],)) == 1
    assert "Win+Tab" in mock_agent.report.call_args[0][1]

    # 6. Win+Shift+S (Snipping screenshot)
    assert simulate_key(ord("S"), down_keys=(VK["LWIN"], VK["SHIFT"])) == 1
    assert mock_agent.report.call_args[0][0] == "SCREENSHOT_ATTEMPT_BLOCKED"
    assert "Win+Shift+S" in mock_agent.report.call_args[0][1]

    # 7. Win+PrintScreen
    assert simulate_key(VK["SNAPSHOT"], down_keys=(VK["LWIN"],)) == 1
    assert mock_agent.report.call_args[0][0] == "SCREENSHOT_ATTEMPT_BLOCKED"
    assert "Win+PrintScreen" in mock_agent.report.call_args[0][1]

    # 8. Ctrl+Esc & Ctrl+Shift+Esc
    assert simulate_key(VK["ESCAPE"], down_keys=(VK["CONTROL"],)) == 1
    assert "Ctrl+Esc" in mock_agent.report.call_args[0][1]

    assert simulate_key(VK["ESCAPE"], down_keys=(VK["CONTROL"], VK["SHIFT"])) == 1
    assert "Ctrl+Shift+Esc" in mock_agent.report.call_args[0][1]

    # 9. PrintScreen & Alt+PrintScreen
    assert simulate_key(VK["SNAPSHOT"]) == 1
    assert "PrintScreen blocked" in mock_agent.report.call_args[0][1]

    assert simulate_key(VK["SNAPSHOT"], flags=LLKHF_ALTDOWN, w_param=WM_SYSKEYDOWN) == 1
    assert "Alt+PrintScreen" in mock_agent.report.call_args[0][1]

    # 10. Browser bypass keys: F12, Ctrl+Shift+I, F1, F11, Ctrl+T, Ctrl+N
    assert simulate_key(VK["F12"]) == 1
    assert "DEVTOOLS_ATTEMPT" == mock_agent.report.call_args[0][0]

    assert simulate_key(ord("I"), down_keys=(VK["CONTROL"], VK["SHIFT"])) == 1
    assert "DEVTOOLS_ATTEMPT" == mock_agent.report.call_args[0][0]

    assert simulate_key(VK["F1"]) == 1
    assert "F1 (Help)" in mock_agent.report.call_args[0][1]

    assert simulate_key(VK["F11"]) == 1
    assert "F11" in mock_agent.report.call_args[0][1]

    assert simulate_key(ord("T"), down_keys=(VK["CONTROL"],)) == 1
    assert "Ctrl+T" in mock_agent.report.call_args[0][1]

    assert simulate_key(ord("N"), down_keys=(VK["CONTROL"],)) == 1
    assert "Ctrl+N" in mock_agent.report.call_args[0][1]

    # 11. Ctrl+F4 (tab closing) & F7 (Caret Browsing) & Ctrl+Shift+M (DevTools responsive)
    assert simulate_key(VK["F4"], down_keys=(VK["CONTROL"],)) == 1
    assert "Ctrl+F4" in mock_agent.report.call_args[0][1]

    assert simulate_key(VK["F7"]) == 1
    assert "F7" in mock_agent.report.call_args[0][1]

    assert simulate_key(ord("M"), down_keys=(VK["CONTROL"], VK["SHIFT"])) == 1
    assert "DEVTOOLS_ATTEMPT" == mock_agent.report.call_args[0][0]

    # 12. Windows bypass keys: Win+R, Win+E, Win+L, Win+X, Win+V, Win+Ctrl+D, Win+Ctrl+Left
    assert simulate_key(ord("R"), down_keys=(VK["LWIN"],)) == 1
    assert "Win+R" in mock_agent.report.call_args[0][1]

    assert simulate_key(ord("E"), down_keys=(VK["LWIN"],)) == 1
    assert "Win+E" in mock_agent.report.call_args[0][1]

    assert simulate_key(ord("L"), down_keys=(VK["LWIN"],)) == 1
    assert "Win+L" in mock_agent.report.call_args[0][1]

    assert simulate_key(ord("X"), down_keys=(VK["LWIN"],)) == 1
    assert "Win+X" in mock_agent.report.call_args[0][1]

    assert simulate_key(ord("V"), down_keys=(VK["LWIN"],)) == 1
    assert "Win+V" in mock_agent.report.call_args[0][1]

    assert simulate_key(ord("D"), down_keys=(VK["LWIN"], VK["CONTROL"])) == 1
    assert "Virtual Desktop" in mock_agent.report.call_args[0][1]

    assert simulate_key(VK["LEFT"], down_keys=(VK["LWIN"], VK["CONTROL"])) == 1
    assert "Virtual Desktop" in mock_agent.report.call_args[0][1]

    # 13. Alt+Enter & Alt+Arrow navigation
    assert simulate_key(VK["RETURN"], flags=LLKHF_ALTDOWN, w_param=WM_SYSKEYDOWN) == 1
    assert "Alt+Enter" in mock_agent.report.call_args[0][1]

    assert simulate_key(VK["LEFT"], flags=LLKHF_ALTDOWN, w_param=WM_SYSKEYDOWN) == 1
    assert "Alt+Arrow" in mock_agent.report.call_args[0][1]

    # 14. Tab navigation & Dialogs: Ctrl+PageUp, Ctrl+2, Ctrl+Shift+Delete
    assert simulate_key(VK["PRIOR"], down_keys=(VK["CONTROL"],)) == 1
    assert "Ctrl+PageUp/Down" in mock_agent.report.call_args[0][1]

    assert simulate_key(ord("2"), down_keys=(VK["CONTROL"],)) == 1
    assert "Ctrl+2" in mock_agent.report.call_args[0][1]

    assert simulate_key(VK["DELETE"], down_keys=(VK["CONTROL"], VK["SHIFT"])) == 1
    assert "Ctrl+Shift+Delete" in mock_agent.report.call_args[0][1]

    # 15. Hardware keys (Volume, Browser) swallowed
    assert simulate_key(0xAD) == 1
    assert simulate_key(0xA6) == 1


# -----------------------------------------------------------------------------
# 2. Process & Window Scanner Audits
# -----------------------------------------------------------------------------
def test_blacklist_coverage():
    """Verify that mandatory tools and remote control software are in BLACKLIST_PROCESSES."""
    # Cheat Engine
    assert "cheatengine.exe" in BLACKLIST_PROCESSES
    assert "cheatengine-x86_64.exe" in BLACKLIST_PROCESSES
    assert "cheatengine-i386.exe" in BLACKLIST_PROCESSES
    assert "cheat engine.exe" in BLACKLIST_PROCESSES

    # Remote Desktop
    assert "teamviewer.exe" in BLACKLIST_PROCESSES
    assert "teamviewermeeting.exe" in BLACKLIST_PROCESSES
    assert "anydesk.exe" in BLACKLIST_PROCESSES
    assert "anydesk.service.exe" in BLACKLIST_PROCESSES
    assert "rustdesk.exe" in BLACKLIST_PROCESSES

    # Chat & Communication
    assert "discord.exe" in BLACKLIST_PROCESSES
    assert "discordptb.exe" in BLACKLIST_PROCESSES
    assert "telegram.exe" in BLACKLIST_PROCESSES
    assert "slack.exe" in BLACKLIST_PROCESSES
    assert "whatsapp.exe" in BLACKLIST_PROCESSES
    assert "whatsapp.root.exe" in BLACKLIST_PROCESSES
    assert "msteams.exe" in BLACKLIST_PROCESSES
    assert "skype.exe" in BLACKLIST_PROCESSES

    # AI Apps
    assert "chatgpt.exe" in BLACKLIST_PROCESSES
    assert "chatgpt-desktop.exe" in BLACKLIST_PROCESSES
    assert "claude-desktop.exe" in BLACKLIST_PROCESSES
    assert "gemini-desktop.exe" in BLACKLIST_PROCESSES
    assert "deepseek.exe" in BLACKLIST_PROCESSES

    # Screen Capture
    assert "obs64.exe" in BLACKLIST_PROCESSES
    assert "snippingtool.exe" in BLACKLIST_PROCESSES
    assert "snippingtoolapp.exe" in BLACKLIST_PROCESSES
    assert "screensketch.exe" in BLACKLIST_PROCESSES

    # Browsers
    assert "firefox.exe" in BLACKLIST_PROCESSES
    assert "brave.exe" in BLACKLIST_PROCESSES
    assert "opera.exe" in BLACKLIST_PROCESSES
    assert "waterfox.exe" in BLACKLIST_PROCESSES
    assert "chromium.exe" in BLACKLIST_PROCESSES
    assert "zen.exe" in BLACKLIST_PROCESSES
    assert "thorium.exe" in BLACKLIST_PROCESSES
    assert "duckduckgo.exe" in BLACKLIST_PROCESSES


def test_blacklist_case_insensitivity():
    """Ensure all entries in BLACKLIST_PROCESSES are strictly lowercase."""
    for proc in BLACKLIST_PROCESSES:
        assert proc == proc.lower(), f"Process '{proc}' in BLACKLIST_PROCESSES must be lowercase"


def test_window_title_blacklist():
    """Ensure sensitive search, AI tabs, and tool window titles are present."""
    assert "cheat engine" in BLACKLIST_WINDOW_TITLES
    assert "teamviewer" in BLACKLIST_WINDOW_TITLES
    assert "anydesk" in BLACKLIST_WINDOW_TITLES
    assert "snipping tool" in BLACKLIST_WINDOW_TITLES
    assert "chatgpt" in BLACKLIST_WINDOW_TITLES
    assert "claude" in BLACKLIST_WINDOW_TITLES
    assert "copilot" in BLACKLIST_WINDOW_TITLES
    assert "deepseek" in BLACKLIST_WINDOW_TITLES
    assert "gemini" in BLACKLIST_WINDOW_TITLES
    assert "kimi" in BLACKLIST_WINDOW_TITLES
    assert "qwen" in BLACKLIST_WINDOW_TITLES
    assert "meta ai" in BLACKLIST_WINDOW_TITLES
    assert "v0.dev" in BLACKLIST_WINDOW_TITLES
    assert "devtools" in BLACKLIST_WINDOW_TITLES


def test_blacklist_regex_patterns():
    """Verify regex-based process name detection and case-insensitivity."""
    # Versioned or suffixed prohibited processes
    assert is_blacklisted_process("CheatEngine-7.5.exe")
    assert is_blacklisted_process("cheatengine_x64.exe")
    assert is_blacklisted_process("teamviewer_15.exe")
    assert is_blacklisted_process("anydesk-custom.exe")
    assert is_blacklisted_process("discord-ptb.exe")
    assert is_blacklisted_process("obs-studio.exe")
    assert is_blacklisted_process("vncviewer64.exe")
    assert is_blacklisted_process("cursor-insiders.exe")
    assert is_blacklisted_process("chatgpt-desktop.exe")
    assert is_blacklisted_process("ollama_app.exe")
    assert is_blacklisted_process("spacedesk-server.exe")
    assert is_blacklisted_process("DuetDisplay.exe")
    assert is_blacklisted_process("ProcessHacker3.exe")

    # Allowed processes must never match
    assert not is_blacklisted_process("chrome.exe")
    assert not is_blacklisted_process("msedge.exe")
    assert not is_blacklisted_process("python.exe")
    assert not is_blacklisted_process("uai_proctor_agent.exe")


def test_process_scanner_handles_psutil_exceptions(monkeypatch):
    """Verify process scanner safely handles psutil.NoSuchProcess and AccessDenied."""
    import psutil

    class FailingProcess:
        def __init__(self, pid):
            self.pid = pid

        @property
        def info(self):
            if self.pid == 100:
                raise psutil.NoSuchProcess(self.pid)
            if self.pid == 200:
                raise psutil.AccessDenied(self.pid)
            return {"pid": self.pid, "ppid": 1, "name": "normal.exe"}

        def children(self, recursive=True):
            raise psutil.AccessDenied(self.pid)

        def kill(self):
            raise psutil.NoSuchProcess(self.pid)

    monkeypatch.setattr(psutil, "process_iter", lambda attrs: [FailingProcess(100), FailingProcess(200), FailingProcess(300)])
    procs = Watchdog._process_snapshot()
    assert (300, 1, "normal.exe") in procs

    # _kill_tree must not raise when psutil raises NoSuchProcess or AccessDenied
    Watchdog._kill_tree(100, procs)
    Watchdog._kill_tree(200, procs)


# -----------------------------------------------------------------------------
# 3. Heartbeat & SSL Verification
# -----------------------------------------------------------------------------
def test_find_ca_cert(tmp_path):
    """Test resolution of server_ca.crt across state-dir and local dirs."""
    dummy_ca = tmp_path / "server_ca.crt"
    dummy_ca.write_text("-----BEGIN CERTIFICATE-----\nTEST\n-----END CERTIFICATE-----")

    found = _find_ca_cert(explicit_path=str(dummy_ca))
    assert found == str(dummy_ca.resolve())

    found_state = _find_ca_cert(state_dir=str(tmp_path))
    assert found_state == str(dummy_ca.resolve())


def test_create_ssl_context_with_cert(tmp_path):
    """Verify SSLContext loads custom certificate without failure."""
    pytest.importorskip("cryptography")
    dummy_ca = tmp_path / "server_ca.crt"
    # Create a real self-signed cert for valid SSLContext parsing
    from cryptography import x509
    from cryptography.x509.oid import NameOID
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.asymmetric import rsa
    import datetime

    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    subject = issuer = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "Test Lab CA")])
    cert = (
        x509.CertificateBuilder()
        .subject_name(subject)
        .issuer_name(issuer)
        .public_key(key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(datetime.datetime.now(datetime.timezone.utc))
        .not_valid_after(datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=1))
        .sign(key, hashes.SHA256())
    )
    from cryptography.hazmat.primitives import serialization
    dummy_ca.write_bytes(cert.public_bytes(serialization.Encoding.PEM))

    ctx = _create_ssl_context(ca_cert=str(dummy_ca))
    assert isinstance(ctx, ssl.SSLContext)


def test_heartbeat_graceful_termination(tmp_path):
    """Verify heartbeat loop terminates cleanly on 'exit', 'SUBMITTED', or 'exam_finished'."""
    agent = Watchdog(
        server="http://localhost:8000",
        slot_id="slot-1",
        roll="CS101",
        key="key123",
        state_dir=str(tmp_path)
    )

    # 1. Test response with command="exit"
    with patch("proctor_agent.post_json", return_value={"command": "exit", "status": "SUBMITTED"}):
        with patch.object(agent, "stop") as mock_stop:
            agent.heartbeat_loop()
            assert mock_stop.called
            assert (tmp_path / "finished_CS101.flag").is_file()

    # 2. Test response with status="SUBMITTED"
    agent.running = True
    (tmp_path / "finished_CS101.flag").unlink()
    with patch("proctor_agent.post_json", return_value={"command": "continue", "status": "SUBMITTED"}):
        with patch.object(agent, "stop") as mock_stop:
            agent.heartbeat_loop()
            assert mock_stop.called
            assert (tmp_path / "finished_CS101.flag").is_file()

    # 3. Test response with exam_finished=True
    agent.running = True
    (tmp_path / "finished_CS101.flag").unlink()
    with patch("proctor_agent.post_json", return_value={"command": "continue", "exam_finished": True}):
        with patch.object(agent, "stop") as mock_stop:
            agent.heartbeat_loop()
            assert mock_stop.called
            assert (tmp_path / "finished_CS101.flag").is_file()


# -----------------------------------------------------------------------------
# 4. Batch Scripts & Packaging Audits
# -----------------------------------------------------------------------------
def test_batch_scripts_developer_directory_protection():
    """Verify batch scripts guard against deleting repository files."""
    launch_bat = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_text(encoding="utf-8")
    assert 'if not exist "%~dp0.git"' in launch_bat
    assert 'if not exist "%~dp0backend"' in launch_bat
    assert 'if not exist "%~dp0client_agent"' in launch_bat
    assert 'if not exist "%~dp0tests"' in launch_bat


def test_multimonitor_and_remote_display_detection():
    """Verify display auditor detects physical monitors, virtual drivers, and virtual desktop size."""
    disp = Watchdog._audit_displays()
    assert "attached_monitors" in disp
    assert "mirroring_drivers" in disp
    assert "virtual_width" in disp
    assert "primary_width" in disp
    assert isinstance(disp["attached_monitors"], int)
    assert isinstance(disp["mirroring_drivers"], list)


def test_kiosk_browser_launch_non_blocking():
    """Verify launch_exam_kiosk.bat launches browser asynchronously without blocking /wait."""
    launch_bat = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_text(encoding="utf-8")
    assert 'start "" "%BROWSER%" --kiosk' in launch_bat
    assert 'start "" /wait "%BROWSER%" --kiosk' not in launch_bat
    # Verify mandatory kiosk flags
    assert "--kiosk" in launch_bat
    assert "--user-data-dir=" in launch_bat
    assert "--disable-extensions" in launch_bat
    assert "--disable-features=Translate,OverscrollHistoryNavigation,TouchpadOverscrollHistoryNavigation" in launch_bat
    assert "finished_%ROLL%.flag" in launch_bat


def test_restore_workstation_restart_explorer_handling():
    """Verify restore_workstation.bat handles --restart-explorer across all arguments."""
    restore_bat = (PROJECT_ROOT / "restore_workstation.bat").read_text(encoding="utf-8")
    assert "for %%A in (%*) do" in restore_bat
    assert "!RESTART_EXP!" in restore_bat
    assert "SendMessageTimeout" in restore_bat


def test_restore_workstation_batch_coverage():
    """Verify restore_workstation.bat covers all policies including change password & regedit."""
    restore_bat_path = PROJECT_ROOT / "restore_workstation.bat"
    if not restore_bat_path.is_file():
        pytest.skip("restore_workstation.bat is not present in container runtime")
    restore_bat = restore_bat_path.read_text(encoding="utf-8")
    assert "DisableTaskMgr" in restore_bat
    assert "DisableLockWorkstation" in restore_bat
    assert "DisableChangePassword" in restore_bat
    assert "DisableRegistryTools" in restore_bat
    assert "NoWinKeys" in restore_bat
    assert "StickyKeys" in restore_bat
    assert "Keyboard Response" in restore_bat
    assert "ToggleKeys" in restore_bat
    assert "TouchGestureSetting" in restore_bat
    assert "ThreeFingerSlideEnabled" in restore_bat
    assert "AllowEdgeSwipe" in restore_bat
    assert "explorer.exe" in restore_bat


def test_windows_trackpad_gestures_and_edge_swipes_in_scripts():
    """Verify both launch_exam_kiosk.bat and restore_workstation.bat manage trackpad gestures and edge swipes."""
    launch_bat = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_text(encoding="utf-8")
    restore_bat = (PROJECT_ROOT / "restore_workstation.bat").read_text(encoding="utf-8")
    for script in (launch_bat, restore_bat):
        assert "TouchGestureSetting" in script
        assert "ThreeFingerSlideEnabled" in script
        assert "FourFingerSlideEnabled" in script
        assert "ThreeFingerTapEnabled" in script
        assert "FourFingerTapEnabled" in script
        assert "AllowEdgeSwipe" in script


def test_standalone_agent_executable_built():
    """Verify client_agent/dist/uai_proctor_agent.exe exists and is over 1MB."""
    exe_path = CLIENT_AGENT_DIR / "dist" / "uai_proctor_agent.exe"
    if not exe_path.is_file():
        pytest.skip("Agent executable not built yet — run build_agent_exe.bat")
    assert exe_path.stat().st_size > 1_000_000, f"Binary size too small: {exe_path.stat().st_size}"


def test_kiosk_browser_startup_security_parameters():
    """Verify launch_exam_kiosk.bat enforces enterprise policies and Chromium security flags."""
    launch_bat = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_text(encoding="utf-8")
    assert "--disable-component-update" in launch_bat
    assert "--disable-speech-api" in launch_bat
    assert "EdgeSidebar" in launch_bat
    assert "Copilot" in launch_bat
    assert "TranslateEnabled" in launch_bat
    assert "ExtensionInstallBlocklist" in launch_bat
    assert "EdgeCopilotEnabled" in launch_bat
    assert "URLBlocklist" in launch_bat
    assert "URLAllowlist" in launch_bat


def test_cleanup_and_self_destruction_safety():
    """Verify post-exam cleanup wipes state, zip files, and self-destructs without touching repo."""
    launch_bat = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_text(encoding="utf-8")
    assert "UAI_Exam_Kiosk*.zip" in launch_bat
    assert "Remove-Item" in launch_bat
    assert "IS_SPECIAL_DIR" in launch_bat

    restore_bat = (PROJECT_ROOT / "restore_workstation.bat").read_text(encoding="utf-8")
    assert "if not exist \"%~dp0tests\"" in restore_bat
    assert "UAI_Exam_Kiosk*.zip" in restore_bat


def test_stop_server_stack_teardown():
    """Verify stop_server.bat shuts down both HTTP and HTTPS containers including Caddy."""
    stop_bat_path = PROJECT_ROOT / "stop_server.bat"
    if not stop_bat_path.exists():
        pytest.skip("stop_server.bat not available in Docker container (expected - host-side Windows script)")
    stop_bat = stop_bat_path.read_text(encoding="utf-8")
    assert "uai-exam-caddy" in stop_bat
    assert "docker-compose.https.yml" in stop_bat


def test_reactive_touchpad_gesture_and_explorer_suppression():
    """Verify that proctor_agent contains reactive window-class suppression for MultitaskingViewFrame and #32770."""
    agent_path = Path(__file__).resolve().parent.parent / "client_agent" / "proctor_agent.py"
    content = agent_path.read_text(encoding="utf-8")
    assert "MultitaskingViewFrame" in content
    assert "TaskSwitcherWnd" in content
    assert "TOUCHPAD_GESTURE_ATTEMPT" in content
    assert "EXPLORER_ACCESS_BLOCKED" in content
    assert "#32770" in content
    assert "fsquirt.exe" in content
    assert "ngrok.exe" in content
