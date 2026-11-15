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

import pytest

CLIENT_AGENT_DIR = Path(__file__).resolve().parent.parent / "client_agent"
sys.path.insert(0, str(CLIENT_AGENT_DIR))

import proctor_agent_posix as px  # noqa: E402

CMD, OPT, CTRL, SHIFT = px.MAC_CMD, px.MAC_OPT, px.MAC_CTRL, px.MAC_SHIFT
M, L = px.MAC, px.LX


# -----------------------------------------------------------------------------
# macOS key policy
# -----------------------------------------------------------------------------
@pytest.mark.parametrize("code,flags,fragment", [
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
])
def test_mac_blocked_shortcuts(code, flags, fragment):
    res = px.mac_key_policy(code, flags, browser_fg=True)
    assert res is not None, f"code {code} flags {flags:#x} should be blocked"
    assert fragment.lower() in res[1].lower()


@pytest.mark.parametrize("code,flags", [
    (M["C"], CMD), (M["Z"], CMD), (M["A"], CMD), (M["F"], CMD), (M["G"], CMD),  # normal editing
    (M["LEFT"], CMD), (M["RIGHT"], CMD),   # line start/end in the editor
    (M["LEFT"], OPT), (M["RIGHT"], OPT),   # word navigation
    (M["A"], 0), (M["SPACE"], 0), (M["RETURN"], 0), (M["TAB"], 0),
    (M["COMMA"], 0), (M["E"], OPT),         # Option-letter typing (accents)
    (M["RETURN"], CMD),                     # Cmd+Enter = run in the exam IDE
])
def test_mac_allowed_shortcuts(code, flags):
    assert px.mac_key_policy(code, flags, browser_fg=True) is None


def test_mac_save_and_paste_depend_on_browser_focus():
    assert px.mac_key_policy(M["S"], CMD, browser_fg=True) is None  # IDE "Save all"
    assert px.mac_key_policy(M["S"], CMD, browser_fg=False) is not None
    assert px.mac_key_policy(M["V"], CMD, browser_fg=True) is None  # in-editor paste (clipboard is flushed by the agent)
    assert px.mac_key_policy(M["V"], CMD, browser_fg=False)[0] == "CLIPBOARD_PASTE_BLOCKED"
    assert px.mac_key_policy(M["V"], CMD | OPT, browser_fg=True)[0] == "CLIPBOARD_PASTE_BLOCKED"


# -----------------------------------------------------------------------------
# Linux key policy
# -----------------------------------------------------------------------------
def lx(code, ctrl=False, shift=False, alt=False, meta=False, fg=True):
    return px.linux_key_policy(code, ctrl, shift, alt, meta, fg)


@pytest.mark.parametrize("kwargs,fragment", [
    (dict(code=L["LMETA"]), "Super"),
    (dict(code=L["RMETA"]), "Super"),
    (dict(code=L["D"], meta=True), "Super+key"),
    (dict(code=L["TAB"], alt=True), "Alt+Tab"),
    (dict(code=L["F4"], alt=True), "Alt+Function"),
    (dict(code=L["F3"], ctrl=True, alt=True), "Ctrl+Alt"),   # VT switch
    (dict(code=L["T"], ctrl=True, alt=True), "Ctrl+Alt"),    # open terminal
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
    (dict(code=115), "Media"),   # KEY_VOLUMEUP
    (dict(code=116), "Media"),   # KEY_POWER
])
def test_linux_blocked_shortcuts(kwargs, fragment):
    res = lx(**kwargs)
    assert res is not None, kwargs
    assert fragment.lower() in res[1].lower()


@pytest.mark.parametrize("kwargs", [
    dict(code=L["A"]), dict(code=L["SPACE"]), dict(code=L["ENTER"]), dict(code=L["BACKSPACE"]), dict(code=L["TAB"]),
    dict(code=L["C"], ctrl=True), dict(code=L["Z"], ctrl=True), dict(code=L["A"], ctrl=True), dict(code=L["F"], ctrl=True),
    dict(code=L["ENTER"], ctrl=True),          # run in the exam IDE
    dict(code=L["Q"]),                         # AltGr+Q (RALT is never a tracked modifier) must type a character
    dict(code=L["E"], shift=True), dict(code=L["LEFT"], ctrl=True), dict(code=L["F2"]), dict(code=L["F5"]),
])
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
        super().__init__(on_block=lambda r: self.blocked.append(r), is_browser_fg=lambda: True)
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
    g.key(L["TAB"], 2)   # auto-repeat
    g.key(L["TAB"], 0)
    g.key(L["LALT"], 0)
    forwarded = [(c, v) for _t, c, v in g.out]
    assert (L["TAB"], 1) not in forwarded and (L["TAB"], 2) not in forwarded and (L["TAB"], 0) not in forwarded
    assert forwarded == [(L["LALT"], 1), (L["LALT"], 0)]      # modifiers are never left stuck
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
    g.key(L["Q"], 1)   # AltGr+Q = '@' on many layouts
    assert (1, L["Q"], 1) in g.out and not g.blocked


def test_guard_passes_syn_events_through():
    g = RecordingGuard()
    g._handle(px.EV_SYN, 0, 0)
    assert g.out == [(px.EV_SYN, 0, 0)]


# -----------------------------------------------------------------------------
# process matching
# -----------------------------------------------------------------------------
@pytest.mark.parametrize("name,path", [
    ("discord", ""), ("Discord", "/opt/discord/Discord"), ("firefox", "/usr/lib/firefox/firefox"), ("slack", ""),
    ("code", "/usr/share/code/code"), ("anydesk", ""), ("obs", ""), ("teamviewer", ""), ("claude", ""),
    ("Electron", "/Applications/Visual Studio Code.app/Contents/MacOS/Electron"),
    ("Messages", "/System/Applications/Messages.app/Contents/MacOS/Messages"),
    ("Safari", "/Applications/Safari.app/Contents/MacOS/Safari"),
    ("Slack Helper", "/Applications/Slack.app/Contents/Frameworks/Slack Helper.app/Contents/MacOS/Slack Helper"),
    ("ngrok", "/usr/local/bin/ngrok"),
    ("cloudflared", "/usr/bin/cloudflared"),
    ("socat", "/usr/bin/socat"),
    ("localtunnel", ""),
])
def test_blacklisted_processes_are_matched(name, path):
    assert px.is_blacklisted_posix(name, path), (name, path)


@pytest.mark.parametrize("name,path", [
    ("chrome", "/opt/google/chrome/chrome"), ("Google Chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
    ("Google Chrome Helper", "/Applications/Google Chrome.app/Contents/Frameworks/Google Chrome Helper.app/Contents/MacOS/Google Chrome Helper"),
    ("msedge", "/opt/microsoft/msedge/msedge"), ("chromium", "/usr/lib/chromium/chromium"),
    ("python3", "/usr/bin/python3"), ("bash", "/bin/bash"), ("sudo", "/usr/bin/sudo"), ("systemd", "/sbin/init"),
    ("paste", "/usr/bin/paste"),            # coreutils - must never be mistaken for the macOS "Paste" app
    ("mail", "/usr/bin/mail"), ("tor", "/usr/bin/tor"), ("peek", ""),
    ("Terminal", "/System/Applications/Utilities/Terminal.app/Contents/MacOS/Terminal"),
    ("", ""),
    # macOS system app background extension workers — they have .app paths but must never be killed
    ("com.apple.Notes.WidgetExtension", "/System/Applications/Notes.app/Contents/PlugIns/com.apple.Notes.WidgetExtension.appex/Contents/MacOS/com.apple.Notes.WidgetExtension"),
    ("SafariWidgetExtension", "/System/Volumes/Preboot/Cryptexes/App/System/Applications/Safari.app/Contents/PlugIns/SafariWidgetExtension.appex/Contents/MacOS/SafariWidgetExtension"),
    ("ScreenshotControls", "/System/Applications/Utilities/Screenshot.app/Contents/PlugIns/ScreenshotControls.appex/Contents/MacOS/ScreenshotControls"),
    ("Messages Assistant Extension", "/System/Applications/Messages.app/Contents/PlugIns/Messages Assistant Extension.appex/Contents/MacOS/Messages Assistant Extension"),
])
def test_safe_processes_are_never_matched(name, path):
    assert not px.is_blacklisted_posix(name, path), (name, path)


def test_mac_only_names_match_bundles_but_not_bare_executables():
    assert px.is_blacklisted_posix("Paste", "/Applications/Paste.app/Contents/MacOS/Paste")
    assert not px.is_blacklisted_posix("paste", "")


def test_protected_pids_cover_self_and_pid1():
    import os
    procs = [(1, 0, "init", ""), (50, 1, "bash", ""), (os.getpid(), 50, "python3", ""), (900, 1, "discord", "")]
    keep = px.protected_pids(procs)
    assert {1, 50, os.getpid()} <= keep and 900 not in keep


# -----------------------------------------------------------------------------
# browser lock-down policies
# -----------------------------------------------------------------------------
def test_server_origin():
    assert px.server_origin("http://10.0.0.5:8000/") == "http://10.0.0.5:8000"
    assert px.server_origin("https://exam.lab.local/path?q=1") == "https://exam.lab.local"
    assert px.server_origin("not a url") == ""


def test_browser_policy_contents():
    pol = px.build_browser_policy("http://10.0.0.5:8000/")
    assert pol["DeveloperToolsAvailability"] == 2
    assert pol["URLBlocklist"] == ["*"] and pol["URLAllowlist"] == ["http://10.0.0.5:8000"]
    assert pol["IncognitoModeAvailability"] == 1 and pol["BrowserGuestModeEnabled"] is False
    assert pol["ExtensionInstallBlocklist"] == ["*"]


def test_linux_policy_apply_and_restore(tmp_path, monkeypatch):
    chrome_top = tmp_path / "etc" / "opt" / "chrome"
    chrome_top.mkdir(parents=True)
    dirs = (str(chrome_top / "policies" / "managed"), str(tmp_path / "etc" / "chromium" / "policies" / "managed"))
    monkeypatch.setattr(px, "IS_MAC", False)
    monkeypatch.setattr(px, "LINUX_POLICY_DIRS", dirs)
    state = tmp_path / "state"
    written = px.policy_apply("http://10.0.0.5:8000/", str(state))
    assert len(written) == 1 and written[0].endswith(px.POLICY_FILE)   # chromium is not installed -> untouched
    data = json.loads(Path(written[0]).read_text())
    assert data["URLAllowlist"] == ["http://10.0.0.5:8000"]
    assert json.loads((state / "policy_state.json").read_text())["written"] == written
    removed = px.policy_restore(str(state))
    assert removed == written and not Path(written[0]).exists()
    assert px.policy_restore(str(state)) == []   # idempotent


def test_mac_policy_apply_and_restore(tmp_path, monkeypatch):
    plists = (str(tmp_path / "Managed Preferences" / "com.google.Chrome.plist"), str(tmp_path / "Managed Preferences" / "com.microsoft.Edge.plist"))
    monkeypatch.setattr(px, "IS_MAC", True)
    monkeypatch.setattr(px, "MAC_POLICY_PLISTS", plists)
    monkeypatch.setattr(px, "_run", lambda *a, **k: (0, ""))   # no killall cfprefsd
    written = px.policy_apply("https://exam.lab.local/", str(tmp_path / "state"))
    assert sorted(written) == sorted(plists)
    with open(plists[0], "rb") as fh:
        assert plistlib.load(fh)["URLAllowlist"] == ["https://exam.lab.local"]
    assert sorted(px.policy_restore(str(tmp_path / "state"))) == sorted(plists)


def test_policy_requires_root(monkeypatch, capsys):
    monkeypatch.setattr(px, "_euid", lambda: 1000)
    assert px.run_policy("apply", "http://x/", "/tmp/none") == 1
    assert "root" in capsys.readouterr().out


# -----------------------------------------------------------------------------
# helpers
# -----------------------------------------------------------------------------
def test_app_bundle_name():
    assert px.app_bundle_name("/Applications/Visual Studio Code.app/Contents/MacOS/Electron") == "visual studio code"
    assert px.app_bundle_name("/usr/bin/python3") == ""


def test_kill_tree_orders_children_before_parent(monkeypatch):
    killed = []
    monkeypatch.setattr(px.os, "kill", lambda pid, sig: killed.append(pid))
    procs = [(10, 1, "a", ""), (11, 10, "b", ""), (12, 11, "c", ""), (99, 1, "other", "")]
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
    wd = px.make_watchdog("http://localhost:8000", "slot-1", "ROLL1", "key", str(tmp_path))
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
    assert "com.apple.driver.AppleBluetoothMultitouch.trackpad" in WatchdogClass._TRACKPAD_DOMAINS


@posix_only
def test_macos_trackpad_lock_and_restore_cycle(tmp_path):
    """Verify that _dock_lock and _dock_restore save and restore trackpad gesture preferences."""
    if sys.platform != "darwin":
        pytest.skip("macOS-only live defaults test")

    import proctor_agent
    sys.modules.setdefault("proctor_agent", proctor_agent)
    wd = px.make_watchdog("http://localhost:8000", "slot-1", "ROLL1", "key", str(tmp_path))

    state_file = tmp_path / "dock_state.json"
    # Call _dock_lock
    wd._dock_lock()
    assert state_file.is_file(), "dock_state.json should be written by _dock_lock"
    saved = json.loads(state_file.read_text())
    assert "com.apple.AppleMultitouchTrackpad:TrackpadThreeFingerHorizSwipeGesture" in saved
    assert "dock:mcx-expose-disabled" in saved

    # Verify defaults were written to 0
    rc, val = px._run(["defaults", "read", "com.apple.AppleMultitouchTrackpad", "TrackpadThreeFingerHorizSwipeGesture"])
    assert rc == 0 and val.strip() == "0"

    # Call _dock_restore
    wd._dock_restore()
    assert not state_file.exists(), "dock_state.json should be unlinked after restore"
    assert wd._dock_saved == {}
