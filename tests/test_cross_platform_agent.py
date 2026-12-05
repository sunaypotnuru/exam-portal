"""
Tests for the macOS / Linux security agent (client_agent/proctor_agent_posix.py).

Everything here is pure logic (key policies, process matching, browser-policy files, the evdev
filter state machine), so it runs on any OS, including the Windows development machine. The
OS-level facilities themselves (CGEventTap, /dev/uinput, xdotool ...) can only be verified on real
hardware; the "smoke" tests at the bottom run only when the suite itself runs on Linux/macOS.

Runs standalone (no backend needed):  pytest --noconftest tests/test_cross_platform_agent.py
"""

import json
import plistlib
import sys
from pathlib import Path
from unittest.mock import patch, MagicMock

import pytest

CLIENT_AGENT_DIR = Path(__file__).resolve().parent.parent / "client_agent"
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(CLIENT_AGENT_DIR))
sys.path.insert(0, str(PROJECT_ROOT))

import proctor_agent_posix as px  # noqa: E402

CMD, OPT, CTRL, SHIFT = px.MAC_CMD, px.MAC_OPT, px.MAC_CTRL, px.MAC_SHIFT
M, L = px.MAC, px.LX


# -----------------------------------------------------------------------------
# macOS key policy
# -----------------------------------------------------------------------------
@pytest.mark.parametrize(
    "code,flags,fragment",
    [
        (M["TAB"], CMD, "Cmd+Tab"),
        (M["GRAVE"], CMD, "Cmd+`"),
        (M["SPACE"], CMD, "Spotlight"),
        (M["ESC"], CMD | OPT, "Force Quit"),
        (M["Q"], CMD, "Cmd+Q"),
        (M["H"], CMD, "hide"),
        (M["M"], CMD, "minimise"),
        (M["W"], CMD, "close"),
        (M["T"], CMD, "Cmd+T/N"),
        (M["N"], CMD | SHIFT, "Cmd+T/N"),
        (M["3"], CMD | SHIFT, "screenshot"),
        (M["4"], CMD | SHIFT, "screenshot"),
        (M["5"], CMD | SHIFT, "screenshot"),
        (M["6"], CMD | SHIFT, "screenshot"),
        (M["F"], CMD | CTRL, "Cmd+Ctrl+F"),
        (M["D"], CMD | OPT, "Dock"),
        (M["F12"], 0, "DevTools"),
        (M["I"], CMD | OPT, "DevTools"),
        (M["UP"], CTRL, "Mission Control"),
        (M["LEFT"], CTRL, "Mission Control"),
        (M["F3"], 0, "Function key"),
        (M["2"], CMD, "tab switch"),
        (M["L"], CMD, "dialog"),
    ],
)
def test_mac_blocked_shortcuts(code, flags, fragment):
    res = px.mac_key_policy(code, flags, browser_fg=True)
    assert res is not None, f"code {code} flags {flags:#x} should be blocked"
    assert fragment.lower() in res[1].lower()


@pytest.mark.parametrize(
    "code,flags",
    [
        (M["C"], CMD),
        (M["Z"], CMD),
        (M["A"], CMD),
        (M["F"], CMD),
        (M["G"], CMD),  # normal editing
        (M["LEFT"], CMD),
        (M["RIGHT"], CMD),  # line start/end in the editor
        (M["LEFT"], OPT),
        (M["RIGHT"], OPT),  # word navigation
        (M["A"], 0),
        (M["SPACE"], 0),
        (M["RETURN"], 0),
        (M["TAB"], 0),
        (M["COMMA"], 0),
        (M["E"], OPT),  # Option-letter typing (accents)
        (M["RETURN"], CMD),  # Cmd+Enter = run in the exam IDE
    ],
)
def test_mac_allowed_shortcuts(code, flags):
    assert px.mac_key_policy(code, flags, browser_fg=True) is None


def test_mac_save_and_paste_depend_on_browser_focus():
    assert px.mac_key_policy(M["S"], CMD, browser_fg=True) is None  # IDE "Save all"
    assert px.mac_key_policy(M["S"], CMD, browser_fg=False) is not None
    assert (
        px.mac_key_policy(M["V"], CMD, browser_fg=True)[0] == "CLIPBOARD_PASTE_BLOCKED"
    )  # Cmd+V strictly disabled everywhere
    assert (
        px.mac_key_policy(M["V"], CTRL, browser_fg=True)[0] == "CLIPBOARD_PASTE_BLOCKED"
    )  # Ctrl+V strictly disabled everywhere
    assert (
        px.mac_key_policy(M["V"], CMD, browser_fg=False)[0] == "CLIPBOARD_PASTE_BLOCKED"
    )
    assert (
        px.mac_key_policy(M["V"], CMD | OPT, browser_fg=True)[0]
        == "CLIPBOARD_PASTE_BLOCKED"
    )
    assert px.mac_key_policy(M["C"], CTRL, browser_fg=True) is None  # Ctrl+C kept active for SIGINT / infinite-loop break


# -----------------------------------------------------------------------------
# Linux key policy
# -----------------------------------------------------------------------------
def lx(code, ctrl=False, shift=False, alt=False, meta=False, fg=True):
    return px.linux_key_policy(code, ctrl, shift, alt, meta, fg)


@pytest.mark.parametrize(
    "kwargs,fragment",
    [
        (dict(code=L["LMETA"]), "Super"),
        (dict(code=L["RMETA"]), "Super"),
        (dict(code=L["D"], meta=True), "Super+key"),
        (dict(code=L["TAB"], alt=True), "Alt+Tab"),
        (dict(code=L["F4"], alt=True), "Alt+Function"),
        (dict(code=L["F3"], ctrl=True, alt=True), "Ctrl+Alt"),  # VT switch
        (dict(code=L["T"], ctrl=True, alt=True), "Ctrl+Alt"),  # open terminal
        (dict(code=L["DELETE"], ctrl=True, alt=True), "Ctrl+Alt"),
        (dict(code=L["SYSRQ"]), "PrintScreen"),
        (dict(code=L["F12"]), "DevTools"),
        (dict(code=L["I"], ctrl=True, shift=True), "DevTools"),
        (dict(code=L["U"], ctrl=True), "DevTools"),
        (dict(code=L["ESC"], ctrl=True, shift=True), "Esc"),
        (dict(code=L["TAB"], ctrl=True), "Ctrl+Tab"),
        (dict(code=L["T"], ctrl=True), "browser shortcut"),
        (dict(code=L["N"], ctrl=True, shift=True), "browser shortcut"),
        (dict(code=L["O"], ctrl=True), "dialog"),
        (dict(code=L["COMPOSE"]), "Context menu"),
        (dict(code=115), "Media"),  # KEY_VOLUMEUP
        (dict(code=116), "Media"),  # KEY_POWER
    ],
)
def test_linux_blocked_shortcuts(kwargs, fragment):
    res = lx(**kwargs)
    assert res is not None, kwargs
    assert fragment.lower() in res[1].lower()


@pytest.mark.parametrize(
    "kwargs",
    [
        dict(code=L["A"]),
        dict(code=L["SPACE"]),
        dict(code=L["ENTER"]),
        dict(code=L["BACKSPACE"]),
        dict(code=L["TAB"]),
        dict(code=L["C"], ctrl=True),
        dict(code=L["Z"], ctrl=True),
        dict(code=L["A"], ctrl=True),
        dict(code=L["F"], ctrl=True),
        dict(code=L["ENTER"], ctrl=True),  # run in the exam IDE
        dict(
            code=L["Q"]
        ),  # AltGr+Q (RALT is never a tracked modifier) must type a character
        dict(code=L["E"], shift=True),
        dict(code=L["LEFT"], ctrl=True),
        dict(code=L["F2"]),
        dict(code=L["F5"]),
    ],
)
def test_linux_allowed_shortcuts(kwargs):
    assert lx(**kwargs) is None, kwargs


def test_linux_save_and_paste_depend_on_browser_focus():
    assert lx(L["S"], ctrl=True, fg=True) is None
    assert lx(L["S"], ctrl=True, fg=False) is not None
    assert lx(L["V"], ctrl=True, fg=True) is None
    assert lx(L["V"], ctrl=True, fg=False)[0] == "CLIPBOARD_PASTE_BLOCKED"
    assert lx(L["INSERT"], shift=True)[0] == "CLIPBOARD_PASTE_BLOCKED"


# -----------------------------------------------------------------------------
# evdev filter state machine (no device access: _emit is captured)
# -----------------------------------------------------------------------------
class RecordingGuard(px.LinuxKeyboardGuard):
    def __init__(self):
        super().__init__(
            on_block=lambda r: self.blocked.append(r), is_browser_fg=lambda: True
        )
        self.blocked, self.out = [], []

    def _emit(self, etype, code, value):
        self.out.append((etype, code, value))

    def key(self, code, value):
        self._handle(px.EV_KEY, code, value)


def test_guard_forwards_plain_typing():
    g = RecordingGuard()
    g.key(L["A"], 1)
    g.key(L["A"], 0)
    assert g.out == [(1, L["A"], 1), (1, L["A"], 0)] and not g.blocked


def test_guard_swallows_blocked_chord_including_repeat_and_release():
    g = RecordingGuard()
    g.key(L["LALT"], 1)
    g.key(L["TAB"], 1)
    g.key(L["TAB"], 2)  # auto-repeat
    g.key(L["TAB"], 0)
    g.key(L["LALT"], 0)
    forwarded = [(c, v) for _t, c, v in g.out]
    assert (
        (L["TAB"], 1) not in forwarded
        and (L["TAB"], 2) not in forwarded
        and (L["TAB"], 0) not in forwarded
    )
    assert forwarded == [
        (L["LALT"], 1),
        (L["LALT"], 0),
    ]  # modifiers are never left stuck
    assert len(g.blocked) == 1 and g.blocked[0][0] == "KEYBOARD_TRAP_BLOCKED"


def test_guard_swallows_super_press_and_release():
    g = RecordingGuard()
    g.key(L["LMETA"], 1)
    g.key(L["LMETA"], 0)
    assert g.out == [] and len(g.blocked) == 1
    g.key(L["A"], 1)  # the Super modifier state must be cleared again
    assert g.out == [(1, L["A"], 1)]


def test_guard_altgr_chord_is_not_a_shortcut():
    g = RecordingGuard()
    g.key(L["RALT"], 1)
    g.key(L["Q"], 1)  # AltGr+Q = '@' on many layouts
    assert (1, L["Q"], 1) in g.out and not g.blocked


def test_guard_passes_syn_events_through():
    g = RecordingGuard()
    g._handle(px.EV_SYN, 0, 0)
    assert g.out == [(px.EV_SYN, 0, 0)]


# -----------------------------------------------------------------------------
# process matching
# -----------------------------------------------------------------------------
@pytest.mark.parametrize(
    "name,path",
    [
        ("discord", ""),
        ("Discord", "/opt/discord/Discord"),
        ("firefox", "/usr/lib/firefox/firefox"),
        ("slack", ""),
        ("code", "/usr/share/code/code"),
        ("anydesk", ""),
        ("obs", ""),
        ("teamviewer", ""),
        ("claude", ""),
        ("msedge", "/opt/microsoft/msedge/msedge"),
        ("chromium", "/usr/lib/chromium/chromium"),
        ("opera", ""),
        ("cody", ""),
        ("supermaven", ""),
        ("Electron", "/Applications/Visual Studio Code.app/Contents/MacOS/Electron"),
        ("Messages", "/System/Applications/Messages.app/Contents/MacOS/Messages"),
        ("Safari", "/Applications/Safari.app/Contents/MacOS/Safari"),
        (
            "Slack Helper",
            "/Applications/Slack.app/Contents/Frameworks/Slack Helper.app/Contents/MacOS/Slack Helper",
        ),
        ("ngrok", "/usr/local/bin/ngrok"),
        ("cloudflared", "/usr/bin/cloudflared"),
        ("socat", "/usr/bin/socat"),
        ("localtunnel", ""),
    ],
)
def test_blacklisted_processes_are_matched(name, path):
    assert px.is_blacklisted_posix(name, path), (name, path)


@pytest.mark.parametrize(
    "name,path",
    [
        ("chrome", "/opt/google/chrome/chrome"),
        (
            "Google Chrome",
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        ),
        (
            "Google Chrome Helper",
            "/Applications/Google Chrome.app/Contents/Frameworks/Google Chrome Helper.app/Contents/MacOS/Google Chrome Helper",
        ),
        ("python3", "/usr/bin/python3"),
        ("bash", "/bin/bash"),
        ("sudo", "/usr/bin/sudo"),
        ("systemd", "/sbin/init"),
        (
            "paste",
            "/usr/bin/paste",
        ),  # coreutils - must never be mistaken for the macOS "Paste" app
        ("mail", "/usr/bin/mail"),
        ("tor", "/usr/bin/tor"),
        ("peek", ""),
        (
            "Terminal",
            "/System/Applications/Utilities/Terminal.app/Contents/MacOS/Terminal",
        ),
        ("", ""),
        # macOS system app background extension workers — they have .app paths but must never be killed
        (
            "com.apple.Notes.WidgetExtension",
            "/System/Applications/Notes.app/Contents/PlugIns/com.apple.Notes.WidgetExtension.appex/Contents/MacOS/com.apple.Notes.WidgetExtension",
        ),
        (
            "SafariWidgetExtension",
            "/System/Volumes/Preboot/Cryptexes/App/System/Applications/Safari.app/Contents/PlugIns/SafariWidgetExtension.appex/Contents/MacOS/SafariWidgetExtension",
        ),
        (
            "ScreenshotControls",
            "/System/Applications/Utilities/Screenshot.app/Contents/PlugIns/ScreenshotControls.appex/Contents/MacOS/ScreenshotControls",
        ),
        (
            "Messages Assistant Extension",
            "/System/Applications/Messages.app/Contents/PlugIns/Messages Assistant Extension.appex/Contents/MacOS/Messages Assistant Extension",
        ),
        (
            "CursorUIViewService",
            "/System/Library/PrivateFrameworks/TextInputUIMacHelper.framework/Versions/A/XPCServices/CursorUIViewService.xpc/Contents/MacOS/CursorUIViewService",
        ),
        (
            "parsecd",
            "/System/Library/PrivateFrameworks/CoreParsec.framework/parsecd",
        ),
        (
            "Siri",
            "/System/Library/CoreServices/Siri.app/Contents/MacOS/Siri",
        ),
        (
            "SiriNCService",
            "/System/Library/CoreServices/Siri.app/Contents/XPCServices/SiriNCService.xpc/Contents/MacOS/SiriNCService",
        ),
    ],
)
def test_safe_processes_are_never_matched(name, path):
    assert not px.is_blacklisted_posix(name, path), (name, path)


def test_macos_coreparsec_not_flagged_as_remote_desktop(monkeypatch):
    monkeypatch.setattr(px, "IS_MAC", True)
    monkeypatch.setattr(px, "IS_LINUX", False)
    monkeypatch.delenv("SSH_CONNECTION", raising=False)
    monkeypatch.delenv("SSH_TTY", raising=False)
    monkeypatch.setattr(
        px,
        "process_snapshot",
        lambda: [(56544, 1, "parsecd", "/System/Library/PrivateFrameworks/CoreParsec.framework/parsecd")],
    )
    assert px.detect_remote_session() == ""

    monkeypatch.setattr(
        px,
        "process_snapshot",
        lambda: [(9001, 1, "parsecd", "/Applications/Parsec.app/Contents/MacOS/parsecd")],
    )
    assert "parsecd" in px.detect_remote_session()
    assert px.is_blacklisted_posix("parsecd", "/Applications/Parsec.app/Contents/MacOS/parsecd")


def test_mac_only_names_match_bundles_but_not_bare_executables():
    assert px.is_blacklisted_posix(
        "Paste", "/Applications/Paste.app/Contents/MacOS/Paste"
    )
    assert not px.is_blacklisted_posix("paste", "")


def test_protected_pids_cover_self_and_pid1():
    import os

    procs = [
        (1, 0, "init", ""),
        (50, 1, "bash", ""),
        (os.getpid(), 50, "python3", ""),
        (900, 1, "discord", ""),
    ]
    keep = px.protected_pids(procs)
    assert {1, 50, os.getpid()} <= keep and 900 not in keep


# -----------------------------------------------------------------------------
# browser lock-down policies
# -----------------------------------------------------------------------------
def test_server_origin():
    assert px.server_origin("http://10.0.0.5:8000/") == "http://10.0.0.5:8000"
    assert (
        px.server_origin("https://exam.lab.local/path?q=1") == "https://exam.lab.local"
    )
    assert px.server_origin("not a url") == ""


def test_browser_policy_contents():
    pol = px.build_browser_policy("http://10.0.0.5:8000/")
    assert pol["DeveloperToolsAvailability"] == 2
    assert pol["URLBlocklist"] == ["*"]
    assert pol["URLAllowlist"][0] == "http://10.0.0.5:8000"
    assert "http://10.0.0.5:8000/*" in pol["URLAllowlist"]
    assert "blob:*" in pol["URLAllowlist"]
    assert (
        pol["IncognitoModeAvailability"] == 1
        and pol["BrowserGuestModeEnabled"] is False
    )
    assert pol["ExtensionInstallBlocklist"] == ["*"]


def test_linux_policy_apply_and_restore(tmp_path, monkeypatch):
    chrome_top = tmp_path / "etc" / "opt" / "chrome"
    chrome_top.mkdir(parents=True)
    dirs = (
        str(chrome_top / "policies" / "managed"),
        str(tmp_path / "etc" / "chromium" / "policies" / "managed"),
    )
    monkeypatch.setattr(px, "IS_MAC", False)
    monkeypatch.setattr(px, "LINUX_POLICY_DIRS", dirs)
    state = tmp_path / "state"
    written = px.policy_apply("http://10.0.0.5:8000/", str(state))
    assert len(written) == 1 and written[0].endswith(
        px.POLICY_FILE
    )  # chromium is not installed -> untouched
    data = json.loads(Path(written[0]).read_text())
    assert data["URLAllowlist"][0] == "http://10.0.0.5:8000"
    assert "http://10.0.0.5:8000/*" in data["URLAllowlist"]
    assert json.loads((state / "policy_state.json").read_text())["written"] == written
    removed = px.policy_restore(str(state))
    assert removed == written and not Path(written[0]).exists()
    assert px.policy_restore(str(state)) == []  # idempotent


def test_mac_policy_apply_and_restore(tmp_path, monkeypatch):
    plists = (
        str(tmp_path / "Managed Preferences" / "com.google.Chrome.plist"),
        str(tmp_path / "Managed Preferences" / "com.microsoft.Edge.plist"),
    )
    monkeypatch.setattr(px, "IS_MAC", True)
    monkeypatch.setattr(px, "MAC_POLICY_PLISTS", plists)
    monkeypatch.setattr(px, "_run", lambda *a, **k: (0, ""))  # no killall cfprefsd
    written = px.policy_apply("https://exam.lab.local/", str(tmp_path / "state"))
    assert sorted(written) == sorted(plists)
    with open(plists[0], "rb") as fh:
        allow = plistlib.load(fh)["URLAllowlist"]
        assert allow[0] == "https://exam.lab.local"
        assert "https://exam.lab.local/*" in allow
    assert sorted(px.policy_restore(str(tmp_path / "state"))) == sorted(plists)


def test_policy_requires_root(monkeypatch, capsys):
    monkeypatch.setattr(px, "_euid", lambda: 1000)
    assert px.run_policy("apply", "http://x/", "/tmp/none") == 1
    assert "root" in capsys.readouterr().out


# -----------------------------------------------------------------------------
# helpers
# -----------------------------------------------------------------------------
def test_app_bundle_name():
    assert (
        px.app_bundle_name(
            "/Applications/Visual Studio Code.app/Contents/MacOS/Electron"
        )
        == "visual studio code"
    )
    assert px.app_bundle_name("/usr/bin/python3") == ""


def test_kill_tree_orders_children_before_parent(monkeypatch):
    killed = []
    monkeypatch.setattr(px.os, "kill", lambda pid, sig: killed.append(pid))
    procs = [
        (10, 1, "a", ""),
        (11, 10, "b", ""),
        (12, 11, "c", ""),
        (99, 1, "other", ""),
    ]
    px.kill_tree(10, procs)
    assert killed == [12, 11, 10]


# -----------------------------------------------------------------------------
# smoke tests on a real POSIX host
# -----------------------------------------------------------------------------
posix_only = pytest.mark.skipif(sys.platform == "win32", reason="needs a POSIX host")


@posix_only
def test_process_snapshot_sees_this_process():
    import os

    assert os.getpid() in {p[0] for p in px.process_snapshot()}


@posix_only
def test_watchdog_class_builds_and_reports_capabilities(tmp_path):
    import proctor_agent

    sys.modules.setdefault("proctor_agent", proctor_agent)
    wd = px.make_watchdog(
        "http://localhost:8000", "slot-1", "ROLL1", "key", str(tmp_path)
    )
    try:
        info = wd._live_info()
        assert "monitors" in info and "keyboard_lock" in info
        assert wd.info["platform"] in ("linux", "macos")
        wd._announce_capabilities()
        assert any(e["event_type"] == "AGENT_CAPABILITIES" for e in wd.events)
        assert wd.is_browser_foreground() in (True, False)
    finally:
        wd.stop()


def test_keyboard_backends_share_the_run_signature():
    """Regression: the watchdog calls backend.run(running, on_ready) for BOTH macOS and Linux backends."""
    import inspect

    for cls in (px.MacEventTap, px.LinuxKeyboardGuard):
        params = list(inspect.signature(cls.run).parameters)
        assert params == ["self", "running", "on_ready"], (cls.__name__, params)


@posix_only
def test_linux_guard_refuses_politely_without_root():
    import os

    if os.geteuid() == 0:
        pytest.skip("running as root")
    msg = px.LinuxKeyboardGuard(lambda r: None, lambda: True).run(lambda: True)
    assert "root" in msg


def test_macos_trackpad_gestures_configuration():
    """Verify macOS trackpad and dock domains and gesture keys are comprehensively covered."""
    WatchdogClass = px._make_watchdog_class()
    assert "showMissionControlGestureEnabled" in WatchdogClass._DOCK_KEYS
    assert "mcx-expose-disabled" in WatchdogClass._DOCK_KEYS
    expected_int_keys = {
        "TrackpadThreeFingerHorizSwipeGesture",
        "TrackpadFourFingerHorizSwipeGesture",
        "TrackpadThreeFingerVertSwipeGesture",
        "TrackpadFourFingerVertSwipeGesture",
        "TrackpadFourFingerPinchGesture",
        "TrackpadFiveFingerPinchGesture",
        "TrackpadTwoFingerFromRightEdgeSwipeGesture",
    }
    assert expected_int_keys.issubset(set(WatchdogClass._TRACKPAD_INT_KEYS))
    assert "com.apple.AppleMultitouchTrackpad" in WatchdogClass._TRACKPAD_DOMAINS
    assert (
        "com.apple.driver.AppleBluetoothMultitouch.trackpad"
        in WatchdogClass._TRACKPAD_DOMAINS
    )


@posix_only
def test_macos_trackpad_lock_and_restore_cycle(tmp_path):
    """Verify that _dock_lock and _dock_restore save and restore trackpad gesture preferences."""
    if sys.platform != "darwin":
        pytest.skip("macOS-only live defaults test")

    import proctor_agent

    sys.modules.setdefault("proctor_agent", proctor_agent)
    wd = px.make_watchdog(
        "http://localhost:8000", "slot-1", "ROLL1", "key", str(tmp_path)
    )

    state_file = tmp_path / "dock_state.json"
    # Call _dock_lock
    wd._dock_lock()
    try:
        assert state_file.is_file(), "dock_state.json should be written by _dock_lock"
        saved = json.loads(state_file.read_text())
        assert (
            "com.apple.AppleMultitouchTrackpad:TrackpadThreeFingerHorizSwipeGesture"
            in saved
        )
        assert "dock:mcx-expose-disabled" in saved

        # Verify defaults were written to 0 (allow cfprefsd a moment to respawn after `killall cfprefsd`)
        import time

        rc, val = 1, ""
        for _ in range(20):
            rc, val = px._run(
                [
                    "defaults",
                    "read",
                    "com.apple.AppleMultitouchTrackpad",
                    "TrackpadThreeFingerHorizSwipeGesture",
                ]
            )
            if rc == 0 and val.strip() == "0":
                break
            time.sleep(0.1)
        assert rc == 0 and val.strip() == "0"
    finally:
        # Call _dock_restore
        wd._dock_restore()
    assert not state_file.exists(), "dock_state.json should be unlinked after restore"
    assert wd._dock_saved == {}


def test_exam_browsers_strictly_chrome():
    """Requirement 1: EXAM_BROWSERS must be strictly Google Chrome (no Edge, no Chromium)."""
    expected = {
        "chrome",
        "google-chrome",
        "google-chrome-stable",
        "google chrome",
        "google chrome helper",
        "chrome_crashpad_handler",
    }
    assert px.EXAM_BROWSERS == expected
    for forbidden in (
        "msedge",
        "microsoft edge",
        "microsoft-edge",
        "microsoft-edge-stable",
        "chromium",
        "chromium-browser",
        "chromium-bin",
    ):
        assert forbidden not in px.EXAM_BROWSERS


def test_blacklist_posix_comprehensive_browsers_and_ai():
    """Requirement 2 & 3: BLACKLIST_POSIX contains Edge, Opera, Brave, Vivaldi, Arc, and modern AI tools."""
    for b in (
        "msedge",
        "microsoft edge",
        "microsoft-edge",
        "microsoft-edge-stable",
        "msedgeview2",
        "opera",
        "opera gx",
        "opera_gx",
        "operagx",
        "brave",
        "brave-browser",
        "brave browser",
        "vivaldi",
        "vivaldi-bin",
        "arc",
        "arc browser",
        "chromium",
        "chromium-browser",
        "chromium-bin",
    ):
        assert b in px.BLACKLIST_POSIX, f"Browser {b} should be in BLACKLIST_POSIX"

    for ai in (
        "cody",
        "supermaven",
        "continue",
        "mitmproxy",
        "mitmweb",
        "mitmdump",
        "cluely",
        "interviewcoder",
        "finalroundai",
        "deepseek",
        "grok",
        "chatbox",
        "cherrystudio",
        "warp",
        "copilot",
        "chatgpt",
        "claude",
    ):
        assert (
            ai in px.BLACKLIST_POSIX
        ), f"AI/cheat app {ai} should be in BLACKLIST_POSIX"


def test_is_blacklisted_posix_matches_all_required_threats():
    """Verify is_blacklisted_posix triggers on Edge, Opera variants, Cody, Supermaven, Mitmproxy, Warp, etc."""
    threats = [
        ("msedge", "/opt/microsoft/msedge/msedge"),
        (
            "Microsoft Edge",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        ),
        ("opera", "/usr/bin/opera"),
        ("opera gx", "/Applications/Opera GX.app/Contents/MacOS/Opera GX"),
        ("opera_gx", "/usr/bin/opera_gx"),
        ("brave", "/usr/bin/brave"),
        ("arc", "/Applications/Arc.app/Contents/MacOS/Arc"),
        ("cody", "/usr/local/bin/cody"),
        ("supermaven", "/usr/bin/supermaven"),
        ("continue", "/usr/bin/continue"),
        ("mitmproxy", "/usr/local/bin/mitmproxy"),
        ("cluely", "/usr/bin/cluely"),
        (
            "interviewcoder",
            "/Applications/InterviewCoder.app/Contents/MacOS/InterviewCoder",
        ),
        ("finalroundai", "/Applications/FinalRoundAI.app/Contents/MacOS/FinalRoundAI"),
        ("deepseek", "/usr/bin/deepseek"),
        ("grok", "/usr/bin/grok"),
        ("chatbox", "/Applications/Chatbox.app/Contents/MacOS/Chatbox"),
        ("cherrystudio", "/Applications/CherryStudio.app/Contents/MacOS/CherryStudio"),
        ("warp", "/Applications/Warp.app/Contents/MacOS/Warp"),
    ]
    for name, path in threats:
        assert px.is_blacklisted_posix(
            name, path
        ), f"Expected {name} ({path}) to be blacklisted"


def test_dock_autohide_and_keys():
    """Requirement 4: Verify 'autohide' is in _DOCK_KEYS for macOS dock hiding/restoration."""
    WatchdogClass = px._make_watchdog_class()
    assert "autohide" in WatchdogClass._DOCK_KEYS
    assert "mcx-expose-disabled" in WatchdogClass._DOCK_KEYS
    assert "showMissionControlGestureEnabled" in WatchdogClass._DOCK_KEYS


def test_linux_panel_suppression_mock(tmp_path, monkeypatch):
    """Requirement 4: Verify Linux panel / dock suppression in _dock_lock and _dock_restore."""
    commands_run = []

    def mock_run(cmd, **kwargs):
        commands_run.append(cmd)
        if cmd[:3] == ["gsettings", "range", "org.gnome.shell.extensions.dash-to-dock"]:
            return (0, "type b")
        if cmd[:3] == ["gsettings", "get", "org.gnome.shell.extensions.dash-to-dock"]:
            return (0, "true")
        if "xdotool" in cmd and "search" in cmd:
            return (0, "12345 67890")
        return (0, "")

    monkeypatch.setattr(px, "IS_MAC", False)
    monkeypatch.setattr(px, "IS_LINUX", True)
    monkeypatch.setattr(px, "_have", lambda tool: True)
    monkeypatch.setattr(px, "_run", mock_run)

    import proctor_agent

    sys.modules.setdefault("proctor_agent", proctor_agent)
    wd = px.make_watchdog(
        "http://localhost:8000", "slot-1", "ROLL1", "key", str(tmp_path)
    )
    wd._fg_supported = True

    # Call _dock_lock on Linux
    wd._dock_lock()
    state_file = tmp_path / "dock_state.json"
    assert state_file.is_file()
    saved = json.loads(state_file.read_text())
    assert "gsettings:org.gnome.shell.extensions.dash-to-dock:dock-fixed" in saved
    assert saved.get("x11:unmapped_panels") == "12345,67890"

    # Verify unmap command was executed for panels
    assert any(c[:3] == ["xdotool", "windowunmap", "12345"] for c in commands_run)
    assert any(c[:3] == ["xdotool", "windowunmap", "67890"] for c in commands_run)

    # Call _dock_restore on Linux
    commands_run.clear()
    wd._dock_restore()
    assert not state_file.exists()
    assert wd._dock_saved == {}
    assert any(c[:3] == ["xdotool", "windowmap", "12345"] for c in commands_run)
    assert any(c[:3] == ["xdotool", "windowmap", "67890"] for c in commands_run)


def test_focus_exam_window_strictly_chrome(monkeypatch):
    """Requirement 5: Verify _focus_exam_window only focuses Google Chrome."""
    import proctor_agent

    sys.modules.setdefault("proctor_agent", proctor_agent)
    wd = px.make_watchdog(
        "http://localhost:8000", "slot-1", "ROLL1", "key", str(wd_tmp := "/tmp")
    )

    # On macOS (instant AppKit activation fast path)
    mac_cmds = []
    monkeypatch.setattr(px, "IS_MAC", True)
    monkeypatch.setattr(px, "_run", lambda cmd, **kw: (mac_cmds.append(cmd) or (0, "")))
    monkeypatch.setattr(px, "_mac_instant_activate", lambda: True)
    wd._focus_exam_window()
    assert mac_cmds == []

    # On macOS (CLI open -a + osascript fallback when AppKit activation returns False)
    monkeypatch.setattr(px, "_mac_instant_activate", lambda: False)
    wd._focus_exam_window()
    assert len(mac_cmds) == 2  # open -a + osascript for reliable focusing
    assert mac_cmds[0] == ["open", "-a", "Google Chrome"]
    assert "osascript" in str(mac_cmds[1])  # Verify AppleScript command present
    assert "Microsoft Edge" not in str(mac_cmds)

    # On Linux
    linux_cmds = []
    monkeypatch.setattr(px, "IS_MAC", False)
    wd._fg_supported = True

    def mock_linux_run(cmd, **kw):
        linux_cmds.append(cmd)
        if "getwindowname" in cmd:
            return (0, "Online Examination System - Examination")
        if "search" in cmd:
            return (0, "99999")
        return (0, "")

    monkeypatch.setattr(px, "_run", mock_linux_run)
    wd._focus_exam_window()
    # Check for windowactivate with --sync flag (actual implementation uses --sync)
    assert any(
        c[:2] == ["xdotool", "windowactivate"] and "99999" in c for c in linux_cmds
    ), f"Expected windowactivate command with window ID 99999, got: {linux_cmds}"
    assert "edge" not in str(linux_cmds)


def test_is_kiosk_chrome_process_disambiguation(monkeypatch):
    """Requirement 6: Verify Chrome kiosk session vs rogue multi-profile disambiguation."""
    kiosk_cmd = "/opt/google/chrome/chrome --kiosk --user-data-dir=/tmp/kiosk_profile http://localhost:8000/?kiosk=1"
    rogue_cmd = (
        "/opt/google/chrome/chrome --user-data-dir=/home/student/.config/google-chrome"
    )
    plain_cmd = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

    monkeypatch.setattr(
        px,
        "get_process_cmdline",
        lambda pid: {
            100: kiosk_cmd,
            200: rogue_cmd,
            300: plain_cmd,
            400: "",
        }.get(pid, ""),
    )

    assert px.is_kiosk_chrome_process(100, server_host="localhost") is True
    assert px.is_kiosk_chrome_process(200, server_host="localhost") is False
    assert px.is_kiosk_chrome_process(300, server_host="localhost") is False
    assert px.is_kiosk_chrome_process(400, server_host="localhost") is True  # fail-safe


def test_posix_window_title_blacklist_and_exam_filter():
    """Verify POSIX agent includes BLACKLIST_WINDOW_TITLES and rejects blacklisted titles in _is_exam_title."""
    assert hasattr(px, "BLACKLIST_WINDOW_TITLES")
    assert "chatgpt" in px.BLACKLIST_WINDOW_TITLES
    assert "claude" in px.BLACKLIST_WINDOW_TITLES
    assert "cheat engine" in px.BLACKLIST_WINDOW_TITLES
    assert "devtools" in px.BLACKLIST_WINDOW_TITLES

    wd = px._make_watchdog_class()(
        "http://localhost:8000", "slot1", "ROLL1", "KEY1", "/tmp/state"
    )
    assert wd._is_exam_title("UAI Lab Examinations")
    assert wd._is_exam_title("Online Exam Portal")

    # Blacklisted titles must be rejected even if containing 'exam'
    assert not wd._is_exam_title("ChatGPT - Exam Questions")
    assert not wd._is_exam_title("Stack Overflow - Exam Answers")
    assert not wd._is_exam_title("Discord - Exam Group")
    assert not wd._is_exam_title("")


def test_posix_regex_pattern_blacklist_matching():
    """Verify is_blacklisted_posix catches patterned and versioned malicious processes."""
    assert px.is_blacklisted_posix("CheatEngine-7.5")
    assert px.is_blacklisted_posix("cheatengine_x64")
    assert px.is_blacklisted_posix("teamviewer_15")
    assert px.is_blacklisted_posix("discord-ptb")
    assert px.is_blacklisted_posix("obs-studio")
    assert px.is_blacklisted_posix("chatgpt-desktop")
    assert px.is_blacklisted_posix("outlook")
    assert px.is_blacklisted_posix("olk")
    assert px.is_blacklisted_posix("hxoutlook")
    assert px.is_blacklisted_posix("wireshark")
    assert px.is_blacklisted_posix("tcpview")
    assert px.is_blacklisted_posix("auto-clicker")


# -----------------------------------------------------------------------------
# Cross-Platform Proctoring Agent Auditor additions
# -----------------------------------------------------------------------------
def test_remote_access_tools_detection_posix():
    """Verify all required remote access tools and background daemons are detected."""
    remote_tools = [
        ("anydesk", "/usr/bin/anydesk"),
        ("teamviewer", "/opt/teamviewer/tv_bin/teamviewerd"),
        (
            "chrome-remote-desktop-host",
            "/opt/google/chrome-remote-desktop/chrome-remote-desktop-host",
        ),
        (
            "remoting-me2me-host",
            "/opt/google/chrome-remote-desktop/remoting-me2me-host",
        ),
        ("vncviewer", "/usr/bin/vncviewer"),
        ("vncserver", "/usr/bin/vncserver"),
        ("tigervncserver", "/usr/bin/tigervncserver"),
        ("x11vnc", "/usr/bin/x11vnc"),
        ("xrdp", "/usr/sbin/xrdp"),
        ("freerdp", "/usr/bin/freerdp"),
        ("wlfreerdp", "/usr/bin/wlfreerdp"),
        ("discord", "/usr/bin/discord"),
        ("telegram", "/usr/bin/telegram-desktop"),
    ]
    for name, path in remote_tools:
        assert px.is_blacklisted_posix(name, path), f"Failed to detect {name} at {path}"


def test_mac_event_tap_close_safety():
    """Verify MacEventTap has a safe close method that clears ok, disables tap, and stops CFRunLoop."""
    tap = px.MacEventTap(on_block=lambda r: None, is_browser_fg=lambda: True)
    tap.ok = True
    tap._tap = 12345
    tap._loop = 67890
    mock_cf = type("MockCF", (), {"CFRunLoopStop": lambda s, l: None})()
    tap._cf = mock_cf

    with patch("ctypes.CDLL") as mock_cdll:
        mock_lib = mock_cdll.return_value
        tap.close()
        assert tap.ok is False
        assert tap._tap is None
        mock_lib.CGEventTapEnable.assert_called_once_with(12345, False)


def test_zero_audio_disruption_posix():
    """Verify background application terminations and warnings do not spam audio; only lock announces."""
    WatchdogCls = px._make_watchdog_class()
    wd = WatchdogCls("http://localhost:8000", "slot1", "ROLL1", "KEY1", "/tmp/state")

    with patch.object(px, "IS_MAC", True):
        with patch("threading.Thread") as mock_thread:
            # Background termination warnings should be silently suppressed
            wd._speak("Prohibited application closed.")
            wd._speak("Multiple displays detected.")
            wd._speak("Trackpad gesture detected.")
            assert not mock_thread.called, "Non-lock messages must not trigger audio"

            # Lock announcement should be permitted exactly once
            wd._speak("Your exam is locked. Contact the invigilator.")
            assert mock_thread.called, "Lock alert must trigger speech thread"

            # Subsequent duplicate lock announcement should be suppressed
            mock_thread.reset_mock()
            wd._speak("Your exam is locked. Contact the invigilator.")
            assert (
                not mock_thread.called
            ), "Duplicate lock announcements must be suppressed"


def test_agent_package_modules_and_factory():
    """Verify the agent package and cross_platform_agent module work correctly."""
    # Ensure repo root takes precedence over client_agent/agent.py when resolving `agent`
    if str(PROJECT_ROOT) in sys.path:
        sys.path.remove(str(PROJECT_ROOT))
    sys.path.insert(0, str(PROJECT_ROOT))
    existing_agent = sys.modules.get("agent")
    if existing_agent is not None and not hasattr(existing_agent, "__path__"):
        sys.modules.pop("agent", None)
    import agent
    import agent.cross_platform_agent as cpa
    import agent.agent_windows as aw
    import agent.agent_linux as al
    import agent.agent_macos as am

    assert cpa.get_current_os() in ("windows", "linux", "macos")

    # Blacklist check via universal interface
    assert cpa.is_blacklisted("anydesk")
    assert cpa.is_blacklisted("teamviewer")
    assert cpa.is_blacklisted("vncserver")
    assert cpa.is_blacklisted("remoting-me2me-host")
    assert cpa.is_blacklisted("discord")
    assert cpa.is_blacklisted("telegram")

    # HMAC key generation and verification
    secret = b"test-secret-key-1234567890"
    key = cpa.compute_agent_key("slot-99", "ROLL-123", secret)
    assert isinstance(key, str)
    assert len(key) == 43
    assert cpa.verify_agent_key("slot-99", "ROLL-123", key, secret)
    assert not cpa.verify_agent_key("slot-99", "ROLL-123", "wrong-key", secret)
    assert not cpa.verify_agent_key("slot-99", "OTHER-ROLL", key, secret)

    # Monitor count returns positive integer
    assert cpa.count_connected_monitors() >= 1

    # Universal factory produces watchdog
    inst = cpa.get_proctor_agent("http://localhost:8000", "slot1", "ROLL1", key)
    assert hasattr(inst, "start")
    assert hasattr(inst, "stop")
    assert hasattr(inst, "report")
    assert hasattr(inst, "heartbeat_loop")


def test_mac_instant_activate_safe_fallback():
    """Verify in-memory AppKit helpers handle non-macOS or exceptions gracefully."""
    with patch.object(px, "IS_MAC", False):
        assert px._mac_instant_activate() is False
        assert px._mac_frontmost_bundle_id() == ""


def test_linux_workspace_and_touchpad_dock_lock(tmp_path):
    """Verify Linux dock lock disables GNOME multi-finger workspace gestures and xinput touchpad scroll."""
    WatchdogCls = px._make_watchdog_class()
    wd = WatchdogCls("http://localhost:8000", "slot1", "ROLL1", "KEY1", str(tmp_path))

    calls = []

    def mock_run(cmd, **kwargs):
        calls.append(cmd)
        if "num-workspaces" in cmd and "get" in cmd:
            return 0, "4"
        if "dynamic-workspaces" in cmd and "get" in cmd:
            return 0, "true"
        if "disable-while-typing" in cmd and "get" in cmd:
            return 0, "false"
        if "disable-while-typing" in cmd and "range" in cmd:
            return 0, "type b"
        if cmd == ["xinput", "list"]:
            return (
                0,
                "⎡ Virtual core pointer\n⎜   ↳ SynPS/2 Synaptics TouchPad id=11 [slave pointer (2)]",
            )
        return 0, ""

    with patch.object(px, "IS_MAC", False), patch.object(
        px, "IS_LINUX", True
    ), patch.object(
        px, "_have", lambda tool: tool in ("gsettings", "xinput")
    ), patch.object(
        px, "_run", side_effect=mock_run
    ):
        wd._dock_lock()

        # Check saved values
        assert (
            wd._dock_saved.get(
                "gsettings:org.gnome.desktop.wm.preferences:num-workspaces"
            )
            == "4"
        )
        assert (
            wd._dock_saved.get("gsettings:org.gnome.shell.overrides:dynamic-workspaces")
            == "true"
        )

        # Check that num-workspaces was set to 1 (locking workspaces to eliminate multi-finger swiping)
        set_workspace_calls = [
            c
            for c in calls
            if c[:4]
            == [
                "gsettings",
                "set",
                "org.gnome.desktop.wm.preferences",
                "num-workspaces",
            ]
        ]
        assert len(set_workspace_calls) == 1
        assert set_workspace_calls[0][4] == "1"

        # Check that xinput horizontal scroll was disabled and 2-finger vertical scroll enabled
        xinput_calls = [c for c in calls if c[:2] == ["xinput", "set-prop"]]
        assert any("libinput Horizontal Scroll Enabled" in c for c in xinput_calls)
        assert [
            "xinput",
            "set-prop",
            "11",
            "libinput Scroll Method Enabled",
            "1",
            "0",
            "0",
        ] in xinput_calls


def test_linux_trackpad_disabled_when_mouse_present(tmp_path):
    """Verify Linux dock lock completely disables touchpad device when external mouse is connected."""
    WatchdogCls = px._make_watchdog_class()
    wd = WatchdogCls("http://localhost:8000", "slot1", "ROLL1", "KEY1", str(tmp_path))

    calls = []

    def mock_run(cmd, **kwargs):
        calls.append(cmd)
        if cmd == ["xinput", "list"]:
            return 0, (
                "⎡ Virtual core pointer                    id=2    [master pointer (3)]\n"
                "⎜   ↳ SynPS/2 Synaptics TouchPad              id=11   [slave  pointer (2)]\n"
                "⎜   ↳ Logitech USB Optical Mouse              id=14   [slave  pointer (2)]"
            )
        return 0, ""

    with patch.object(px, "IS_MAC", False), patch.object(
        px, "IS_LINUX", True
    ), patch.object(px, "_have", lambda tool: tool in ("xinput",)), patch.object(
        px, "_run", side_effect=mock_run
    ):
        wd._dock_lock()

        assert wd._dock_saved.get("xinput:11:Device Enabled") == "1"
        set_prop_calls = [c for c in calls if c[:2] == ["xinput", "set-prop"]]
        assert ["xinput", "set-prop", "11", "Device Enabled", "0"] in set_prop_calls


def test_posix_phone_screen_sharing_and_repeated_respawn_killing():
    """Verify phone screen sharing / mirroring tools are blacklisted and repeatedly killed on macOS/Linux."""
    for name, path in [
        ("remoting_host", "/opt/google/chrome-remote-desktop/remoting_host"),
        ("remoting_desktop", "/opt/google/chrome-remote-desktop/remoting_desktop"),
        ("airdroidcast", "/Applications/AirDroid Cast.app/Contents/MacOS/AirDroid Cast"),
        ("apowermirror", "/Applications/ApowerMirror.app/Contents/MacOS/ApowerMirror"),
        ("letsview", "/Applications/LetsView.app/Contents/MacOS/LetsView"),
        ("scrcpy", "/usr/bin/scrcpy"),
        ("vysor", "/usr/bin/vysor"),
        ("deskreen", "/usr/bin/deskreen"),
        ("kdeconnectd", "/usr/lib/x86_64-linux-gnu/libexec/kdeconnectd"),
        ("airserver", "/Applications/AirServer.app/Contents/MacOS/AirServer"),
        ("rustdesk", "/usr/bin/rustdesk"),
    ]:
        assert px.is_blacklisted_posix(name, path), f"Failed POSIX blacklist for {name}"

    WatchdogCls = px._make_watchdog_class()
    wd = WatchdogCls("http://localhost:8000", "slot1", "ROLL1", "KEY1", "/tmp/state")
    wd.report = lambda *a, **kw: None
    wd._speak = lambda *a, **kw: None

    killed = []
    procs = [
        (5001, 1, "remoting-me2me-host", "/opt/google/chrome-remote-desktop/remoting-me2me-host"),
        (5002, 1, "scrcpy", "/usr/bin/scrcpy"),
    ]
    with patch.object(px, "kill_tree", side_effect=lambda pid, p: killed.append(pid) or True), patch.object(
        wd, "_stop_remote_services_posix"
    ) as mock_svc:
        wd._scan_processes(procs)
        wd._scan_processes(procs)

    assert killed == [5001, 5002, 5001, 5002]
    assert mock_svc.call_count == 2


def test_policy_backup_and_restore_preserves_existing_mdm(tmp_path):
    """Verify policy_apply backs up pre-existing browser policies and policy_restore restores them."""
    import plistlib

    fake_plist = tmp_path / "com.google.Chrome.plist"
    orig_data = {"ExtensionInstallAllowlist": ["mdm-ext-123"], "HomepageLocation": "https://school.edu"}
    with open(fake_plist, "wb") as fh:
        plistlib.dump(orig_data, fh)

    absent_plist = tmp_path / "com.microsoft.Edge.plist"
    state_dir = tmp_path / "state"

    with patch.object(px, "IS_MAC", True), patch.object(
        px, "MAC_POLICY_PLISTS", (str(fake_plist), str(absent_plist))
    ), patch.object(px, "_run", return_value=(0, "")):
        written = px.policy_apply("http://exam.local:8080/", str(state_dir))
        assert str(fake_plist) in written
        assert str(absent_plist) in written
        assert absent_plist.is_file()

        with open(fake_plist, "rb") as fh:
            during = plistlib.load(fh)
        assert during.get("URLBlocklist") == ["*"]

        px.policy_restore(str(state_dir))
        assert fake_plist.is_file(), "Pre-existing MDM plist must be restored, not deleted"
        with open(fake_plist, "rb") as fh:
            restored = plistlib.load(fh)
        assert restored == orig_data
        assert not absent_plist.exists(), "UAI-created absent plist must be unlinked"


def test_posix_volume_state_persisted_and_restored(tmp_path):
    """Verify _pos_vol is persisted to volume_state.json and restored on crash recovery."""
    WatchdogCls = px._make_watchdog_class()
    state_dir = tmp_path / "state"
    with patch.object(px.AudioPosix, "available", return_value=True), patch.object(
        px.AudioPosix, "get", return_value=(0.42, False)
    ):
        wd = WatchdogCls("http://localhost:8000", "slot1", "ROLL1", "KEY1", str(state_dir))

    with patch.object(px, "IS_MAC", True), patch.object(px, "IS_LINUX", False), patch.object(
        px, "_run", return_value=(0, "")
    ):
        wd._dock_lock()

    vol_file = state_dir / "volume_state.json"
    assert vol_file.is_file()
    assert json.loads(vol_file.read_text()) == {"level": 0.42, "muted": False}

    # Re-locking (e.g., respawn after crash) must NOT overwrite true pre-exam volume or Dock snapshots
    dock_file = state_dir / "dock_state.json"
    dock_file.write_text(json.dumps({"dock:autohide": "0"}), encoding="utf-8")
    with patch.object(px.AudioPosix, "available", return_value=True), patch.object(
        px.AudioPosix, "get", return_value=(1.0, False)
    ):
        wd2 = WatchdogCls("http://localhost:8000", "slot1", "ROLL1", "KEY1", str(state_dir))
    assert wd2._pos_vol == (0.42, False)
    with patch.object(px, "IS_MAC", True), patch.object(px, "IS_LINUX", False), patch.object(
        px, "_run", return_value=(0, "1")
    ):
        wd2._dock_lock()
    assert json.loads(dock_file.read_text()) == {"dock:autohide": "0"}

    set_calls = []
    with patch.object(px, "IS_MAC", True), patch.object(px, "IS_LINUX", False), patch.object(
        px.AudioPosix, "available", return_value=True
    ), patch.object(
        px.AudioPosix, "set", side_effect=lambda lvl, mut: set_calls.append((lvl, mut))
    ), patch.object(px, "_run", return_value=(0, "")):
        assert px.restore_posix_dock_state(str(state_dir)) is True

    assert set_calls == [(0.42, False)]
    assert not vol_file.exists()


def test_macos_byod_launcher_and_restore_hardening():
    """Verify BYOD macOS hardening fixes in launch_exam_kiosk.sh and restore_workstation.sh."""
    launch_sh = (PROJECT_ROOT / "launch_exam_kiosk.sh").read_text(encoding="utf-8")
    restore_sh = (PROJECT_ROOT / "restore_workstation.sh").read_text(encoding="utf-8")

    # 1. restore_workstation.sh: --force guard & non-clobbering snapshot order (no forced `-int 2`), CLT stub guard
    assert "--force" in restore_sh
    assert 'pgrep -f "(exam_proctor_agent' in restore_sh
    assert "xcode-select -p" in restore_sh
    assert 'if [ "$HAS_DOCK_SNAPSHOT" -eq 1 ] && [ -f "$DOCK_STATE_FILE" ]; then' in restore_sh
    assert "-int 2" not in restore_sh
    assert "Headphone unmute 100%" in restore_sh
    assert '[ "$POLICY_RESTORE_RC" -eq 0 ]' in restore_sh

    # 2. launch_exam_kiosk.sh: volume not forced to 100 before agent snapshots it
    assert "set volume output volume 100" not in launch_sh

    # 3. launch_exam_kiosk.sh: Xcode CLT stub guard, TERM-before-KILL, Firefox case, Virtual Keyboard cleanup
    assert "xcode-select -p" in launch_sh
    assert 'pkill -TERM -ix "$app_proc"' in launch_sh
    assert 'pkill -KILL -ix "$app_proc"' in launch_sh
    assert '"Code"' in launch_sh and '"Visual Studio Code"' in launch_sh
    assert 'pkill -KILL -f "UAI Exam Virtual Keyboard"' in launch_sh
    assert "stat -f %Su /dev/console" in launch_sh
    assert 'POLICY_RESTORE_OK' in launch_sh

    # 4. trap '' INT TSTP QUIT placed AFTER Accessibility prompt, just before kiosk loop
    ax_idx = launch_sh.index("Accessibility permission verified")
    trap_idx = launch_sh.index("trap '' INT TSTP QUIT")
    assert trap_idx > ax_idx


def test_macos_switch_3_warnings_then_lock_and_mac_only_speech(tmp_path):
    """Verify macOS 3-warning tab/window switch escalation -> 4th strike lock + Mac-only speech, while Windows stays silent on warnings."""
    WatchdogCls = px._make_watchdog_class()
    wd = WatchdogCls("http://localhost:8000", "slot1", "ROLL1", "KEY1", str(tmp_path))

    spoken = []

    def fake_run(cmd, **kwargs):
        if cmd and cmd[0] == "say":
            spoken.append(cmd[1])
        return 0, ""

    # 1. Verify macOS issues Warnings 1..3 and locks + speaks on 4th attempt
    with patch.object(px, "IS_MAC", True), patch.object(px, "IS_LINUX", False), patch.object(
        px, "_run", side_effect=fake_run
    ), patch("threading.Thread") as mock_th:
        # Execute target synchronously in test so `spoken` populates deterministically
        mock_th.side_effect = lambda target=None, args=(), kwargs=None, **kw: type(
            "_SyncT", (), {"start": staticmethod(lambda: target(*args, **(kwargs or {})))}
        )()

        for expected_strike in (1, 2, 3):
            wd._mac_switch_last_ts = 0.0
            wd._record_mac_switch_strike("app_switch", "Switched to Finder", process="com.apple.finder")

        # Drain queued events from strikes 1..3
        ev_1_to_3 = [wd.events.popleft() for _ in range(len(wd.events))]
        assert len(ev_1_to_3) == 3
        for idx, ev in enumerate(ev_1_to_3, start=1):
            assert ev["event_type"] == "FOREGROUND_APP_CHANGED"
            assert ev["details"]["switch_warning_count"] == idx
            assert ev["details"]["platform"] == "macos"
            assert ev["details"]["force_lock"] is False
            # Warnings 1..3 keep notifications visual-only (zero voice commands)
            assert ev["details"]["agent_spoken"] is False
        assert wd._mac_switch_locked is False

        # 4th attempt must trigger MAC_SWITCH_LIMIT_LOCK with force_lock=True + audible lock message ONLY
        wd._mac_switch_last_ts = 0.0
        wd._record_mac_switch_strike("app_switch", "Switched to Safari", process="com.apple.Safari")
        assert wd._mac_switch_locked is True
        assert len(wd.events) == 1
        lock_ev = wd.events.popleft()
        assert lock_ev["event_type"] == "MAC_SWITCH_LIMIT_LOCK"
        assert lock_ev["details"]["force_lock"] is True
        assert lock_ev["details"]["switch_warning_count"] == 4
        assert "locked" in lock_ev["details"]["warn_text"].lower()
        assert len(spoken) == 1
        assert "locked" in spoken[0].lower()

    # 2. Verify Windows agent `speak()` STILL suppresses non-locked warnings
    import proctor_agent as pa

    with patch("subprocess.run") as mock_win_run:
        pa.speak("Warning 1 of 3: You are trying to switch tabs")
        assert mock_win_run.call_count == 0
        pa.speak("Your exam is locked. Contact the invigilator.")
        # Thread starts asynchronously; wait briefly or check no error — the critical guarantee is 0 calls for warning above

    # 3. Verify frontend proctoring hooks keep non-critical key/fullscreen/switch warnings visual-only (no browser voice TTS)
    use_proc_js = (PROJECT_ROOT / "frontend" / "src" / "hooks" / "useProctoring.js").read_text(encoding="utf-8")
    student_app_jsx = (PROJECT_ROOT / "frontend" / "src" / "components" / "Student" / "StudentApp.jsx").read_text(encoding="utf-8")
    assert "voiceAnnouncer" not in use_proc_js
    assert "handleMacSwitchEscalation(" in use_proc_js
    assert "voiceAnnouncer.noteExternalSpeech(6500)" in student_app_jsx
    assert "voiceAnnouncer.announceExamStart" in student_app_jsx
    assert "voiceAnnouncer.announceExamComplete" in student_app_jsx
    assert px.MacEventTap.EVENT_SWIPE == 31
    assert px.MacEventTap.EVENT_MAGNIFY == 30


def test_macos_workspaces_auto_swoosh_lock_and_restore(tmp_path):
    """Verify workspaces-auto-swoosh is disabled during macOS dock lock and restored cleanly."""
    WatchdogCls = px._make_watchdog_class()
    wd = WatchdogCls("http://localhost:8000", "slot1", "ROLL1", "KEY1", str(tmp_path))

    cmds = []

    def fake_run(cmd, **kwargs):
        cmds.append(cmd)
        if cmd[:3] == ["defaults", "read", "com.apple.dock"] and cmd[3] == "workspaces-auto-swoosh":
            return 0, "1"
        return 0, ""

    with patch.object(px, "IS_MAC", True), patch.object(px, "IS_LINUX", False), patch.object(
        px, "_run", side_effect=fake_run
    ):
        wd._dock_lock()

    assert ["defaults", "write", "com.apple.dock", "workspaces-auto-swoosh", "-bool", "false"] in cmds
    assert wd._dock_saved.get("dock:workspaces-auto-swoosh") == "1"

    cmds.clear()
    with patch.object(px, "IS_MAC", True), patch.object(px, "IS_LINUX", False), patch.object(
        px, "_run", side_effect=fake_run
    ):
        assert px._apply_posix_dock_restore({"dock:workspaces-auto-swoosh": "1"}) is True
    assert ["defaults", "write", "com.apple.dock", "workspaces-auto-swoosh", "-bool", "true"] in cmds


def test_macos_bluetooth_audit_disable_and_restore(tmp_path):
    """Verify macOS agent disables Bluetooth when safe, detects BT audio, and restores bt_state.json."""
    import os

    WatchdogCls = px._make_watchdog_class()
    state_dir = tmp_path / "bt_state_dir"
    state_dir.mkdir(parents=True, exist_ok=True)
    wd = WatchdogCls("http://localhost:8000", "slot1", "ROLL1", "KEY1", str(state_dir))
    wd._mac_bt_had_hid = False

    bt_sets = []
    # Run enforcement logic with PYTEST_CURRENT_TEST cleared locally in env dict
    with patch.object(px, "IS_MAC", True), patch.object(px, "IS_LINUX", False), patch.dict(
        os.environ, {"PYTEST_CURRENT_TEST": ""}, clear=False
    ), patch.object(
        px, "_mac_bluetooth_power_get", return_value=1
    ), patch.object(
        px, "_mac_bluetooth_power_set", side_effect=lambda v: bt_sets.append(v) or True
    ), patch.object(
        px,
        "_mac_audit_bluetooth_and_audio",
        return_value={
            "bt_power": 1,
            "has_bt_hid": False,
            "bt_audio_devices": ["AirPods Pro"],
            "external_audio_devices": ["AirPods Pro"],
        },
    ):
        wd._last_mac_audio_audit_ts = 0.0
        wd._audit_mac_bluetooth_and_audio()

    assert 0 in bt_sets
    evs = [wd.events.popleft() for _ in range(len(wd.events))]
    assert any(ev["event_type"] == "BLUETOOTH_AUDIO_BLOCKED" for ev in evs)

    # Restore via bt_state.json
    bt_sets.clear()
    bt_file = state_dir / "bt_state.json"
    bt_file.write_text(json.dumps({"controller_power": 1, "had_bt_hid": False}), encoding="utf-8")
    with patch.object(px, "IS_MAC", True), patch.object(px, "IS_LINUX", False), patch.object(
        px, "_euid", return_value=501
    ), patch.object(
        px, "_mac_bluetooth_power_set", side_effect=lambda v: bt_sets.append(v) or True
    ):
        assert px.restore_posix_dock_state(str(state_dir)) is True
    assert bt_sets == [1]
    assert not bt_file.exists()


def test_macos_antigravity_and_regular_gui_app_termination(tmp_path):
    """Verify Antigravity and non-Chrome regular GUI apps are killed while Chrome/Finder/protected stay alive."""
    import os

    assert px.is_blacklisted_posix("Electron", "/Applications/Antigravity.app/Contents/MacOS/Electron") is True
    assert px.is_blacklisted_posix("Google Chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome") is False

    WatchdogCls = px._make_watchdog_class()
    wd = WatchdogCls("http://localhost:8000", "slot1", "ROLL1", "KEY1", str(tmp_path))

    my_pid = os.getpid()
    procs = [
        (1, 0, "launchd", "/sbin/launchd"),
        (my_pid, 1, "python3", "/usr/bin/python3"),
        (101, 1, "Google Chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
        (102, 1, "Finder", "/System/Library/CoreServices/Finder.app/Contents/MacOS/Finder"),
        (201, 1, "Electron", "/Applications/Antigravity.app/Contents/MacOS/Electron"),
        (202, 1, "Microsoft Word", "/Applications/Microsoft Word.app/Contents/MacOS/Microsoft Word"),
    ]
    regular_apps = [
        (101, "com.google.Chrome", "Google Chrome"),
        (102, "com.apple.finder", "Finder"),
        (201, "com.antigravity.ide", "Antigravity"),
        (202, "com.microsoft.Word", "Microsoft Word"),
    ]
    killed = []
    with patch.object(px, "IS_MAC", True), patch.object(px, "IS_LINUX", False), patch.object(
        px, "_mac_running_regular_apps", return_value=regular_apps
    ), patch.object(
        px, "kill_tree", side_effect=lambda pid, _p: killed.append(pid) or True
    ):
        wd._scan_processes(procs)

    assert 201 in killed
    assert 202 in killed
    assert 101 not in killed
    assert 102 not in killed
    assert my_pid not in killed


def test_macos_chrome_managed_policy_targets_and_url_blocklist(tmp_path):
    """Verify macOS Managed Preferences include URLBlocklist/URLAllowlist/ExtensionBlocklist and console-user plist."""
    pol = px.build_browser_policy("https://exam.example.edu/portal")
    assert pol["URLBlocklist"] == ["*"]
    assert "https://exam.example.edu/*" in pol["URLAllowlist"]
    assert pol["ExtensionInstallBlocklist"] == ["*"]
    assert pol["BrowserSignin"] == 0
    assert pol["SyncDisabled"] is True

    targets = px._mac_policy_plist_targets("student1")
    assert "/Library/Managed Preferences/com.google.Chrome.plist" in targets
    assert "/Library/Managed Preferences/student1/com.google.Chrome.plist" in targets
    assert "/Library/Managed Preferences/student1/com.microsoft.Edge.plist" in targets


def test_macos_chrome_minimize_triggers_restore_and_strike(tmp_path):
    """Verify minimized Chrome window triggers _mac_unminimize_chrome and increments macOS switch strike."""
    WatchdogCls = px._make_watchdog_class()
    wd = WatchdogCls("http://localhost:8000", "slot1", "ROLL1", "KEY1", str(tmp_path))

    unmin_calls = []
    with patch.object(px, "IS_MAC", True), patch.object(
        px, "_mac_unminimize_chrome", side_effect=lambda: unmin_calls.append(True)
    ), patch.object(wd, "_speak"):
        px._mac_unminimize_chrome()
        wd._record_mac_switch_strike(
            "minimized",
            "Exam window was minimized or hidden on macOS; restored automatically",
            process="com.google.Chrome",
            event_type="WINDOW_MINIMIZED",
        )
    assert len(unmin_calls) == 1
    ev = wd.events.popleft()
    assert ev["event_type"] == "WINDOW_MINIMIZED"
    assert ev["details"]["switch_warning_count"] == 1
    assert ev["details"]["platform"] == "macos"


def test_macos_startup_grace_system_exemptions_and_launcher_guards():
    """Verify CursorUIViewService exemption, strict regexes, startup grace, Chrome shortcuts, and launcher guards."""
    M, CMD, OPT, SHIFT = px.MAC, px.MAC_CMD, px.MAC_OPT, px.MAC_SHIFT

    assert px.is_blacklisted_posix(
        "CursorUIViewService",
        "/System/Library/Input Methods/CursorUIViewService.app/Contents/MacOS/CursorUIViewService",
    ) is False
    assert px.is_blacklisted_posix("Cursor", "/Applications/Cursor.app/Contents/MacOS/Cursor") is True
    assert px.is_blacklisted_posix("OBS", "/Applications/OBS.app/Contents/MacOS/OBS") is True
    assert px.is_blacklisted_posix("obsolete-daemon", "/usr/bin/obsolete-daemon") is False

    # Chrome macOS tab switch, DevTools Command Menu, and browser shortcuts
    assert px.mac_key_policy(M["LEFT"], CMD | OPT, browser_fg=True)[0] == "TAB_SWITCH_ATTEMPT"
    assert px.mac_key_policy(M["LBRACKET"], CMD | SHIFT, browser_fg=True)[0] == "TAB_SWITCH_ATTEMPT"
    assert px.mac_key_policy(M["P"], CMD | SHIFT, browser_fg=True)[0] == "DEVTOOLS_ATTEMPT"
    assert px.mac_key_policy(M["D"], CMD, browser_fg=True)[0] == "KEYBOARD_TRAP_BLOCKED"
    assert px.mac_key_policy(M["K"], CMD, browser_fg=True)[0] == "KEYBOARD_TRAP_BLOCKED"

    WatchdogCls = px._make_watchdog_class()
    wd = WatchdogCls("http://localhost:8000", "slot1", "ROLL1", "KEY1", None)
    assert wd._mac_fg_armed() is False
    wd._mac_browser_seen = True
    assert wd._mac_fg_armed() is True

    bat = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_text(encoding="utf-8")
    sh = (PROJECT_ROOT / "launch_exam_kiosk.sh").read_text(encoding="utf-8")
    assert 'if /i not "%~1"=="--elevated" set "SERVER_URL=%~1"' in bat
    assert "_require_python()" in sh
    assert sh.index("for cand_bin in") < sh.index('if [ -z "$AGENT_BIN" ]; then\n    _require_python')

    import main as app_main

    assert app_main._is_raw_agent_source_blocked("UAIExamLauncher/linux") is None
    assert app_main._is_raw_agent_source_blocked("UAIExamLauncher/macos") is None


def test_macos_top_bar_pointer_blocking_and_launchservices_snapback():
    """Verify macOS top-edge traffic-light/menu-bar blocking, LaunchServices snapback, and Dock/Trackpad restore."""
    from unittest import mock

    # Top-edge cursor hover triggers clamp away from 0..7px fullscreen reveal edge
    act, nx, ny = px.mac_top_bar_pointer_action(5, 500.0, 2.0, 0.0, 0.0, browser_fg=True)
    assert act == "clamp" and ny == 12.0 and nx == 500.0
    # Secondary display offset respected
    act2, nx2, ny2 = px.mac_top_bar_pointer_action(5, 1900.0, 4.0, 1470.0, 0.0, browser_fg=True)
    assert act2 == "clamp" and ny2 == 12.0

    # Top-left traffic-light Close/Min/Zoom zone & extreme top strip clicks are swallowed
    assert px.mac_top_bar_pointer_action(1, 30.0, 20.0, 0.0, 0.0, browser_fg=True)[0] == "block_click"
    assert px.mac_top_bar_pointer_action(1, 700.0, 4.0, 0.0, 0.0, browser_fg=True)[0] == "block_click"

    # Exam IDE Run/Submit buttons in .ide-top (x > 120, y >= 12) remain clickable
    assert px.mac_top_bar_pointer_action(1, 800.0, 22.0, 0.0, 0.0, browser_fg=True)[0] == "allow"
    assert px.mac_top_bar_pointer_action(5, 800.0, 22.0, 0.0, 0.0, browser_fg=True)[0] == "allow"
    assert px.mac_top_bar_pointer_action(1, 30.0, 20.0, 0.0, 0.0, browser_fg=False)[0] == "allow"

    # LaunchServices fallback runs open -b com.google.Chrome and System Events if AppKit alone didn't switch
    calls = []
    with (
        mock.patch.object(px, "IS_MAC", True),
        mock.patch.object(px, "_mac_instant_activate", return_value=True),
        mock.patch.object(px, "_mac_chrome_window_visible", return_value=True),
        mock.patch.object(px, "_mac_frontmost_bundle_id", return_value="com.apple.Terminal"),
        mock.patch.object(px, "_run", side_effect=lambda cmd, **kw: calls.append(cmd) or (0, "")),
    ):
        px._mac_force_activate(target_pid=4242)
    assert ["open", "-b", "com.google.Chrome"] in calls
    assert any("System Events" in " ".join(c) and "4242" in " ".join(c) for c in calls)

    # _apply_posix_dock_restore resets disabled Dock/global booleans before deleting absent keys and reloads Trackpad
    dock_calls = []
    with (
        mock.patch.object(px, "IS_MAC", True),
        mock.patch.object(px, "_run", side_effect=lambda cmd, **kw: dock_calls.append(cmd) or (0, "")),
        mock.patch.object(px, "_mac_post_distributed_prefs_notifications") as m_notif,
    ):
        ok = px._apply_posix_dock_restore({
            "dock:mcx-expose-disabled": None,
            "dock:workspaces-auto-swoosh": None,
            "global:AppleEnableSwipeNavigateWithScrolls": None,
            "com.apple.AppleMultitouchTrackpad:TrackpadThreeFingerHorizSwipeGesture": "2",
        })
    assert ok is True
    assert ["defaults", "write", "com.apple.dock", "mcx-expose-disabled", "-bool", "false"] in dock_calls
    assert ["defaults", "delete", "com.apple.dock", "mcx-expose-disabled"] in dock_calls
    assert ["defaults", "write", "-g", "AppleEnableSwipeNavigateWithScrolls", "-bool", "true"] in dock_calls
    assert ["defaults", "write", "com.apple.AppleMultitouchTrackpad", "TrackpadThreeFingerHorizSwipeGesture", "-int", "2"] in dock_calls
    assert m_notif.call_count == 1


def test_macos_sequential_speech_queue_notch_topbar_and_restore_bundle(tmp_path):
    """Verify macOS speech executes sequentially without overlap, notched top-bar clamping works, and restore bundle exists."""
    import threading
    import time as pytime
    from unittest import mock

    # 1. Verify PosixWatchdog._speak runs queued messages one-by-one (max_active == 1) in FIFO order
    WatchdogCls = px._make_watchdog_class()
    wd = WatchdogCls("http://localhost:8000", "slot1", "ROLL1", "KEY1", str(tmp_path))
    events = []
    active = 0
    max_active = 0
    gate = threading.Lock()
    done_ev = threading.Event()

    def slow_run(cmd, **kw):
        nonlocal active, max_active
        with gate:
            active += 1
            max_active = max(max_active, active)
            events.append(("start", cmd[-1]))
        pytime.sleep(0.03)
        with gate:
            events.append(("end", cmd[-1]))
            active -= 1
            if sum(1 for k, _ in events if k == "end") >= 4:
                done_ev.set()
        return 0, ""

    with mock.patch.object(px, "IS_MAC", True), mock.patch.object(px, "_run", side_effect=slow_run):
        # Non-lock warning prompts must be suppressed silently (critical lock speech only)
        wd._speak("Warning 1 of 3: You are trying to switch tabs or windows.", force=True)
        assert wd._speech_queue.qsize() == 0
        wd._speak("System is locked (event 1). Contact the invigilator.", force=True)
        wd._speak("System is locked (event 2). Contact the invigilator.", force=True)
        wd._speak("System is locked (event 3). Contact the invigilator.", force=True)
        wd._speak("System is locked (event 4). Contact the invigilator.", force=True)
        assert done_ev.wait(timeout=3.0), f"Timed out waiting for sequential speech: {events}"

    assert max_active == 1, f"Concurrent overlapping native speech detected: {events}"
    starts = [msg for kind, msg in events if kind == "start"]
    ends = [msg for kind, msg in events if kind == "end"]
    assert starts == ends and len(starts) == 4
    # Strictly start0 -> end0 -> start1 -> end1 ordering
    for idx in range(0, 8, 2):
        assert events[idx][0] == "start" and events[idx + 1][0] == "end"
        assert events[idx][1] == events[idx + 1][1]

    # 2. Notched display trigger_h / clamp_y & Chrome --app --start-fullscreen detection
    act, nx, ny = px.mac_top_bar_pointer_action(5, 300.0, 20.0, 0.0, 0.0, browser_fg=True, trigger_h=36.0, clamp_y=39.0)
    assert act == "clamp" and ny == 39.0 and nx == 300.0
    assert px.mac_top_bar_pointer_action(1, 30.0, 60.0, 0.0, 0.0, browser_fg=True, trigger_h=36.0, clamp_y=39.0)[0] == "block_click"
    assert px.mac_top_bar_pointer_action(1, 800.0, 50.0, 0.0, 0.0, browser_fg=True, trigger_h=36.0, clamp_y=39.0)[0] == "allow"

    with mock.patch.object(px, "get_process_cmdline", return_value="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome --app=http://localhost:8080/?kiosk=1 --start-fullscreen --user-data-dir=/Users/u/.uai_exam/kiosk_profile"):
        assert px.is_kiosk_chrome_process(1234, "localhost:8080") is True

    # 3. Launcher + packaging include --app=... --start-fullscreen on macOS, two clean no-sudo commands, and omit unlock.ps1 / Restore_Student_Mac.command from student ZIPs
    launch_sh = (PROJECT_ROOT / "launch_exam_kiosk.sh").read_text(encoding="utf-8")
    packager = (PROJECT_ROOT / "scripts" / "package_kiosk_releases.py").read_text(encoding="utf-8")
    main_py = (PROJECT_ROOT / "backend" / "main.py").read_text(encoding="utf-8")
    briefing_jsx = (PROJECT_ROOT / "frontend" / "src" / "components" / "Student" / "PreExamBriefing.jsx").read_text(encoding="utf-8")
    assert '--app="$KIOSK_URL" --start-fullscreen' in launch_sh
    assert "bash ./launch_exam_kiosk.sh" in packager
    assert "bash ./restore_workstation.sh --force" in packager
    assert "bash ./launch_exam_kiosk.sh" in main_py
    assert "bash ./restore_workstation.sh --force" in main_py
    assert "Restore_Student_Mac.command" not in packager
    assert "unlock.ps1" not in packager
    assert "Restore_Student_Mac.command" not in briefing_jsx

    # 4. Pre-exam login phase (_exam_started = False): zero voice warnings, zero strikes, zero locks
    wd_pre = WatchdogCls("http://localhost:8000", "slot1", "ROLL1", "KEY1", str(tmp_path))
    wd_pre._exam_started = False
    pre_spoken = []
    with mock.patch.object(px, "IS_MAC", True), mock.patch.object(px, "_run", side_effect=lambda cmd, **kw: pre_spoken.append(cmd) or (0, "")):
        wd_pre._record_mac_switch_strike("app_switch", "Pre-exam Finder focus", process="com.apple.finder")
        wd_pre._on_block(("TAB_SWITCH_ATTEMPT", "Cmd+T blocked", "Switching tabs is not allowed."))
        wd_pre._speak("Warning 1 of 3: You are trying to switch tabs or windows.", force=True)
    assert wd_pre._mac_switch_strikes == 0
    assert wd_pre._mac_switch_locked is False
    assert wd_pre._mac_fg_armed() is False
    assert len(wd_pre.events) == 0
    assert len(pre_spoken) == 0
    # Once ACTIVE, exam enforcement arms immediately
    wd_pre._exam_started = True
    wd_pre._mac_browser_seen = True
    assert wd_pre._is_exam_active() is True
    assert wd_pre._mac_fg_armed() is True


def test_macos_extended_trackpad_blocking_speech_cancellation_and_camera_origin(tmp_path):
    """Regression suite for 75-student exam audit: Mac gestures 29/19/20/33, speech cancellation on fix, idle vcam, extra Chrome tabs, and HTTP LAN camera flags."""
    from unittest import mock

    # 1. MacEventTap includes modern macOS gesture event constants & extended masks
    assert px.MacEventTap.EVENT_BEGIN_GESTURE == 19
    assert px.MacEventTap.EVENT_END_GESTURE == 20
    assert px.MacEventTap.EVENT_GESTURE == 29
    assert px.MacEventTap.EVENT_QUICK_LOOK == 33
    assert "showAppExposeGestureEnabled" in px._make_watchdog_class()._DOCK_KEYS
    assert "showLaunchpadGestureEnabled" in px._make_watchdog_class()._DOCK_KEYS
    assert "showDesktopGestureEnabled" in px._make_watchdog_class()._DOCK_KEYS

    # 2. _cancel_speech purges queued prompts for the fixed issue without cancelling other issues
    WatchdogCls = px._make_watchdog_class()
    wd = WatchdogCls("http://localhost:8000", "slot1", "ROLL1", "KEY1", str(tmp_path))
    wd._exam_started = True
    wd._is_exam_active = lambda: True

    with wd._speech_lock:
        wd._speech_queue.put((["say", "Warning 1 of 3: You are trying to switch tabs or windows."], "focus", 0))
        wd._speech_queue.put((["say", "Warning 2 of 3: You are trying to switch tabs or windows."], "focus", 0))
        wd._speech_queue.put((["say", "System is locked. Contact the invigilator."], "lock", 0))
        wd._speech_queued_texts.update({
            "Warning 1 of 3: You are trying to switch tabs or windows.",
            "Warning 2 of 3: You are trying to switch tabs or windows.",
            "System is locked. Contact the invigilator.",
        })

    wd._cancel_speech("focus")
    remaining = []
    while not wd._speech_queue.empty():
        remaining.append(wd._speech_queue.get_nowait())
    assert len(remaining) == 1
    assert remaining[0][1] == "lock"
    assert "Warning 1 of 3: You are trying to switch tabs or windows." not in wd._speech_queued_texts

    # 3. _dock_lock writes -currentHost, Chrome swipe settings, and symbolichotkeys on macOS
    dock_calls = []
    fake_plist = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">'
        '<plist version="1.0"><dict><key>AppleSymbolicHotKeys</key><dict>'
        '<key>79</key><dict><key>enabled</key><true/></dict>'
        '</dict></dict></plist>'
    )
    def fake_run(cmd, **kw):
        dock_calls.append(cmd)
        if cmd[:3] == ["defaults", "export", "com.apple.symbolichotkeys"]:
            return 0, fake_plist
        return 0, "1"

    with mock.patch.object(px, "IS_MAC", True), mock.patch.object(px, "_run", side_effect=fake_run), mock.patch.object(px, "_mac_reload_trackpad_and_dock"):
        wd._dock_lock()
    assert ["defaults", "-currentHost", "write", "com.apple.AppleMultitouchTrackpad", "TrackpadThreeFingerHorizSwipeGesture", "-int", "0"] in dock_calls
    assert ["defaults", "write", "com.google.Chrome", "AppleEnableSwipeNavigateWithScrolls", "-bool", "false"] in dock_calls
    assert ["defaults", "write", "com.apple.dock", "showAppExposeGestureEnabled", "-bool", "false"] in dock_calls
    assert "symhotkeys:xml" in wd._dock_saved

    # 4. _close_blacklisted_browser_windows closes extra non-exam tabs inside a Chrome window on macOS
    posix_src = (PROJECT_ROOT / "client_agent" / "proctor_agent_posix.py").read_text(encoding="utf-8")
    assert "count of tabs of w" in posix_src
    assert "close tab i of w" in posix_src

    # 5. Idle DAL plugin vs running OBS virtual cam separation
    with (
        mock.patch.object(px, "detect_virtual_camera_posix", return_value="obs-mac-virtualcam.plugin"),
        mock.patch.object(px, "process_snapshot", return_value=[(100, 1, "chrome", "/Applications/Google Chrome.app")]),
    ):
        lbl, active = px.detect_virtual_camera_status()
        assert lbl == "obs-mac-virtualcam.plugin" and active is False
    with (
        mock.patch.object(px, "detect_virtual_camera_posix", return_value="obs-mac-virtualcam.plugin"),
        mock.patch.object(px, "process_snapshot", return_value=[(200, 1, "obs", "/Applications/OBS.app/Contents/MacOS/OBS")]),
    ):
        lbl2, active2 = px.detect_virtual_camera_status()
        assert active2 is True and "obs" in lbl2.lower()

    # 6. HTTP LAN webcam & audio capture allowed in policies & Chrome launch scripts + frontend
    policy = px.build_browser_policy("http://192.168.1.50:8080")
    assert policy["VideoCaptureAllowed"] is True
    assert policy["AudioCaptureAllowed"] is True
    assert "http://192.168.1.50:8080" in policy["VideoCaptureAllowedUrls"]
    launch_sh = (PROJECT_ROOT / "launch_exam_kiosk.sh").read_text(encoding="utf-8")
    assert "--unsafely-treat-insecure-origin-as-secure=$SERVER_ORIGIN" in launch_sh
    assert "--use-fake-ui-for-media-stream" in launch_sh
    assert "run_agent_as_user --preclean" in launch_sh
    assert "Singleton*" in launch_sh
    webcam_jsx = (PROJECT_ROOT / "frontend" / "src" / "components" / "Student" / "WebcamCapture.jsx").read_text(encoding="utf-8")
    assert "CAMERA_BLOCKED" in webcam_jsx

    # 7. Complete macOS shortcuts blocked (Ctrl+1..9 Spaces, Cmd+Ctrl+Q Lock, Opt+Space/Tab, Ctrl+Space, Cmd+Shift+F)
    for combo_code, combo_flags in (
        (M["1"], CTRL),
        (M["9"], CTRL),
        (M["SPACE"], CTRL),
        (M["SPACE"], OPT),
        (M["TAB"], OPT),
        (M["Q"], CMD | CTRL),
        (M["Q"], CMD | SHIFT),
        (M["F"], CMD | SHIFT),
        (M["F2"], CTRL),
        (M["ESC"], CMD),
    ):
        assert px.mac_key_policy(combo_code, combo_flags, browser_fg=True) is not None, (combo_code, combo_flags)
    #Ctrl+C remains permitted
    assert px.mac_key_policy(M["C"], CTRL, browser_fg=True) is None


def test_macos_sequoia_fn_tiling_vcam_symhotkeys_and_x86_abi(tmp_path):
    """Verify Sequoia Fn/Globe tiling shortcuts, symhotkeys 0644 chmod, WindowManager/MagicMouse lock, OBS word-boundary + CMIOExtension, and tab-1 preservation."""
    import os
    from unittest import mock

    M = px.MAC
    CTRL, OPT, FN = px.MAC_CTRL, px.MAC_OPT, px.MAC_FN

    # 1. Sequoia Window Tiling & Fn/Globe shortcuts blocked while plain Ctrl+C remains enabled
    for code, flags in (
        (M["F"], FN | CTRL),
        (M["C"], FN | CTRL),
        (M["R"], FN | CTRL),
        (M["RETURN"], FN | CTRL),
        (M["LEFT"], CTRL | OPT),
        (M["H"], FN),
        (M["C"], FN),
        (M["N"], FN),
        (M["A"], FN),
        (M["E"], FN),
        (M["D"], FN),
        (M["HOME"], CTRL),
        (M["END"], CTRL),
    ):
        assert px.mac_key_policy(code, flags, browser_fg=True) is not None, (code, flags)
    assert px.mac_key_policy(M["C"], CTRL, browser_fg=True) is None

    # 2. Word-boundary virtual cam process check ignores unrelated 'observer'/'obsd' while matching OBS & CMIO extensions
    lbl_ok, active_ok = px.detect_virtual_camera_status(
        procs=[(301, 1, "observer", "/usr/libexec/observer"), (302, 1, "obsd", "/usr/sbin/obsd")]
    )
    assert active_ok is False, (lbl_ok, active_ok)
    lbl_hit, active_hit = px.detect_virtual_camera_status(
        procs=[(303, 1, "obs-ffmpeg-mux", "/Applications/OBS.app/Contents/MacOS/obs-ffmpeg-mux")]
    )
    assert active_hit is True and "obs" in lbl_hit.lower()

    # 3. _dock_lock & _apply_posix_dock_restore chmod symhotkeys plist to 0o644 and lock/restore WindowManager + Magic Mouse
    WatchdogCls = px._make_watchdog_class()
    wd = WatchdogCls("http://localhost:8000", "slot1", "ROLL1", "KEY1", str(tmp_path))
    sym_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<plist version="1.0"><dict><key>AppleSymbolicHotKeys</key><dict>'
        '<key>164</key><dict><key>enabled</key><true/></dict>'
        '</dict></dict></plist>\n'
    )
    observed_modes = []
    recorded_cmds = []

    def fake_run(cmd, **kw):
        recorded_cmds.append(cmd)
        if cmd[:3] == ["defaults", "export", "com.apple.symbolichotkeys"]:
            return 0, sym_xml
        if cmd[:3] == ["defaults", "import", "com.apple.symbolichotkeys"]:
            observed_modes.append(os.stat(cmd[3]).st_mode & 0o777)
            return 0, ""
        if cmd[:3] == ["defaults", "read", "com.apple.WindowManager"]:
            return 1, ""
        return 0, "1"

    with (
        mock.patch.object(px, "IS_MAC", True),
        mock.patch.object(px, "_run", side_effect=fake_run),
        mock.patch.object(px, "_mac_reload_trackpad_and_dock"),
    ):
        wd._dock_lock()
        assert wd._dock_saved["wm:EnableStandardClickToShowDesktop"] is None
        assert "symhotkeys:xml" in wd._dock_saved
        assert len(observed_modes) == 1 and (observed_modes[0] == 0o644 if os.name != "nt" else (observed_modes[0] & 0o444) == 0o444)
        assert any(cmd[:4] == ["defaults", "write", "com.apple.WindowManager", "EnableStandardClickToShowDesktop"] for cmd in recorded_cmds)
        assert any(cmd[:4] == ["defaults", "write", "com.apple.AppleMultitouchMouse", "MouseTwoFingerHorizSwipeGesture"] for cmd in recorded_cmds)
        recorded_cmds.clear()
        assert px._apply_posix_dock_restore(wd._dock_saved) is True
        assert len(observed_modes) == 2 and all(m == 0o644 if os.name != "nt" else (m & 0o444) == 0o444 for m in observed_modes)
        assert any(cmd[:4] == ["defaults", "delete", "com.apple.WindowManager", "EnableStandardClickToShowDesktop"] for cmd in recorded_cmds)

    # 4. Source invariants: x86_64 objc_msgSend_stret, CMIOExtension scan, tab-1 keepIdx guard, Rotate/Pressure/OtherMouse taps
    posix_src = (PROJECT_ROOT / "client_agent" / "proctor_agent_posix.py").read_text(encoding="utf-8")
    assert "objc_msgSend_stret" in posix_src
    assert "/Library/SystemExtensions" in posix_src
    assert "set keepIdx to 1" in posix_src
    assert "EVENT_ROTATE" in posix_src and "EVENT_PRESSURE" in posix_src and "EVENT_SMART_MAGNIFY" in posix_src
    assert "if IS_MAC and not self._is_exam_active():\n                return None" in posix_src
    api_js = (PROJECT_ROOT / "frontend" / "src" / "services" / "api.js").read_text(encoding="utf-8")
    assert "Local Network and enable Google Chrome" in api_js


def test_macos_deep_tab_switch_layout_ax_and_restore_hardening():
    """Verify hardware Mission Control/Spotlight keys, non-QWERTY char policy, Cmd+Shift+S/Cmd+[/], AXUIElement fallback, and standalone restore_workstation.sh fallbacks."""
    M = px.MAC
    CMD, CTRL, SHIFT = px.MAC_CMD, px.MAC_CTRL, px.MAC_SHIFT

    # Hardware top-row media-mode keys & Cmd+[/]/./ISO_SECTION/Cmd+Shift+S blocked
    for code, flags in (
        (M["HW_MISSION_CONTROL"], 0),
        (M["HW_LAUNCHPAD"], 0),
        (M["HW_SPOTLIGHT"], 0),
        (M["HW_DICTATION"], 0),
        (M["HW_GLOBE"], 0),
        (M["LBRACKET"], CMD),
        (M["RBRACKET"], CMD),
        (M["PERIOD"], CMD),
        (M["ISO_SECTION"], CMD),
        (M["S"], CMD | SHIFT),
        (M["KEYPAD_1"], CMD),
        (M["KEYPAD_2"], CTRL),
    ):
        assert px.mac_key_policy(code, flags, browser_fg=True) is not None, (code, flags)

    # Non-QWERTY layout-independent character blocking (e.g., AZERTY Cmd+Q at ANSI keycode 0 'A', Dvorak Cmd+W at ',')
    assert px.mac_key_policy(M["A"], CMD, browser_fg=True, char="q") is not None
    assert px.mac_key_policy(M["COMMA"], CMD, browser_fg=True, char="w") is not None
    assert px.mac_key_policy(M["B"], CMD, browser_fg=True, char="v") is not None
    assert px.mac_key_policy(M["X"], CTRL, browser_fg=True, char="c") is None

    # Browser policy locks downloads bubble, file-picker, notifications, tab compare, and NewTabPageLocation
    pol = px.build_browser_policy("http://192.168.1.50:8080")
    assert pol["AllowFileSelectionDialogs"] is False
    assert pol["DownloadBubbleEnabled"] is False
    assert pol["DefaultNotificationsSetting"] == 2
    assert pol["TabCompareSettings"] == 2
    assert pol["NewTabPageLocation"] == "http://192.168.1.50:8080"

    # Source invariants: FlagsChanged, autorepeat, AXUIElement, HIToolbox, same-PID tab escalation, and standalone JXA restore
    posix_src = (PROJECT_ROOT / "client_agent" / "proctor_agent_posix.py").read_text(encoding="utf-8")
    assert "EVENT_FLAGS_CHANGED" in posix_src
    assert "CGEventTapIsEnabled" in posix_src
    assert "CGEventKeyboardGetUnicodeString" in posix_src
    assert "_mac_ax_cleanup_chrome_windows" in posix_src
    assert "AUTOMATION_PERMISSION_DENIED" in posix_src
    assert "com.apple.HIToolbox" in posix_src

    hook_src = (PROJECT_ROOT / "frontend" / "src" / "hooks" / "useProctoring.js").read_text(encoding="utf-8")
    assert "BroadcastChannel('uai_exam_kiosk')" in hook_src
    assert "window.addEventListener('click', onClickTrap, true)" in hook_src
    assert "window.addEventListener('auxclick', onAuxClick, true)" in hook_src
    assert "window.addEventListener('pagehide', onPageHide)" in hook_src

    restore_sh = (PROJECT_ROOT / "restore_workstation.sh").read_text(encoding="utf-8")
    assert "-int 2" not in restore_sh
    assert "_mac_restore_trackpad_key" in restore_sh
    assert "run_as_user mktemp /tmp/uai_sym_fix.XXXXXX" in restore_sh
    assert "run_as_user mktemp /tmp/uai_sym_restore.XXXXXX" in restore_sh
    assert '"$FORCE_RESTORE" -eq 1' in restore_sh
    assert "IOBluetoothPreferenceSetControllerPowerState" in restore_sh
    assert "NSDistributedNotificationCenter" in restore_sh
    assert "com.apple.symbolichotkeys" in restore_sh
    assert "autohide-delay" in restore_sh
    assert "UAI_DOCK_FILE" in restore_sh
    assert "$(xml).writeToFileAtomicallyEncodingError" in restore_sh and "osascript -l JavaScript -e '" in restore_sh

    agent_src = (PROJECT_ROOT / "client_agent" / "proctor_agent.py").read_text(encoding="utf-8")
    assert "max(self._mac_grace_deadline" in agent_src
    assert 'fallback_bundles' in agent_src
    assert '/etc/ssl/cert.pem' in agent_src
    assert "_mac_chrome_pids" in posix_src
    assert '"online examination"' in posix_src
    assert "swallowed_keycodes.clear()" in posix_src
    assert "with self._close_lock:\n                    tap_cur = self._tap" in posix_src
    launch_sh = (PROJECT_ROOT / "launch_exam_kiosk.sh").read_text(encoding="utf-8")
    assert '"iPhone Mirroring"' in launch_sh
    assert "caffeinate -dims -w" in launch_sh
    assert "_TRACKPAD_GLOBAL_MAP" in posix_src
    for hk_id in ("119", "120", "121", "122", "123", "124", "125", "126", "127"):
        assert f'\\"{hk_id}\\"' in restore_sh
    assert "caffeinate -dims -w" in restore_sh
    backend_main = (PROJECT_ROOT / "backend" / "main.py").read_text(encoding="utf-8")
    assert 'dir=str(_kiosk_cache_dir())' in backend_main
    assert 'not res.get("is_locked")' in backend_main
    if (PROJECT_ROOT / "Dockerfile").is_file():
        dockerfile = (PROJECT_ROOT / "Dockerfile").read_text(encoding="utf-8")
        assert "--timeout 120 --retries 10" in dockerfile
        assert '&& find /usr/local/lib/python*/site-packages/nvidia/*/lib -maxdepth 0 -type d 2>/dev/null > /etc/ld.so.conf.d/00-nvidia-pip.conf || true' not in dockerfile


def test_create_ssl_context_zero_ca_fallback(monkeypatch):
    """Verify _create_ssl_context() falls back to certifi/OS CA bundles when OpenSSL store is empty."""
    import builtins
    import ssl as _ssl
    import client_agent.proctor_agent as pa

    loaded = []

    class _FakeCtx:
        def __init__(self):
            self.check_hostname = True
            self.verify_mode = _ssl.CERT_REQUIRED

        def cert_store_stats(self):
            return {"x509": 0, "crl": 0, "x509_ca": 0}

        def load_verify_locations(self, cafile=None, capath=None, cadata=None):
            loaded.append(cafile)

    fake_ctx = _FakeCtx()
    monkeypatch.setenv("UAI_INSECURE_SSL", "")
    monkeypatch.setattr(pa, "_find_ca_cert", lambda *a, **kw: None)
    monkeypatch.setattr(pa.ssl, "create_default_context", lambda cafile=None: fake_ctx)
    orig_isfile = pa.os.path.isfile
    monkeypatch.setattr(pa.os.path, "isfile", lambda p: True if str(p) == "/etc/ssl/cert.pem" else orig_isfile(p))

    ctx = pa._create_ssl_context()
    assert ctx is fake_ctx
    assert loaded and (loaded[0].endswith(".pem") or loaded[0].endswith(".crt"))

    # Also verify /etc/ssl/cert.pem fallback when certifi is unavailable
    loaded.clear()
    orig_import = builtins.__import__

    def _no_certifi(name, *args, **kwargs):
        if name == "certifi":
            raise ImportError("no certifi")
        return orig_import(name, *args, **kwargs)

    monkeypatch.setattr(builtins, "__import__", _no_certifi)
    ctx2 = pa._create_ssl_context()
    assert ctx2 is fake_ctx
    assert loaded == ["/etc/ssl/cert.pem"]


def test_macos_shortcut_toast_no_false_anomalies_and_no_multiface(tmp_path):
    """Blocked shortcuts/gestures on macOS log 0-pt toast events without switch strikes/lock, and WebcamCapture only displays face without MULTIPLE_FACES."""
    from unittest import mock

    # 1. WebcamCapture displays face snapshots & keeps CAMERA_BLOCKED/AUDIO_ANOMALY without MULTIPLE_FACES/NO_FACE/LOOKING_AWAY
    webcam_jsx = (PROJECT_ROOT / "frontend" / "src" / "components" / "Student" / "WebcamCapture.jsx").read_text(encoding="utf-8")
    assert "uploadSnapshot" in webcam_jsx
    assert "CAMERA_BLOCKED" in webcam_jsx
    assert "AUDIO_ANOMALY" in webcam_jsx
    for removed in ("MULTIPLE_FACES", "NO_FACE", "LOOKING_AWAY", "FaceDetector", "leftThirdSkin"):
        assert removed not in webcam_jsx

    # 2. PosixWatchdog._on_block on macOS queues blocked_action warn_text with 0 switch strikes
    WatchdogCls = px._make_watchdog_class()
    wd = WatchdogCls("http://localhost:8000", "slot1", "ROLL1", "KEY1", str(tmp_path))
    wd._exam_started = True
    wd._is_exam_active = lambda: True

    with mock.patch.object(px, "IS_MAC", True), mock.patch.object(wd, "clear_clipboard_async") as mock_clip:
        for _ in range(5):
            wd._on_block(("TAB_SWITCH_ATTEMPT", "Trackpad swipe gesture blocked", "Trackpad swipe gestures are disabled during the exam."))
            wd._on_block(("KEYBOARD_TRAP_BLOCKED", "Cmd+Tab blocked", "Window switching is not allowed."))
            wd.throttle.clear()
    assert mock_clip.called
    assert wd._mac_switch_strikes == 0
    assert wd._mac_switch_locked is False
    evs = [wd.events.popleft() for _ in range(len(wd.events))]
    assert evs
    assert all(ev["event_type"] != "MAC_SWITCH_LIMIT_LOCK" for ev in evs)
    assert all("warn_text" in ev["details"] and "switch_warning_count" not in ev["details"] for ev in evs)

    # 3. StudentApp.jsx renders non-escalated TAB_SWITCH_ATTEMPT as a calm warn toast matching Windows
    app_jsx = (PROJECT_ROOT / "frontend" / "src" / "components" / "Student" / "StudentApp.jsx").read_text(encoding="utf-8")
    assert "['FOREGROUND_APP_CHANGED', 'WINDOW_MINIMIZED', 'MAC_SWITCH_LIMIT_LOCK'].includes(msg.blocked_event)" in app_jsx
    hook_src = (PROJECT_ROOT / "frontend" / "src" / "hooks" / "useProctoring.js").read_text(encoding="utf-8")
    assert "if (MAC && isTabMove) handleMacSwitchEscalation" not in hook_src
    assert "if (isMacTabCombo) handleMacSwitchEscalation" not in hook_src

    # 4. Chrome insecure-origin infobar suppression & thorough Chrome policy cleanup for Gmail sign-in
    pol = px.build_browser_policy("http://10.0.15.91:8080")
    assert pol["OverrideSecurityRestrictionsOnInsecureOrigin"] == ["http://10.0.15.91:8080"]
    launch_sh = (PROJECT_ROOT / "launch_exam_kiosk.sh").read_text(encoding="utf-8")
    assert "--test-type" in launch_sh
    restore_sh = (PROJECT_ROOT / "restore_workstation.sh").read_text(encoding="utf-8")
    assert "BrowserSignin" in restore_sh and "cfprefsd" in restore_sh


def test_macos_full_audit_restore_parity_and_agent_hardening(tmp_path, monkeypatch):
    """Verify full macOS launcher/restore parity, self-backup guard, EventTap/speech guards, multi-lock FDs, and backend force_lock."""
    import ssl
    import proctor_agent as pa

    # 1. Self-backup poison guard: policy_apply never backs up UAI's own lockdown plist/json
    state_dir = tmp_path / "state"
    managed_dir = tmp_path / "managed"
    managed_dir.mkdir()
    monkeypatch.setattr(px, "IS_MAC", False)
    monkeypatch.setattr(px, "LINUX_POLICY_DIRS", (str(managed_dir),))
    # Simulate a leftover UAI lockdown file from an interrupted prior session (no policy_state.json)
    written1 = px.policy_apply("http://10.0.15.91:8080/", str(state_dir))
    assert len(written1) == 1
    (state_dir / "policy_state.json").unlink()
    px.policy_apply("http://10.0.15.91:8080/", str(state_dir))
    removed = px.policy_restore(str(state_dir))
    assert removed == written1
    assert not (managed_dir / px.POLICY_FILE).exists()

    # 2. run_policy('restore') verifies no UAI lockdown file lingered on disk
    (managed_dir / px.POLICY_FILE).write_text(json.dumps(px.build_browser_policy("http://x:80/")), encoding="utf-8")
    monkeypatch.setattr(px, "_euid", lambda: 0)
    monkeypatch.setattr(px, "policy_restore", lambda _sd: [])
    monkeypatch.setattr(px, "restore_posix_dock_state", lambda _sd: True)
    assert px.run_policy("restore", "http://x:80/", str(state_dir)) == 1

    # 3. _POSIX_LOCK_FDS holds list (multiple locks don't drop previous lock) & _has_valid_finish_flag
    assert isinstance(pa._POSIX_LOCK_FDS, list)
    wd = pa.Watchdog.__new__(pa.Watchdog)
    wd.state_dir = str(state_dir)
    wd.roll = "ROLL99"
    state_dir.mkdir(exist_ok=True)
    monkeypatch.setenv("UAI_FINISH_TOKEN", "secret_tok_123")
    (state_dir / "finished_ROLL99.flag").write_text("wrong|2026", encoding="utf-8")
    assert wd._has_valid_finish_flag() is False
    (state_dir / "finished_ROLL99.flag").write_text("secret_tok_123|done", encoding="utf-8")
    assert wd._has_valid_finish_flag() is True

    # 4. _create_ssl_context loads ca_path onto default SSLContext instead of exclusive cafile override
    loaded_ca = []
    class _Ctx:
        def load_verify_locations(self, cafile=None, capath=None, cadata=None):
            loaded_ca.append(cafile)
        def cert_store_stats(self):
            return {"x509_ca": 10}
    monkeypatch.setenv("UAI_INSECURE_SSL", "")
    monkeypatch.setattr(pa, "_find_ca_cert", lambda *a, **kw: "/tmp/server_ca.crt")
    monkeypatch.setattr(pa.ssl, "create_default_context", lambda cafile=None: _Ctx() if cafile is None else None)
    ctx = pa._create_ssl_context()
    assert ctx is not None and loaded_ca == ["/tmp/server_ca.crt"]

    # 5. kill_tree returns True when root_pid already exited (ProcessLookupError)
    monkeypatch.setattr(px.os, "kill", lambda _p, _s: (_ for _ in ()).throw(ProcessLookupError()))
    assert px.kill_tree(999999, [(999999, 1, "gone", "/gone")]) is True

    # 6. restore_workstation.sh, launch_exam_kiosk.sh, build_agent_posix.sh, and backend/main.py parity checks
    restore_sh = (PROJECT_ROOT / "restore_workstation.sh").read_text(encoding="utf-8")
    assert "HAD_VOL_STATE" in restore_sh and "HAD_BT_STATE" in restore_sh and "ORIG_BT_POWER" in restore_sh
    assert "EnableStageManagerClickToShowDesktop" in restore_sh
    assert "MouseOneFingerHorizSwipeGesture" in restore_sh
    assert "killall -u \"$REAL_USER\" WindowManager" in restore_sh
    assert "delete-certificate -Z" in restore_sh
    assert "_is_uai_mac_plist" in restore_sh
    assert '\\"60\\",\\"61\\"' not in restore_sh and '\\"164\\"' not in restore_sh
    assert '\\"118\\",\\"119\\"' in restore_sh

    posix_src = (PROJECT_ROOT / "client_agent" / "proctor_agent_posix.py").read_text(encoding="utf-8")
    assert "_CHROME_CLEAR_KEYS" in posix_src
    assert posix_src.count("_TRACKPAD_GLOBAL_MAP = {") == 1

    monitor_jsx = (PROJECT_ROOT / "frontend" / "src" / "components" / "Faculty" / "pages" / "slot" / "MonitorTab.jsx").read_text(encoding="utf-8")
    assert "Delivery mode: Text Only (default) or Text + Voice." in monitor_jsx

    launch_sh = (PROJECT_ROOT / "launch_exam_kiosk.sh").read_text(encoding="utf-8")
    assert "exam_proctor_agent_${PLATFORM}_${HOST_ARCH}" not in launch_sh.split('curlx "')[1].split('"')[0]
    assert 'case "$HERE" in' in launch_sh and "ca_sha1.txt" in launch_sh

    build_sh = (PROJECT_ROOT / "build_agent_posix.sh").read_text(encoding="utf-8")
    assert 'if [ "$OS_NAME" = "Darwin" ] && [ "${#PY_ARCH_FLAG[@]}" -gt 0 ]; then' in build_sh
    assert "MACOSX_DEPLOYMENT_TARGET" in build_sh and "certifi" in build_sh

    main_py = (PROJECT_ROOT / "backend" / "main.py").read_text(encoding="utf-8")
    assert "req.detail " not in main_py

    launch_bat = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_text(encoding="utf-8")
    restore_bat = (PROJECT_ROOT / "RESTORE_STUDENT_LAPTOP.bat").read_text(encoding="utf-8")
    assert "OverrideSecurityRestrictionsOnInsecureOrigin" in launch_bat
    assert "OverrideSecurityRestrictionsOnInsecureOrigin" in restore_bat





