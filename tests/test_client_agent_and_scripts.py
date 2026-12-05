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

# Ensure client_agent is importable while keeping project root ahead so `agent` resolves to the package
PROJECT_ROOT = Path(__file__).resolve().parent.parent
CLIENT_AGENT_DIR = PROJECT_ROOT / "client_agent"
if str(CLIENT_AGENT_DIR) not in sys.path:
    sys.path.append(str(CLIENT_AGENT_DIR))
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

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
    assert (
        ctypes.sizeof(KBDLLHOOKSTRUCT) == 24
    ), "KBDLLHOOKSTRUCT size must be 24 bytes on 64-bit architecture"
    assert KBDLLHOOKSTRUCT.vkCode.offset == 0
    assert KBDLLHOOKSTRUCT.scanCode.offset == 4
    assert KBDLLHOOKSTRUCT.flags.offset == 8
    assert KBDLLHOOKSTRUCT.time.offset == 12
    assert (
        KBDLLHOOKSTRUCT.dwExtraInfo.offset == 16
    ), "dwExtraInfo (ULONG_PTR) must align at offset 16"


@pytest.mark.skipif(sys.platform != "win32", reason="Windows keyboard hook test")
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

    def simulate_key(vk_code, flags=0, w_param=WM_KEYDOWN, down_keys=(), extra_info=0):
        kb = KBDLLHOOKSTRUCT(
            vkCode=vk_code, scanCode=0, flags=flags, time=0, dwExtraInfo=extra_info
        )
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
    assert "F1" in mock_agent.report.call_args[0][1]  # Match actual message format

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

    # 16. Win+D (Show Desktop)
    assert simulate_key(ord("D"), down_keys=(VK["LWIN"],)) == 1
    assert "Desktop shortcut blocked" in mock_agent.report.call_args[0][1]

    # 17. Synthetic injection: unauthorized injected key blocked
    LLKHF_INJECTED = proctor_agent.LLKHF_INJECTED
    assert simulate_key(VK["ESCAPE"], flags=LLKHF_INJECTED, extra_info=0) == 1
    assert mock_agent.report.call_args[0][0] == "KEYBOARD_INJECTION_BLOCKED"

    # 18. Agent-authorized injection (UAI_KEY_MAGIC): VK_ESCAPE passes through to dismiss switcher
    with patch.object(
        proctor_agent.user32, "CallNextHookEx", return_value=0
    ) as mock_next:
        assert (
            simulate_key(
                VK["ESCAPE"],
                flags=LLKHF_INJECTED,
                extra_info=proctor_agent.UAI_KEY_MAGIC,
            )
            == 0
        )
        assert mock_next.called

    # 19. OEM Touchpad synthetic driver chords (ELAN, Synaptics, ALPS) MUST be blocked
    # Injected Ctrl+Tab (tab switching gesture)
    assert (
        simulate_key(VK["TAB"], flags=LLKHF_INJECTED, down_keys=(VK["CONTROL"],)) == 1
    )
    assert mock_agent.report.call_args[0][0] == "KEYBOARD_TRAP_BLOCKED"
    assert "Ctrl+Tab" in mock_agent.report.call_args[0][1]

    # Injected Alt+Left (browser back swipe gesture)
    assert (
        simulate_key(
            VK["LEFT"], flags=LLKHF_INJECTED | LLKHF_ALTDOWN, w_param=WM_SYSKEYDOWN
        )
        == 1
    )
    assert mock_agent.report.call_args[0][0] == "KEYBOARD_TRAP_BLOCKED"
    assert "Alt+Arrow" in mock_agent.report.call_args[0][1]

    # Injected Win+Tab (task view swipe gesture)
    assert simulate_key(VK["TAB"], flags=LLKHF_INJECTED, down_keys=(VK["LWIN"],)) == 1
    assert mock_agent.report.call_args[0][0] == "KEYBOARD_TRAP_BLOCKED"
    assert "Win+Tab" in mock_agent.report.call_args[0][1]

    # Injected Win+D (show desktop swipe gesture)
    assert simulate_key(ord("D"), flags=LLKHF_INJECTED, down_keys=(VK["LWIN"],)) == 1
    assert mock_agent.report.call_args[0][0] == "KEYBOARD_TRAP_BLOCKED"
    assert "Desktop shortcut blocked" in mock_agent.report.call_args[0][1]

    # Injected Ctrl+PageDown (tab switch gesture)
    assert (
        simulate_key(VK["NEXT"], flags=LLKHF_INJECTED, down_keys=(VK["CONTROL"],)) == 1
    )
    assert mock_agent.report.call_args[0][0] == "KEYBOARD_TRAP_BLOCKED"
    assert "Ctrl+PageUp/Down" in mock_agent.report.call_args[0][1]

    # Legitimate injected typing character (e.g. accessibility IME or text entry) passes through
    with patch.object(
        proctor_agent.user32, "CallNextHookEx", return_value=0
    ) as mock_next:
        assert simulate_key(ord("A"), flags=LLKHF_INJECTED) == 0
        assert mock_next.called


@pytest.mark.skipif(sys.platform != "win32", reason="Windows mouse hook test")
def test_mouse_gesture_hook():
    """Verify WH_MOUSE_LL hook swallows WM_MOUSEHWHEEL and hardware Back/Forward buttons."""
    mock_agent = MagicMock()
    mock_agent.enforcing = True
    proctor_agent._agent = mock_agent

    WM_MOUSEHWHEEL = 0x020E
    WM_XBUTTONDOWN = 0x020B
    WM_XBUTTONUP = 0x020C
    WM_LBUTTONDOWN = 0x0201

    # WM_MOUSEHWHEEL (trackpad horizontal swipe / overscroll navigation) must be swallowed
    assert proctor_agent._mouse_proc(0, WM_MOUSEHWHEEL, 0) == 1

    # WM_XBUTTONDOWN / UP (hardware Back & Forward navigation buttons) must be swallowed
    assert proctor_agent._mouse_proc(0, WM_XBUTTONDOWN, 0) == 1
    assert proctor_agent._mouse_proc(0, WM_XBUTTONUP, 0) == 1

    # Standard mouse click must pass through to CallNextHookEx
    with patch.object(
        proctor_agent.user32, "CallNextHookEx", return_value=0
    ) as mock_next:
        assert proctor_agent._mouse_proc(0, WM_LBUTTONDOWN, 0) == 0
        assert mock_next.called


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
    assert "remoting-me2me-host.exe" in BLACKLIST_PROCESSES
    assert "vncserver.exe" in BLACKLIST_PROCESSES
    assert "tigervnc.exe" in BLACKLIST_PROCESSES
    assert "ultravnc.exe" in BLACKLIST_PROCESSES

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

    # Bluetooth, Tunneling, and Reverse Engineering / Debuggers
    assert "fsquirt.exe" in BLACKLIST_PROCESSES
    assert "ngrok.exe" in BLACKLIST_PROCESSES
    assert "cloudflared.exe" in BLACKLIST_PROCESSES
    assert "dnspy.exe" in BLACKLIST_PROCESSES
    assert "ilspy.exe" in BLACKLIST_PROCESSES
    assert "x96dbg.exe" in BLACKLIST_PROCESSES
    assert "tcpview.exe" in BLACKLIST_PROCESSES


def test_blacklist_case_insensitivity():
    """Ensure all entries in BLACKLIST_PROCESSES are strictly lowercase."""
    for proc in BLACKLIST_PROCESSES:
        assert (
            proc == proc.lower()
        ), f"Process '{proc}' in BLACKLIST_PROCESSES must be lowercase"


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
    assert is_blacklisted_process("remoting-me2me-host.exe")
    assert is_blacklisted_process("tigervnc-server.exe")
    assert is_blacklisted_process("vncserver.exe")

    # Edge is blacklisted to force Chrome as the sole exam browser
    assert is_blacklisted_process("msedge.exe")

    # Allowed processes must never match
    assert not is_blacklisted_process("chrome.exe")
    assert not is_blacklisted_process("python.exe")
    assert not is_blacklisted_process("exam_proctor_agent.exe")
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

    monkeypatch.setattr(
        psutil,
        "process_iter",
        lambda attrs: [FailingProcess(100), FailingProcess(200), FailingProcess(300)],
    )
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
    subject = issuer = x509.Name(
        [x509.NameAttribute(NameOID.COMMON_NAME, "Test Lab CA")]
    )
    cert = (
        x509.CertificateBuilder()
        .subject_name(subject)
        .issuer_name(issuer)
        .public_key(key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(datetime.datetime.now(datetime.timezone.utc))
        .not_valid_after(
            datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=1)
        )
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
        state_dir=str(tmp_path),
    )

    # 1. Test response with command="exit"
    with patch(
        "proctor_agent.post_json",
        return_value={"command": "exit", "status": "SUBMITTED"},
    ):
        with patch.object(agent, "stop") as mock_stop:
            agent.heartbeat_loop()
            assert mock_stop.called
            assert (tmp_path / "finished_CS101.flag").is_file()

    # 2. Test response with status="SUBMITTED"
    agent.running = True
    (tmp_path / "finished_CS101.flag").unlink()
    with patch(
        "proctor_agent.post_json",
        return_value={"command": "continue", "status": "SUBMITTED"},
    ):
        with patch.object(agent, "stop") as mock_stop:
            agent.heartbeat_loop()
            assert mock_stop.called
            assert (tmp_path / "finished_CS101.flag").is_file()

    # 3. Test response with exam_finished=True
    agent.running = True
    (tmp_path / "finished_CS101.flag").unlink()
    with patch(
        "proctor_agent.post_json",
        return_value={"command": "continue", "exam_finished": True},
    ):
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
    assert (
        "--disable-features=Translate,OverscrollHistoryNavigation,TouchpadOverscrollHistoryNavigation"
        in launch_bat
    )
    assert "finished_%ROLL%.flag" in launch_bat


def test_restore_workstation_restart_explorer_handling():
    """Verify RESTORE_STUDENT_LAPTOP.bat handles --restart-explorer across all arguments."""
    restore_bat = (PROJECT_ROOT / "RESTORE_STUDENT_LAPTOP.bat").read_text(encoding="utf-8")
    assert "for %%A in (%*) do" in restore_bat
    assert "!RESTART_EXP!" in restore_bat
    assert "SendMessageTimeout" in restore_bat


def test_restore_workstation_batch_coverage():
    """Verify RESTORE_STUDENT_LAPTOP.bat covers all policies including change password & regedit."""
    restore_bat_path = PROJECT_ROOT / "RESTORE_STUDENT_LAPTOP.bat"
    if not restore_bat_path.is_file():
        pytest.skip("RESTORE_STUDENT_LAPTOP.bat is not present in container runtime")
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
    assert "UAI Exam - HTTP (Port 8000)" in restore_bat
    assert (
        "advfirewall set allprofiles firewallpolicy blockinbound,allowoutbound"
        in restore_bat
    )
    assert "Enable-NetAdapter" in restore_bat


def test_windows_trackpad_gestures_and_edge_swipes_in_scripts():
    """Verify both launch_exam_kiosk.bat and RESTORE_STUDENT_LAPTOP.bat manage trackpad gestures and edge swipes."""
    launch_bat = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_text(encoding="utf-8")
    restore_bat = (PROJECT_ROOT / "RESTORE_STUDENT_LAPTOP.bat").read_text(encoding="utf-8")
    for script in (launch_bat, restore_bat):
        assert "TouchGestureSetting" in script
        assert "ThreeFingerSlideEnabled" in script
        assert "FourFingerSlideEnabled" in script
        assert "ThreeFingerTapEnabled" in script
        assert "FourFingerTapEnabled" in script
        assert "AllowEdgeSwipe" in script


def test_standalone_agent_executable_built():
    """Verify client_agent/dist/exam_proctor_agent.exe exists and is over 1MB."""
    exe_path = CLIENT_AGENT_DIR / "dist" / "exam_proctor_agent.exe"
    if not exe_path.is_file():
        exe_path = CLIENT_AGENT_DIR / "dist" / "uai_proctor_agent.exe"
    if not exe_path.is_file():
        pytest.skip("Agent executable not built yet — run build_agent_exe.bat")
    assert (
        exe_path.stat().st_size > 1_000_000
    ), f"Binary size too small: {exe_path.stat().st_size}"


def test_kiosk_browser_startup_security_parameters():
    """Verify launch_exam_kiosk.bat enforces enterprise policies and Chromium security flags."""
    launch_bat = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_text(encoding="utf-8")
    assert "--disable-component-update" in launch_bat
    assert "--disable-speech-api" not in launch_bat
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

    restore_bat = (PROJECT_ROOT / "RESTORE_STUDENT_LAPTOP.bat").read_text(encoding="utf-8")
    assert 'if not exist "%~dp0tests"' in restore_bat
    assert "UAI_Exam_Kiosk*.zip" in restore_bat


def test_stop_server_stack_teardown():
    """Verify stop_server.bat shuts down both HTTP and HTTPS containers including Caddy."""
    stop_bat_path = PROJECT_ROOT / "stop_server.bat"
    if not stop_bat_path.exists():
        pytest.skip(
            "stop_server.bat not available in Docker container (expected - host-side Windows script)"
        )
    stop_bat = stop_bat_path.read_text(encoding="utf-8")
    assert "uai-exam-caddy" in stop_bat
    assert "docker-compose.https.yml" in stop_bat


def test_reactive_touchpad_gesture_and_explorer_suppression():
    """Verify that proctor_agent contains reactive window-class suppression for MultitaskingViewFrame and #32770."""
    agent_path = (
        Path(__file__).resolve().parent.parent / "client_agent" / "proctor_agent.py"
    )
    content = agent_path.read_text(encoding="utf-8")
    assert "MultitaskingViewFrame" in content
    assert "TaskSwitcherWnd" in content
    assert "XamlExplorerHostIslandWindow" in content
    assert "Shell_Flyout" in content
    assert "TopLevelWindowForOverflowXamlIsland" in content
    assert "TOUCHPAD_GESTURE_ATTEMPT" in content
    assert "EXPLORER_ACCESS_BLOCKED" in content
    assert "#32770" in content
    assert "CabinetWClass" in content
    assert "ExploreWClass" in content
    assert "fsquirt.exe" in content
    assert "ngrok.exe" in content
    assert "cloudflared.exe" in content
    assert "dnspy.exe" in content
    assert "UAI_KEY_MAGIC" in content


def test_reactive_touchpad_gesture_behavior(tmp_path):
    """Verify behavioral execution of reactive touchpad gesture dismissal in _check_foreground."""
    agent = Watchdog(
        server="http://localhost:8000",
        slot_id="slot-1",
        roll="CS101",
        key="key123",
        state_dir=str(tmp_path),
    )

    test_classes = [
        "MultitaskingViewFrame",
        "TaskSwitcherWnd",
        "XamlExplorerHostIslandWindow",
        "Shell_Flyout",
        "TopLevelWindowForOverflowXamlIsland",
    ]

    def _set_buf(val):
        def _cb(_h, b, _sz):
            b.value = val
            return len(val)

        return _cb

    for cls_name in test_classes:
        agent.events.clear()
        agent.throttle.clear()
        mock_hwnd = 12345
        with patch.object(proctor_agent, "IS_WINDOWS", True):
            with patch.object(
                proctor_agent.user32, "GetForegroundWindow", return_value=mock_hwnd
            ):
                with patch.object(
                    proctor_agent.user32, "GetWindowThreadProcessId", return_value=1
                ):
                    with patch.object(
                        agent, "_process_name", return_value="explorer.exe"
                    ):
                        with patch.object(
                            proctor_agent.user32,
                            "GetWindowTextW",
                            side_effect=_set_buf("Switcher"),
                        ):
                            with patch.object(
                                proctor_agent.user32,
                                "GetClassNameW",
                                side_effect=_set_buf(cls_name),
                            ):
                                with patch.object(
                                    proctor_agent.user32, "keybd_event"
                                ) as mock_keybd:
                                    with patch.object(
                                        proctor_agent.user32, "ShowWindow"
                                    ) as mock_show:
                                        with patch.object(
                                            proctor_agent, "hide_taskbar_global"
                                        ):
                                            with patch.object(
                                                agent, "_focus_exam_window"
                                            ) as mock_focus:
                                                with patch.object(
                                                    proctor_agent, "speak"
                                                ):
                                                    agent._check_foreground()

                                                # Must inject VK_ESCAPE (0x1B) with UAI_KEY_MAGIC down & up
                                                assert mock_keybd.call_count == 2
                                                mock_keybd.assert_any_call(
                                                    0x1B,
                                                    0,
                                                    0,
                                                    proctor_agent.UAI_KEY_MAGIC,
                                                )
                                                mock_keybd.assert_any_call(
                                                    0x1B,
                                                    0,
                                                    2,
                                                    proctor_agent.UAI_KEY_MAGIC,
                                                )

                                                # Must call ShowWindow(SW_HIDE=0)
                                                mock_show.assert_called_with(
                                                    mock_hwnd, 0
                                                )

                                                # Must refocus exam window
                                                assert mock_focus.called

                                                # Must record proctoring alert
                                                assert any(
                                                    e["event_type"]
                                                    == "TOUCHPAD_GESTURE_ATTEMPT"
                                                    for e in agent.events
                                                )


def test_file_explorer_and_dialog_trap_behavior(tmp_path):
    """Verify behavioral suppression of #32770 dialogs and File Explorer windows via WM_CLOSE."""
    agent = Watchdog(
        server="http://localhost:8000",
        slot_id="slot-1",
        roll="CS101",
        key="key123",
        state_dir=str(tmp_path),
    )

    scenarios = [
        ("#32770", "Open File", "chrome.exe"),
        ("CabinetWClass", "Documents", "explorer.exe"),
        ("ExploreWClass", "File Explorer", "explorer.exe"),
    ]

    def _set_buf(val):
        def _cb(_h, b, _sz):
            b.value = val
            return len(val)

        return _cb

    for cls_name, win_title, proc_name in scenarios:
        agent.events.clear()
        agent.throttle.clear()
        mock_hwnd = 54321
        with patch.object(proctor_agent, "IS_WINDOWS", True):
            with patch.object(
                proctor_agent.user32, "GetForegroundWindow", return_value=mock_hwnd
            ):
                with patch.object(
                    proctor_agent.user32, "GetWindowThreadProcessId", return_value=1
                ):
                    with patch.object(agent, "_process_name", return_value=proc_name):
                        with patch.object(
                            proctor_agent.user32,
                            "GetWindowTextW",
                            side_effect=_set_buf(win_title),
                        ):
                            with patch.object(
                                proctor_agent.user32,
                                "GetClassNameW",
                                side_effect=_set_buf(cls_name),
                            ):
                                with patch.object(
                                    proctor_agent.user32, "PostMessageW"
                                ) as mock_post:
                                    with patch.object(
                                        agent, "_focus_exam_window"
                                    ) as mock_focus:
                                        with patch.object(proctor_agent, "speak"):
                                            agent._check_foreground()

                                            # Must post WM_CLOSE (0x0010)
                                            mock_post.assert_called_once_with(
                                                mock_hwnd, 0x0010, 0, 0
                                            )

                                            # Must refocus exam window
                                            assert mock_focus.called

                                            # Must record EXPLORER_ACCESS_BLOCKED
                                            assert any(
                                                e["event_type"]
                                                == "EXPLORER_ACCESS_BLOCKED"
                                                for e in agent.events
                                            )


def test_watchdog_loop_rate():
    """Verify watchdog loop sleep rate is 0.4s (400ms)."""
    agent_path = (
        Path(__file__).resolve().parent.parent / "client_agent" / "proctor_agent.py"
    )
    content = agent_path.read_text(encoding="utf-8")
    assert "time.sleep(0.4)" in content


def test_launch_student_locked_exam_script():
    """Verify client_agent/launch_student_locked_exam.bat exists and correctly references kiosk batch launcher."""
    script_path = CLIENT_AGENT_DIR / "launch_student_locked_exam.bat"
    assert script_path.is_file()
    content = script_path.read_text(encoding="utf-8")
    assert "launch_exam_kiosk.bat" in content
    assert "%~1" in content


def test_restore_workstation_clipboard_history_policy():
    """Verify RESTORE_STUDENT_LAPTOP.bat includes AllowClipboardHistory policy deletion across HKLM, HKCU, and HKU."""
    restore_bat = (PROJECT_ROOT / "RESTORE_STUDENT_LAPTOP.bat").read_text(encoding="utf-8")
    assert (
        'reg delete "HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\System" /v AllowClipboardHistory'
        in restore_bat
    )
    assert (
        'reg delete "HKCU\\SOFTWARE\\Policies\\Microsoft\\Windows\\System" /v AllowClipboardHistory'
        in restore_bat
    )


def test_taskbar_hiding_and_restoration():
    """Verify taskbar hiding and restoration Win32 APIs."""
    with patch.object(proctor_agent, "IS_WINDOWS", True):
        with patch.object(proctor_agent.user32, "FindWindowW", return_value=99999):
            with patch.object(proctor_agent.user32, "ShowWindow") as mock_show:
                with patch.object(proctor_agent.user32, "EnableWindow") as mock_enable:
                    proctor_agent.hide_taskbar_global()
                    assert mock_show.call_count >= 1
                    mock_show.assert_any_call(99999, 0)
                    mock_enable.assert_any_call(99999, False)

                    mock_show.reset_mock()
                    mock_enable.reset_mock()

                    proctor_agent.restore_taskbar_global()
                    assert mock_show.call_count >= 1
                    mock_show.assert_any_call(99999, 5)
                    mock_enable.assert_any_call(99999, True)


def test_secondary_chrome_profile_killed(tmp_path):
    """Verify secondary Chrome windows/profiles outside exam kiosk are immediately closed and killed."""
    agent = Watchdog(
        server="http://localhost:8000",
        slot_id="slot-1",
        roll="CS101",
        key="key123",
        state_dir=str(tmp_path),
    )
    agent.enforcing = True
    agent._exam_hwnd = 10001
    agent._exam_pid = 5001

    rogue_hwnd = 20002
    rogue_pid = 8002

    def _set_buf(val):
        def _inner(hwnd, buf, maxlen):
            buf.value = val
            return len(val)

        return _inner

    with patch.object(proctor_agent, "IS_WINDOWS", True):
        with patch.object(proctor_agent.user32, "IsWindow", return_value=True):
            with patch.object(
                proctor_agent.user32, "GetForegroundWindow", return_value=rogue_hwnd
            ):
                with patch.object(agent, "_process_name", return_value="chrome.exe"):
                    with patch.object(
                        proctor_agent.user32,
                        "GetWindowTextW",
                        side_effect=_set_buf("Personal Profile - Chrome"),
                    ):
                        with patch.object(
                            proctor_agent.user32,
                            "GetClassNameW",
                            side_effect=_set_buf("Chrome_WidgetWin_1"),
                        ):
                            with patch.object(
                                proctor_agent.user32,
                                "GetWindowThreadProcessId",
                                side_effect=lambda h, p: setattr(
                                    p._obj, "value", rogue_pid
                                ),
                            ):
                                with patch.object(
                                    proctor_agent.user32, "PostMessageW"
                                ) as mock_post:
                                    with patch.object(agent, "_kill_tree") as mock_kill:
                                        with patch.object(
                                            agent, "_focus_exam_window"
                                        ) as mock_focus:
                                            with patch.object(proctor_agent, "speak"):
                                                agent._check_foreground()
                                                mock_post.assert_called_once_with(
                                                    rogue_hwnd, 0x0010, 0, 0
                                                )
                                                mock_kill.assert_called_once()
                                                assert mock_focus.called
                                                assert any(
                                                    "unauthorized browser window"
                                                    in e["details"]["detail"].lower()
                                                    for e in agent.events
                                                )


def test_exam_title_filter_rejects_blacklisted_keywords(tmp_path):
    """Verify _is_exam_title rejects titles containing blacklisted keywords even if 'exam' is in the title."""
    agent = Watchdog(
        server="http://localhost:8000",
        slot_id="slot-1",
        roll="CS101",
        key="key123",
        state_dir=str(tmp_path),
    )

    # Valid exam titles
    assert agent._is_exam_title("UAI Lab Examinations")
    assert agent._is_exam_title("Online Exam Portal")
    assert agent._is_exam_title("Lockdown Examination Browser")
    assert agent._is_exam_title("localhost:8000/exam")

    # Blacklisted titles masquerading with 'exam' keyword must be rejected
    assert not agent._is_exam_title("ChatGPT - Exam Solutions")
    assert not agent._is_exam_title("Claude AI Exam Helper")
    assert not agent._is_exam_title("Stack Overflow - Exam Question")
    assert not agent._is_exam_title("Discord - CS101 Exam Group")
    assert not agent._is_exam_title("Cheat Engine - Exam Process")
    assert not agent._is_exam_title("")


def test_window_title_scanner_detection(tmp_path):
    """Verify _scan_window_titles detects, closes, and terminates windows with blacklisted titles."""
    agent = Watchdog(
        server="http://localhost:8000",
        slot_id="slot-1",
        roll="CS101",
        key="key123",
        state_dir=str(tmp_path),
    )
    agent.enforcing = True
    agent._exam_hwnd = 10001
    agent._exam_pid = 5001

    target_hwnd = 30003
    target_pid = 9003

    def _set_buf(val):
        def _inner(hwnd, buf, maxlen):
            buf.value = val
            return len(val)

        return _inner

    def _mock_enum_windows(callback, lparam):
        # Invoke callback with target_hwnd
        callback(target_hwnd, lparam)
        return True

    with patch.object(proctor_agent, "IS_WINDOWS", True):
        with patch.object(proctor_agent.user32, "IsWindowVisible", return_value=True):
            with patch.object(agent, "_is_app_window", return_value=True):
                with patch.object(agent, "_process_name", return_value="browser.exe"):
                    with patch.object(
                        proctor_agent.user32,
                        "GetWindowTextW",
                        side_effect=_set_buf("ChatGPT: Free AI Chatbot"),
                    ):
                        with patch.object(
                            proctor_agent.user32,
                            "GetWindowThreadProcessId",
                            side_effect=lambda h, p: setattr(
                                p._obj, "value", target_pid
                            ),
                        ):
                            with patch.object(
                                proctor_agent.user32,
                                "EnumWindows",
                                side_effect=_mock_enum_windows,
                            ):
                                with patch.object(
                                    proctor_agent.user32, "PostMessageW"
                                ) as mock_post:
                                    with patch.object(agent, "_kill_tree") as mock_kill:
                                        with patch.object(proctor_agent, "speak"):
                                            agent._scan_window_titles()
                                            mock_post.assert_called_once_with(
                                                target_hwnd, 0x0010, 0, 0
                                            )
                                            mock_kill.assert_called_once()
                                            assert any(
                                                e["event_type"]
                                                == "BLACKLISTED_WINDOW_DETECTED"
                                                for e in agent.events
                                            )


def test_foreground_blacklisted_window_title_suppression(tmp_path):
    """Verify _enforce_foreground_immediate immediately closes foreground windows with blacklisted titles."""
    agent = Watchdog(
        server="http://localhost:8000",
        slot_id="slot-1",
        roll="CS101",
        key="key123",
        state_dir=str(tmp_path),
    )
    agent.enforcing = True
    agent._exam_hwnd = 10001
    agent._exam_pid = 5001

    mock_hwnd = 40004
    mock_pid = 9004

    def _set_buf(val):
        def _inner(hwnd, buf, maxlen):
            buf.value = val
            return len(val)

        return _inner

    with patch.object(proctor_agent, "IS_WINDOWS", True):
        with patch.object(proctor_agent.user32, "IsWindow", return_value=True):
            with patch.object(
                proctor_agent.user32, "GetForegroundWindow", return_value=mock_hwnd
            ):
                with patch.object(
                    agent, "_process_name", return_value="custom_app.exe"
                ):
                    with patch.object(
                        proctor_agent.user32,
                        "GetWindowTextW",
                        side_effect=_set_buf("Cheat Engine 7.5"),
                    ):
                        with patch.object(
                            proctor_agent.user32,
                            "GetClassNameW",
                            side_effect=_set_buf("StandardWindow"),
                        ):
                            with patch.object(
                                proctor_agent.user32,
                                "GetWindowThreadProcessId",
                                side_effect=lambda h, p: setattr(
                                    p._obj, "value", mock_pid
                                ),
                            ):
                                with patch.object(
                                    proctor_agent.user32, "PostMessageW"
                                ) as mock_post:
                                    with patch.object(agent, "_kill_tree") as mock_kill:
                                        with patch.object(
                                            agent, "_focus_exam_window"
                                        ) as mock_focus:
                                            with patch.object(proctor_agent, "speak"):
                                                agent._check_foreground()
                                                mock_post.assert_called_once_with(
                                                    mock_hwnd, 0x0010, 0, 0
                                                )
                                                mock_kill.assert_called_once()
                                                assert mock_focus.called
                                                assert any(
                                                    e["event_type"]
                                                    == "BLACKLISTED_WINDOW_DETECTED"
                                                    for e in agent.events
                                                )


def test_audio_endpoint_headphone_lockdown_in_scripts():
    """Verify scripts enforce AudioEndpoint lockdown (disabling headphones) and restoration."""
    launch_bat = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_text(encoding="utf-8")
    restore_bat = (PROJECT_ROOT / "RESTORE_STUDENT_LAPTOP.bat").read_text(encoding="utf-8")

    # In launch_exam_kiosk.bat, AudioEndpoint headphones must be disabled
    assert "AudioEndpoint" in launch_bat
    assert "Disable-PnpDevice" in launch_bat
    assert "Headphone|Headset|Earphone|AirPods|Buds" in launch_bat

    # In RESTORE_STUDENT_LAPTOP.bat, AudioEndpoint must be re-enabled
    assert "AudioEndpoint" in restore_bat
    assert "Enable-PnpDevice" in restore_bat
    assert "Headphone|Headset|Earphone|AirPods|Buds" in restore_bat

    # Verify standalone restore script if present on host
    for script_name in ("RESTORE_STUDENT_LAPTOP.bat",):
        script_path = PROJECT_ROOT / script_name
        if script_path.is_file():
            content = script_path.read_text(encoding="utf-8")
            assert "AudioEndpoint" in content
            assert "Enable-PnpDevice" in content
            assert "Headphone|Headset|Earphone|AirPods|Buds" in content


def test_kiosk_auto_restores_workstation_and_includes_restore_bat():
    """Verify kiosk script auto-invokes RESTORE_STUDENT_LAPTOP.bat and backend packages it into download.zip."""
    launch_bat = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_text(encoding="utf-8")
    assert 'call "%~dp0RESTORE_STUDENT_LAPTOP.bat" --silent' in launch_bat
    assert "taskkill /F /IM explorer.exe" in launch_bat
    assert "start explorer.exe" in launch_bat

    backend_main = (PROJECT_ROOT / "backend" / "main.py").read_text(encoding="utf-8")
    assert "RESTORE_STUDENT_LAPTOP.bat" in backend_main
    assert (
        'zf.writestr("RESTORE_STUDENT_LAPTOP.bat",' in backend_main
        or "zf.write(r_src, r_name)" in backend_main
        or "zf.writestr(r_name," in backend_main
    )


@pytest.mark.skipif(
    sys.platform != "win32", reason="Windows user32 foreground watchdog test"
)
def test_cmd_launcher_and_settings_whitelisted_in_foreground_watchdog(tmp_path):
    """Verify cmd launcher and settings windows are suppressed without generating violation events."""
    agent = Watchdog(
        server="http://localhost:8000",
        slot_id="slot-1",
        roll="CS101",
        key="key123",
        state_dir=str(tmp_path),
    )
    agent.enforcing = True
    agent._exam_hwnd = 10001
    agent._exam_pid = 5001

    mock_hwnd = 50005
    mock_pid = 9005

    def _set_buf(val):
        def _inner(hwnd, buf, maxlen):
            buf.value = val
            return len(val)

        return _inner

    with patch.object(proctor_agent, "IS_WINDOWS", True):
        with patch.object(proctor_agent.user32, "IsWindow", return_value=True):
            with patch.object(
                proctor_agent.user32, "GetForegroundWindow", return_value=mock_hwnd
            ):
                with patch.object(
                    proctor_agent.user32,
                    "GetWindowThreadProcessId",
                    side_effect=lambda h, p: setattr(p._obj, "value", mock_pid),
                ):
                    with patch.object(proctor_agent.user32, "ShowWindow") as mock_show:
                        with patch.object(agent, "_focus_exam_window") as mock_focus:
                            # Test 1: cmd.exe with Kiosk Launcher title -> minimized, NO violation event
                            with patch.object(
                                agent, "_process_name", return_value="cmd.exe"
                            ):
                                with patch.object(
                                    proctor_agent.user32,
                                    "GetWindowTextW",
                                    side_effect=_set_buf(
                                        "Administrator:  UAI Lab Examinations - Secure Kiosk Launcher"
                                    ),
                                ):
                                    with patch.object(
                                        proctor_agent.user32,
                                        "GetClassNameW",
                                        side_effect=_set_buf("ConsoleWindowClass"),
                                    ):
                                        agent._check_foreground()
                                        mock_show.assert_called_with(mock_hwnd, 6)
                                        assert mock_focus.called
                                        assert not any(
                                            e["event_type"] == "FOREGROUND_APP_CHANGED"
                                            for e in agent.events
                                        )

                            agent.events.clear()
                            mock_show.reset_mock()
                            mock_focus.reset_mock()

                            # Test 2: ApplicationFrameHost.exe (Settings) -> minimized, NO violation event
                            with patch.object(
                                agent,
                                "_process_name",
                                return_value="applicationframehost.exe",
                            ):
                                with patch.object(
                                    proctor_agent.user32,
                                    "GetWindowTextW",
                                    side_effect=_set_buf("Settings"),
                                ):
                                    with patch.object(
                                        proctor_agent.user32,
                                        "GetClassNameW",
                                        side_effect=_set_buf("ApplicationFrameWindow"),
                                    ):
                                        agent._check_foreground()
                                        mock_show.assert_called_with(mock_hwnd, 6)
                                        assert mock_focus.called
                                        assert not any(
                                            e["event_type"] == "FOREGROUND_APP_CHANGED"
                                            for e in agent.events
                                        )


def test_phone_screen_sharing_and_continuous_respawn_killing():
    """Verify phone screen sharing, wireless display, CRD, and mirroring apps are blacklisted
    and repeatedly killed every watchdog scan if relaunched during the exam."""
    phone_share_bins = [
        "remoting_host.exe",
        "remoting_desktop.exe",
        "chrome_remote_desktop_host.exe",
        "spacedesk.exe",
        "spacedeskservice.exe",
        "airdroidcast.exe",
        "apowermirror.exe",
        "letsview.exe",
        "mirroring360.exe",
        "scrcpy.exe",
        "vysor.exe",
        "deskreen.exe",
        "duetdisplay.exe",
        "superdisplay.exe",
        "airserver.exe",
        "reflector.exe",
        "lonelyscreen.exe",
        "connectapp.exe",
        "miracastviewmodel.exe",
        "phoneexperiencehost.exe",
        "kdeconnectd.exe",
        "rustdesk.exe",
        "parsec.exe",
        "todesk.exe",
        "sunloginclient.exe",
        "awesun.exe",
    ]
    for bin_name in phone_share_bins:
        assert is_blacklisted_process(bin_name), f"Failed to blacklist {bin_name}"

    for title in (
        "Chrome Remote Desktop - My PC",
        "AirDroid Cast",
        "ApowerMirror",
        "LetsView",
        "spacedesk DISPLAY",
        "Wireless Display",
    ):
        assert any(k in title.lower() for k in BLACKLIST_WINDOW_TITLES), (
            f"Missing window title coverage for {title}"
        )

    # Simulate Chrome Remote Desktop and AirDroid Cast repeatedly respawning across 3 cycles
    wd = Watchdog.__new__(Watchdog)
    wd._is_sanitized = True
    wd._svc_stop_times = {}
    wd.events = []
    wd.report = lambda *a, **kw: None

    killed_pids = []
    stopped_service_batches = []

    def fake_snapshot():
        return [
            (101, 4, "remoting_host.exe"),
            (202, 1, "airdroidcast.exe"),
        ]

    with patch.object(wd, "_process_snapshot", side_effect=fake_snapshot), patch.object(
        wd,
        "_kill_tree",
        side_effect=lambda pid, procs, image_name="": killed_pids.append((pid, image_name)) or True,
    ), patch.object(
        wd,
        "_stop_remote_services",
        side_effect=lambda names=None: stopped_service_batches.append(set(names or ())),
    ), patch.object(proctor_agent, "kill_task_manager"):
        wd._scan_processes()
        wd._scan_processes()
        wd._scan_processes()

    # Must kill both processes in EVERY single cycle (3 cycles x 2 PIDs = 6 kills)
    assert len(killed_pids) == 6
    assert stopped_service_batches == [
        {"remoting_host.exe", "airdroidcast.exe"},
        {"remoting_host.exe", "airdroidcast.exe"},
        {"remoting_host.exe", "airdroidcast.exe"},
    ]


def test_setup_gpu_docker_bat_structure():
    """Verify one-click GPU Docker setup script checks GPU, winget Docker install, .env, firewall, and compose GPU."""
    gpu_setup = (PROJECT_ROOT / "SETUP_GPU_DOCKER.bat").read_text(encoding="utf-8")
    assert "nvidia-smi" in gpu_setup
    assert "winget install -e --id Docker.DockerDesktop" in gpu_setup
    assert ".env.example" in gpu_setup
    assert "HOST_PORT" in gpu_setup
    assert "netsh advfirewall firewall add rule" in gpu_setup
    assert "docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d --build" in gpu_setup


def test_windows_vcam_idle_vs_active_background_helpers_speech_cancel_and_camera_bat():
    """Verify idle virtual camera +0 vs active +5, msedgewebview2/omapsvcbroker noise suppression, sequential speech cancel, and LAN camera flags."""
    from unittest.mock import patch
    import proctor_agent

    Watchdog = proctor_agent.Watchdog
    src = (PROJECT_ROOT / "client_agent" / "proctor_agent.py").read_text(encoding="utf-8")
    assert "omapsvcbroker.exe" in src
    assert "VIRTUAL_CAMERA_DRIVER_REGISTERED" in src

    # 1. Windows sequential speech cancellation purges matching issue_key from queue
    with proctor_agent._speech_cond:
        proctor_agent._speech_queue.clear()
        proctor_agent._speech_queue.append(("Warning focus 1", "focus", 0))
        proctor_agent._speech_queue.append(("Your exam is locked.", "lock", 0))
    proctor_agent.cancel_speech("focus")
    with proctor_agent._speech_cond:
        queued = list(proctor_agent._speech_queue)
        proctor_agent._speech_queue.clear()
    assert len(queued) == 1 and queued[0][1] == "lock"

    # 2. Invisible AppContainer/OEM helpers (msedgewebview2.exe / asusappservice.exe) that fail kill do not count +3 strike
    wd = Watchdog.__new__(Watchdog)
    wd._is_sanitized = True
    wd._svc_stop_times = {}
    reported = []
    wd.report = lambda et, detail, **kw: reported.append((et, detail, kw))

    with patch.object(
        wd,
        "_process_snapshot",
        return_value=[(501, 4, "msedgewebview2.exe"), (502, 4, "asusappservice.exe")],
    ), patch.object(
        wd, "_visible_window_pids", return_value={9999}
    ), patch.object(
        wd, "_kill_tree", return_value=False
    ), patch.object(proctor_agent, "kill_task_manager"):
        wd._scan_processes()
    assert reported == []
    assert wd._is_sanitized is True

    # Visible msedgewebview2.exe is still targeted and reported when kill succeeds or fails
    with patch.object(
        wd,
        "_process_snapshot",
        return_value=[(501, 4, "msedgewebview2.exe")],
    ), patch.object(
        wd, "_visible_window_pids", return_value={501}
    ), patch.object(
        wd, "_kill_tree", return_value=True
    ), patch.object(proctor_agent, "kill_task_manager"):
        wd._scan_processes()
    assert any(r[0] == "BLACKLISTED_PROCESS_KILLED" for r in reported)

    # 3. Chrome/Edge camera policies & flags in launch_exam_kiosk.bat
    bat = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_text(encoding="utf-8")
    assert "VideoCaptureAllowed" in bat
    assert "AudioCaptureAllowed" in bat
    assert '--unsafely-treat-insecure-origin-as-secure="!SERVER_ORIGIN!"' in bat
    assert "--use-fake-ui-for-media-stream" in bat

    # 4. Backend EVENT_RULES includes VIRTUAL_CAMERA_DRIVER_REGISTERED at 0 pts & AUTO_LOCKED preserved when inactive
    from backend import exam_service

    assert exam_service.EVENT_RULES["VIRTUAL_CAMERA_DRIVER_REGISTERED"] == (
        "INFO",
        0,
        "Idle virtual camera driver registered",
    )
    es_src = (PROJECT_ROOT / "backend" / "exam_service.py").read_text(encoding="utf-8")
    assert '"AUTO_LOCKED"' in es_src and "_preserve_when_inactive" in es_src


def test_victus_primary_overlap_guard_msi_cleanup_paste_lock_and_faculty_timer_freeze():
    """Verify HP Victus primary-monitor blanker guard, MSI helpers, UltraViewer service stop, preclean gate, Ctrl+V/Win+V block, Ctrl+C preservation, and faculty timer freeze."""
    from datetime import datetime, timedelta, timezone
    from backend import exam_service

    # 1. Faculty/Candidate timer freezes on SUBMITTED or COMPLETED slot
    svc = exam_service.ExamService.__new__(exam_service.ExamService)
    started_at = (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat()
    submitted_at = (datetime.now(timezone.utc) - timedelta(hours=1, minutes=30)).isoformat()
    slot_active = {"status": "LAUNCHED", "duration_mins": 180}
    cand_done = {"status": "SUBMITTED", "start_time": started_at, "submitted_at": submitted_at, "paused_total_secs": 0, "extra_mins": 0}
    t_done = svc.timing(slot_active, cand_done)
    assert t_done["stopped"] is True
    assert 1790 <= t_done["elapsed_seconds"] <= 1810
    assert 8990 <= t_done["remaining_seconds"] <= 9010

    slot_off = {"status": "COMPLETED", "duration_mins": 180, "completed_at": submitted_at}
    cand_active_when_closed = {"status": "ACTIVE", "start_time": started_at, "paused_total_secs": 0, "extra_mins": 0}
    t_slot_off = svc.timing(slot_off, cand_active_when_closed)
    assert t_slot_off["stopped"] is True
    assert 1790 <= t_slot_off["elapsed_seconds"] <= 1810

    drawer = (PROJECT_ROOT / "frontend" / "src" / "components" / "Faculty" / "CandidateDrawer.jsx").read_text(encoding="utf-8")
    mon = (PROJECT_ROOT / "frontend" / "src" / "components" / "Faculty" / "pages" / "slot" / "MonitorTab.jsx").read_text(encoding="utf-8")
    assert "timing?.stopped" in drawer and "isExamConcluded || !!timing.stopped" in drawer
    assert "if (['COMPLETED', 'ARCHIVED', 'DELETED'].includes(slot?.status)) return undefined;" in mon

    # 2. Ctrl+V / Win+V / Cmd+V disabled everywhere while Ctrl+C remains enabled for infinite loops
    win_agent = (PROJECT_ROOT / "client_agent" / "proctor_agent.py").read_text(encoding="utf-8")
    hooks_js = (PROJECT_ROOT / "frontend" / "src" / "hooks" / "useProctoring.js").read_text(encoding="utf-8")
    stu_view = (PROJECT_ROOT / "frontend" / "src" / "components" / "Student" / "StudentView.jsx").read_text(encoding="utf-8")
    assert 'Ctrl+V paste blocked (OS)' in win_agent
    assert '(mod(e) && k === \'v\')' in hooks_js
    assert 'internalClip' not in hooks_js
    assert 'Pasting (Ctrl+V / Win+V) is disabled during the exam.' in stu_view

    # 3. HP Victus hybrid-GPU blanker overlap protection & MSI / UltraViewer / preclean handling
    assert "overlaps_primary" in win_agent
    assert "slidetoshutdown.exe" in win_agent
    assert "copilot_setup.exe" in win_agent
    assert "UltraViewerService" in win_agent and "ASUSAppService" in win_agent
    assert "--preclean" in win_agent
    bat = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_text(encoding="utf-8")
    assert "--preclean" in bat
    assert "--disable-gpu-compositing" in bat and "CalculateNativeWinOcclusion" in bat


def test_lab_desktop_keep_files_preservation_and_obsolete_bat_cleanup():
    """Verify persistent lab-mode flags in Windows bat scripts and removal of obsolete bats."""
    assert not (PROJECT_ROOT / "START_WITH_GPU.bat").exists()
    assert not (PROJECT_ROOT / "configure_student_firewall.bat").exists()

    launch_bat = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_text(encoding="utf-8")
    restore_bat = (PROJECT_ROOT / "RESTORE_STUDENT_LAPTOP.bat").read_text(encoding="utf-8")

    for token in ("KEEP_LAB_FILES.flag", "--keep-files", "UAI_KEEP_LAB_FILES", "KEEP_LAB_FILES"):
        assert token in launch_bat, f"Missing {token} in launch_exam_kiosk.bat"
        assert token in restore_bat, f"Missing {token} in RESTORE_STUDENT_LAPTOP.bat"

    # Non-lab BYOD self-cleanup must still be present
    assert 'if "%PRESERVE_INSTALLER%"=="1" goto :preserve_end' in launch_bat
    assert 'if "%KEEP_LAB_FILES%"=="1" goto :preserve_end' in launch_bat
    assert 'if exist "%~dp0KEEP_LAB_FILES.flag" goto :preserve_end' in launch_bat
    assert 'if not "%KEEP_LAB_FILES%"=="1" if not exist "%~dp0KEEP_LAB_FILES.flag"' in restore_bat


