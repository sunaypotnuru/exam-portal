"""
===============================================================================
UAI LAB EXAMINATIONS — WINDOWS OS SECURITY WATCHDOG AGENT (v7)
===============================================================================
Runs on the student workstation next to the kiosk browser (started by
launch_exam_kiosk.bat with Administrator rights). Standard library only.

Enforcement
  * Low-level keyboard hook: blocks Alt+Tab, Win key combos, Alt+Esc,
    Ctrl+Esc, Ctrl+Shift+Esc, Alt+F4, Alt+Space, PrintScreen, Win+Shift+S,
    F12 / Ctrl+Shift+I/J/C (DevTools), Ctrl+V / Ctrl+X / Shift+Insert
  * Kills prohibited applications (AI tools, IDEs, remote desktop, screen
    recorders, chat apps, other browsers, VMs, debuggers, Task Manager)
  * Clears the clipboard every second

Detection (reported to the faculty portal in real time)
  * multiple monitors, remote-desktop sessions, virtual machines
  * any non-exam application coming to the foreground
  * USB storage devices being plugged in
  * agent start / clean stop (being killed is detected server-side when the
    5-second heartbeat stops)

The agent exits automatically (releasing every hook) as soon as the server
reports that the candidate has submitted or the exam was concluded.
===============================================================================
"""

from __future__ import annotations

import argparse
import getpass
import json
import os
import platform
import socket
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from collections import deque
from typing import Any, Dict, List, Optional

AGENT_VERSION = "7.0.0"
IS_WINDOWS = sys.platform == "win32"

if IS_WINDOWS:
    import ctypes
    from ctypes import wintypes

    user32 = ctypes.WinDLL("user32", use_last_error=True)
    kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)

# -----------------------------------------------------------------------------
# Policy lists
# -----------------------------------------------------------------------------
BLACKLIST_PROCESSES = {
    # task managers / process tools
    "taskmgr.exe", "procexp.exe", "procexp64.exe", "processhacker.exe", "systeminformer.exe", "perfmon.exe", "resmon.exe",
    # AI assistants & AI IDEs
    "chatgpt.exe", "claude.exe", "copilot.exe", "gemini.exe", "perplexity.exe", "cursor.exe", "windsurf.exe",
    "tabnine.exe", "codeium.exe", "github-copilot.exe", "ollama.exe", "ollama app.exe", "lmstudio.exe", "lm studio.exe",
    "jan.exe", "gpt4all.exe", "msty.exe", "antigravity.exe", "kiro.exe", "trae.exe", "zed.exe",
    # editors / IDEs (the exam IDE is in the browser)
    "code.exe", "code - insiders.exe", "vscodium.exe", "devenv.exe", "idea64.exe", "idea.exe", "pycharm64.exe",
    "pycharm.exe", "clion64.exe", "webstorm64.exe", "datagrip64.exe", "rider64.exe", "eclipse.exe", "netbeans64.exe",
    "notepad++.exe", "sublime_text.exe", "atom.exe", "spyder.exe", "jupyter-notebook.exe", "jupyter-lab.exe",
    "anaconda-navigator.exe", "thonny.exe", "codeblocks.exe", "devcpp.exe", "dbeaver.exe", "mysqlworkbench.exe",
    "ssms.exe", "pgadmin4.exe", "heidisql.exe", "postman.exe", "notepad.exe", "wordpad.exe", "winword.exe",
    "onenote.exe", "obsidian.exe", "notion.exe",
    # remote desktop & screen sharing
    "anydesk.exe", "teamviewer.exe", "teamviewer_service.exe", "tvnserver.exe", "winvnc.exe", "rustdesk.exe",
    "parsec.exe", "ammyy.exe", "ammyy_admin.exe", "logmein.exe", "mstsc.exe", "vncviewer.exe", "ultraviewer.exe",
    "ultraviewer_desktop.exe", "supremo.exe", "tightvnc.exe", "realvnc.exe", "splashtop.exe", "srstreamer.exe",
    "dwagent.exe", "jumpdesktop.exe", "chrome_remote_desktop_host.exe", "remoting_host.exe", "quickassist.exe",
    # screen recording / capture
    "obs64.exe", "obs32.exe", "obs.exe", "camtasia.exe", "bandicam.exe", "streamlabs obs.exe", "xsplit.core.exe",
    "fraps.exe", "sharex.exe", "lightshot.exe", "greenshot.exe", "snagit32.exe", "snagiteditor.exe", "loom.exe",
    "snippingtool.exe", "screenclippinghost.exe", "screensketch.exe",
    # communication
    "discord.exe", "telegram.exe", "whatsapp.exe", "slack.exe", "skype.exe", "teams.exe", "ms-teams.exe",
    "zoom.exe", "signal.exe", "element.exe", "viber.exe", "wechat.exe", "line.exe", "messenger.exe",
    # other browsers (the kiosk uses Chrome or Edge)
    "firefox.exe", "brave.exe", "opera.exe", "opera_gx.exe", "vivaldi.exe", "tor.exe", "iexplore.exe", "arc.exe",
    "comet.exe", "dia.exe",
    # debuggers / sniffers / cheat tools
    "cheatengine-x86_64.exe", "cheatengine.exe", "x64dbg.exe", "x32dbg.exe", "ida64.exe", "ida.exe", "ollydbg.exe",
    "wireshark.exe", "fiddler.exe", "fiddler everywhere.exe", "httpdebuggerui.exe", "charles.exe", "autohotkey.exe",
    "autohotkey64.exe", "autohotkeyu64.exe",
    # virtual machines
    "vmware.exe", "vmplayer.exe", "virtualbox.exe", "virtualboxvm.exe", "qemu-system-x86_64.exe",
    # virtual displays / cameras
    "spacedesk.exe", "spacedeskservice.exe", "duetdisplay.exe", "splashtopwiredxdisplay.exe",
    # interview / exam cheating assistants and more AI desktop apps
    "cluely.exe", "interviewcoder.exe", "leetcode wizard.exe", "finalroundai.exe", "parakeetai.exe", "chatbox.exe",
    "cherry studio.exe", "cherrystudio.exe", "warp.exe", "grok.exe", "deepseek.exe", "kimi.exe", "doubao.exe", "qwen.exe",
    "poe.exe", "boltai.exe", "raycast.exe", "monica.exe", "sider.exe", 
    # phone mirroring / file sharing / clipboard sync
    "scrcpy.exe", "airdroid.exe",
    "localsend.exe", "snapdrop.exe", "pushbullet.exe", "ditto.exe", "clipclip.exe", "clipboardfusion.exe", 
    # more remote-control tools
    "todesk.exe", "sunloginclient.exe", "awesun.exe", "gotomypc.exe", "screenconnect.clientservice.exe",
    "screenconnect.windowsclient.exe", "connectwisecontrol.client.exe", "radmin.exe", "rview.exe", "nomachine.exe",
    "nxplayer.exe", "zoomit.exe", "zoomit64.exe", "chromoting.exe", "meshagent.exe", "hoptodesk.exe", "remotepc.exe",
    # Windows game bar / recorders / Recall-style capture
    "gamebar.exe", "gamebarpresencewriter.exe", "gamebarftserver.exe", "nvsphelper64.exe", "nvidia share.exe",
    "radeonsoftware.exe", "outplayed.exe", "screenrec.exe", "flashback.exe", "screentogif.exe",
    # shells, subsystems, registry and admin consoles a student could use to cheat or undo the lockdown
    "wsl.exe", "wslhost.exe", "bash.exe", "regedit.exe", "mmc.exe", "docker desktop.exe", "wox.exe", 
    # virtualisation helpers
    "vmware-vmx.exe", "vmware-hostd.exe", "vboxheadless.exe", "vboxsvc.exe", "windowssandbox.exe", "windowssandboxclient.exe", "virt-manager.exe", "genymotion.exe", "bluestacks.exe",
    "hd-player.exe", "nox.exe", "ldplayer.exe",
    # extra editors / IDEs / notebooks / drawing tools
    "mspaint.exe", "paintdotnet.exe", "gimp-2.10.exe", "notepad3.exe", "geany.exe", "brackets.exe", "lighttable.exe",
    "androidstudio64.exe", "studio64.exe", "xcode.exe", "rubymine64.exe", "goland64.exe", "phpstorm64.exe",
    "jupyter.exe", "rstudio.exe", "matlab.exe", "mathematica.exe", "wolframalpha.exe", "photomath.exe", "geogebra.exe",
    "stickynotes.exe", "thunderbird.exe", "excel.exe", "powerpnt.exe", "acrord32.exe", "acrobat.exe", "foxitreader.exe", "sumatrapdf.exe",
}

# Words that must never appear in the title of a browser window during the exam. The exam itself runs in a
# kiosk window titled "UAI Lab Examinations", so any other window carrying one of these is an unauthorised site.
BLACKLIST_WINDOW_TITLES = (
    "chatgpt", "openai", "gemini", "bard", "claude", "anthropic", "copilot", "perplexity", "deepseek", "grok",
    "mistral", "le chat", "poe.com", "character.ai", "huggingface", "hugging face", "phind", "you.com", "blackbox ai",
    "stack overflow", "stackoverflow", "geeksforgeeks", "w3schools", "leetcode", "hackerrank", "codeforces",
    "programiz", "tutorialspoint", "javatpoint", "github", "gitlab", "replit", "onlinegdb", "jdoodle", "codepen",
    "jsfiddle", "godbolt", "quora", "chegg", "coursehero", "brainly", "whatsapp", "telegram web", "discord",
    "google drive", "google docs", "onedrive", "dropbox", "pastebin", "gist.github", "colab", "kaggle", "jupyter",
    "google search", "- google search", "bing", "duckduckgo", "youtube", "reddit", "instagram", "facebook", "twitter",
    "mail -", "gmail", "outlook", "extensions", "developer tools", "devtools", "incognito", "inprivate",
)

FOREGROUND_ALLOWED = {
    "chrome.exe", "msedge.exe", "python.exe", "pythonw.exe", "py.exe", "conhost.exe", "cmd.exe",
    "windowsterminal.exe", "openconsole.exe", "lockapp.exe", "logonui.exe", "consent.exe",
    "shellexperiencehost.exe", "searchhost.exe", "startmenuexperiencehost.exe", "textinputhost.exe",
    "applicationframehost.exe", "explorer.exe", "dwm.exe", "",
}

_speech_lock = threading.Lock()
_last_speech = 0.0


def speak(text: str) -> None:
    """Audible warning via Windows SAPI (throttled)."""
    global _last_speech
    if not IS_WINDOWS:
        return
    with _speech_lock:
        if time.time() - _last_speech < 4.0:
            return
        _last_speech = time.time()

    def worker():
        safe = text.replace('"', "").replace("'", "")
        cmd = f"Add-Type -AssemblyName System.Speech; $s=New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.Volume=100; $s.Speak('{safe}')"
        try:
            subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", cmd],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        except Exception:
            pass

    threading.Thread(target=worker, daemon=True).start()


# -----------------------------------------------------------------------------
# HTTP helper
# -----------------------------------------------------------------------------
def post_json(url: str, payload: Dict[str, Any], timeout: float = 6.0) -> Dict[str, Any]:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json", "User-Agent": f"UAI-Agent/{AGENT_VERSION}"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8") or "{}")


# -----------------------------------------------------------------------------
# Windows keyboard hook
# -----------------------------------------------------------------------------
WH_KEYBOARD_LL = 13
WM_KEYDOWN, WM_SYSKEYDOWN = 0x0100, 0x0104
VK = {"TAB": 0x09, "RETURN": 0x0D, "ESCAPE": 0x1B, "SPACE": 0x20, "LWIN": 0x5B, "RWIN": 0x5C, "F4": 0x73, "F12": 0x7B,
      "SNAPSHOT": 0x2C, "INSERT": 0x2D, "SHIFT": 0x10, "CONTROL": 0x11, "MENU": 0x12, "APPS": 0x5D}

_agent: Optional["Watchdog"] = None
_hook_handle = None
_hook_thread_id = 0
WM_QUIT = 0x0012

if IS_WINDOWS:
    class KBDLLHOOKSTRUCT(ctypes.Structure):
        _fields_ = [("vkCode", wintypes.DWORD), ("scanCode", wintypes.DWORD), ("flags", wintypes.DWORD),
                    ("time", wintypes.DWORD), ("dwExtraInfo", ctypes.c_void_p)]

    LRESULT = ctypes.c_ssize_t
    HOOKPROC = ctypes.WINFUNCTYPE(LRESULT, ctypes.c_int, wintypes.WPARAM, wintypes.LPARAM)
    user32.CallNextHookEx.argtypes = [ctypes.c_void_p, ctypes.c_int, wintypes.WPARAM, wintypes.LPARAM]
    user32.CallNextHookEx.restype = LRESULT
    user32.SetWindowsHookExW.argtypes = [ctypes.c_int, HOOKPROC, wintypes.HINSTANCE, wintypes.DWORD]
    user32.SetWindowsHookExW.restype = ctypes.c_void_p
    user32.GetForegroundWindow.restype = wintypes.HWND
    user32.GetWindowThreadProcessId.argtypes = [wintypes.HWND, ctypes.POINTER(wintypes.DWORD)]
    kernel32.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
    kernel32.OpenProcess.restype = wintypes.HANDLE
    kernel32.CloseHandle.argtypes = [wintypes.HANDLE]
    kernel32.CloseHandle.restype = wintypes.BOOL
    kernel32.GetLogicalDrives.argtypes = []
    kernel32.GetLogicalDrives.restype = wintypes.DWORD
    kernel32.GetDriveTypeW.argtypes = [wintypes.LPCWSTR]
    kernel32.GetDriveTypeW.restype = wintypes.UINT
    kernel32.GetModuleHandleW.argtypes = [wintypes.LPCWSTR]
    kernel32.GetModuleHandleW.restype = wintypes.HMODULE
    kernel32.GetCurrentThreadId.argtypes = []
    kernel32.GetCurrentThreadId.restype = wintypes.DWORD
    kernel32.CreateMutexW.argtypes = [ctypes.c_void_p, wintypes.BOOL, wintypes.LPCWSTR]
    kernel32.CreateMutexW.restype = wintypes.HANDLE
    kernel32.SetConsoleCtrlHandler.restype = wintypes.BOOL
    user32.GetAsyncKeyState.argtypes = [ctypes.c_int]
    user32.GetAsyncKeyState.restype = ctypes.c_short
    user32.GetSystemMetrics.argtypes = [ctypes.c_int]
    user32.GetSystemMetrics.restype = ctypes.c_int
    user32.GetWindowTextW.argtypes = [wintypes.HWND, wintypes.LPWSTR, ctypes.c_int]
    user32.GetWindowTextW.restype = ctypes.c_int
    user32.OpenClipboard.argtypes = [wintypes.HWND]
    user32.OpenClipboard.restype = wintypes.BOOL
    user32.EmptyClipboard.argtypes = []
    user32.EmptyClipboard.restype = wintypes.BOOL
    user32.CloseClipboard.argtypes = []
    user32.CloseClipboard.restype = wintypes.BOOL
    user32.GetMessageW.argtypes = [ctypes.POINTER(wintypes.MSG), wintypes.HWND, wintypes.UINT, wintypes.UINT]
    user32.GetMessageW.restype = ctypes.c_int
    user32.TranslateMessage.argtypes = [ctypes.POINTER(wintypes.MSG)]
    user32.TranslateMessage.restype = wintypes.BOOL
    user32.DispatchMessageW.argtypes = [ctypes.POINTER(wintypes.MSG)]
    user32.DispatchMessageW.restype = LRESULT
    user32.UnhookWindowsHookEx.argtypes = [ctypes.c_void_p]
    user32.UnhookWindowsHookEx.restype = wintypes.BOOL
    user32.PostThreadMessageW.argtypes = [wintypes.DWORD, wintypes.UINT, wintypes.WPARAM, wintypes.LPARAM]
    user32.PostThreadMessageW.restype = wintypes.BOOL
    WNDENUMPROC = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
    user32.EnumWindows.argtypes = [WNDENUMPROC, wintypes.LPARAM]
    user32.EnumWindows.restype = wintypes.BOOL
    user32.IsWindowVisible.argtypes = [wintypes.HWND]
    user32.IsWindowVisible.restype = wintypes.BOOL
    user32.IsIconic.argtypes = [wintypes.HWND]
    user32.IsIconic.restype = wintypes.BOOL
    user32.PostMessageW.argtypes = [wintypes.HWND, wintypes.UINT, wintypes.WPARAM, wintypes.LPARAM]
    user32.PostMessageW.restype = wintypes.BOOL
    user32.ShowWindow.argtypes = [wintypes.HWND, ctypes.c_int]
    user32.ShowWindow.restype = wintypes.BOOL
    user32.SetForegroundWindow.argtypes = [wintypes.HWND]
    user32.SetForegroundWindow.restype = wintypes.BOOL
    user32.BringWindowToTop.argtypes = [wintypes.HWND]
    user32.BringWindowToTop.restype = wintypes.BOOL
    kernel32.QueryFullProcessImageNameW.argtypes = [wintypes.HANDLE, wintypes.DWORD, wintypes.LPWSTR, ctypes.POINTER(wintypes.DWORD)]


# -----------------------------------------------------------------------------
# System volume (Core Audio, IAudioEndpointVolume) - kept at 100 % and unmuted
# -----------------------------------------------------------------------------
class _AudioVolume:
    """Reads / forces the master volume of the default playback device.
    All COM calls go through the raw vtable, so no third-party package is needed."""

    _CLSID = "BCDE0395-E52F-467C-8E3D-C4579291692E"   # MMDeviceEnumerator
    _IID_ENUM = "A95664D2-9614-4F35-A746-DE8DB63617E6"  # IMMDeviceEnumerator
    _IID_VOL = "5CDF2C82-841E-4546-9722-0CF74078229A"   # IAudioEndpointVolume

    def __init__(self) -> None:
        self._ready = False

    @staticmethod
    def _guid(text: str):
        import uuid

        class GUID(ctypes.Structure):
            _fields_ = [("a", ctypes.c_ulong), ("b", ctypes.c_ushort), ("c", ctypes.c_ushort), ("d", ctypes.c_ubyte * 8)]

        u = uuid.UUID(text)
        return GUID(u.time_low, u.time_mid, u.time_hi_version, (ctypes.c_ubyte * 8)(*u.bytes[8:]))

    @staticmethod
    def _call(ptr, index: int, *args_with_types):
        vtbl = ctypes.cast(ctypes.c_void_p(ptr), ctypes.POINTER(ctypes.c_void_p))[0]
        fn = ctypes.cast(ctypes.c_void_p(vtbl), ctypes.POINTER(ctypes.c_void_p))[index]
        types = [t for t, _ in args_with_types]
        proto = ctypes.WINFUNCTYPE(ctypes.c_long, ctypes.c_void_p, *types)
        hr = proto(fn)(ptr, *[v for _, v in args_with_types])
        if hr != 0:
            raise OSError(f"COM call {index} failed (HRESULT {hr & 0xFFFFFFFF:#x})")

    def _open(self):
        ole32 = ctypes.OleDLL("ole32")
        if not self._ready:
            ole32.CoInitializeEx(None, 0)  # COINIT_MULTITHREADED, once per thread (one loop thread uses this)
            self._ready = True
        clsid, iid_enum, iid_vol = self._guid(self._CLSID), self._guid(self._IID_ENUM), self._guid(self._IID_VOL)
        enum = ctypes.c_void_p()
        ole32.CoCreateInstance(ctypes.byref(clsid), None, 23, ctypes.byref(iid_enum), ctypes.byref(enum))
        dev, vol = ctypes.c_void_p(), ctypes.c_void_p()
        try:
            self._call(enum.value, 4, (ctypes.c_int, 0), (ctypes.c_int, 0), (ctypes.POINTER(ctypes.c_void_p), ctypes.byref(dev)))  # GetDefaultAudioEndpoint(eRender, eConsole)
            self._call(dev.value, 3, (ctypes.c_void_p, ctypes.addressof(iid_vol)), (ctypes.c_ulong, 23), (ctypes.c_void_p, None), (ctypes.POINTER(ctypes.c_void_p), ctypes.byref(vol)))  # Activate
        finally:
            for p in (dev, enum):
                if p.value:
                    self._call(p.value, 2)  # Release
        return vol

    def get(self):
        """-> (level 0..1, muted)"""
        vol = self._open()
        try:
            level, muted = ctypes.c_float(), ctypes.c_int()
            self._call(vol.value, 9, (ctypes.POINTER(ctypes.c_float), ctypes.byref(level)))   # GetMasterVolumeLevelScalar
            self._call(vol.value, 15, (ctypes.POINTER(ctypes.c_int), ctypes.byref(muted)))    # GetMute
            return float(level.value), bool(muted.value)
        finally:
            self._call(vol.value, 2)

    def force_full(self) -> None:
        vol = self._open()
        try:
            self._call(vol.value, 7, (ctypes.c_float, 1.0), (ctypes.c_void_p, None))  # SetMasterVolumeLevelScalar(1.0)
            self._call(vol.value, 14, (ctypes.c_int, 0), (ctypes.c_void_p, None))     # SetMute(FALSE)
        finally:
            self._call(vol.value, 2)


VOLUME_KEYS = (0xAD, 0xAE, 0xAF)  # mute, volume down, volume up


def _down(vk: int) -> bool:
    return bool(user32.GetAsyncKeyState(vk) & 0x8000)


def _keyboard_proc(n_code, w_param, l_param):
    if n_code >= 0 and w_param in (WM_KEYDOWN, WM_SYSKEYDOWN) and _agent is not None and _agent.enforcing:
        vk = ctypes.cast(l_param, ctypes.POINTER(KBDLLHOOKSTRUCT)).contents.vkCode
        alt, ctrl, shift = _down(VK["MENU"]), _down(VK["CONTROL"]), _down(VK["SHIFT"])
        win = _down(VK["LWIN"]) or _down(VK["RWIN"])
        blocked = None
        if vk in VOLUME_KEYS:
            return 1  # volume stays at 100 %: swallow the hardware keys silently
        if vk == VK["TAB"] and alt:
            blocked = ("KEYBOARD_TRAP_BLOCKED", "Alt+Tab blocked", "Window switching is not allowed.")
        elif vk in (VK["LWIN"], VK["RWIN"]) or win:
            if win and shift and vk == ord("S"):
                blocked = ("SCREENSHOT_ATTEMPT_BLOCKED", "Win+Shift+S blocked", "Screenshots are prohibited.")
            else:
                blocked = ("KEYBOARD_TRAP_BLOCKED", "Windows key blocked", "Windows shortcuts are disabled.")
        elif alt and vk in (VK["SPACE"], VK["RETURN"], VK["ESCAPE"], VK["F4"]):
            blocked = ("KEYBOARD_TRAP_BLOCKED", f"Alt+{vk:#x} blocked", "That shortcut is disabled.")
        elif ctrl and vk == VK["ESCAPE"]:
            blocked = ("KEYBOARD_TRAP_BLOCKED", "Ctrl+Esc / Ctrl+Shift+Esc blocked", "Task Manager is prohibited.")
        elif vk == VK["SNAPSHOT"]:
            blocked = ("SCREENSHOT_ATTEMPT_BLOCKED", "PrintScreen blocked", "Screenshots are prohibited.")
        elif vk == VK["F12"] or (ctrl and shift and vk in (ord("I"), ord("J"), ord("C"))) or (ctrl and vk == ord("U")):
            blocked = ("DEVTOOLS_ATTEMPT", "DevTools shortcut blocked (OS)", "Developer tools are prohibited.")
        elif (ctrl and not alt and vk in (ord("V"), ord("X"))) or (shift and vk == VK["INSERT"]):
            blocked = ("CLIPBOARD_PASTE_BLOCKED", "Paste/Cut shortcut blocked (OS)", "Pasting is prohibited.")
        elif vk == VK["TAB"] and ctrl:
            blocked = ("KEYBOARD_TRAP_BLOCKED", "Ctrl+Tab blocked", "Switching tabs is not allowed.")
        elif ctrl and not alt and vk in (ord("T"), ord("N"), ord("W")):
            blocked = ("KEYBOARD_TRAP_BLOCKED", f"Ctrl+{chr(vk)} blocked", "That shortcut is disabled.")
        elif vk == 0x7A:  # F11
            blocked = ("KEYBOARD_TRAP_BLOCKED", "F11 blocked", "Leaving full screen is not allowed.")
        elif vk == VK["APPS"]:
            blocked = ("KEYBOARD_TRAP_BLOCKED", "Context-menu key blocked", "")
        if blocked:
            _agent.report(blocked[0], blocked[1])
            if blocked[2]:
                speak(blocked[2])
            return 1
    return user32.CallNextHookEx(_hook_handle, n_code, w_param, l_param)


# -----------------------------------------------------------------------------
# Watchdog
# -----------------------------------------------------------------------------
class Watchdog:
    def __init__(self, server: str, slot_id: str, roll: str, key: str, state_dir: str):
        self.server = server.rstrip("/")
        self.slot_id = slot_id
        self.roll = roll.upper()
        self.key = key
        self.state_dir = state_dir
        self.running = True
        self.enforcing = True
        self.events: deque = deque(maxlen=500)
        self.throttle: Dict[str, float] = {}
        self.info: Dict[str, Any] = {"hostname": socket.gethostname(), "os": platform.platform(), "agent_version": AGENT_VERSION,
                                     "user": getpass.getuser(), "python": platform.python_version()}
        self._proc_ref = None
        self._last_fg = ""
        self._drives = self._removable_drives()
        self.vm_hint = self._detect_vm()

    # ---- reporting ---------------------------------------------------------
    def report(self, event_type: str, detail: str, throttle_s: float = 3.0, **extra) -> None:
        key = event_type + "|" + detail[:40]
        now = time.time()
        if now - self.throttle.get(key, 0) < throttle_s:
            return
        self.throttle[key] = now
        details = {"detail": detail, "agent_time": time.strftime("%Y-%m-%dT%H:%M:%S"), **extra}
        self.events.append({"event_type": event_type, "details": details})
        print(f"[{time.strftime('%H:%M:%S')}] {event_type}: {detail}")

    def heartbeat_loop(self) -> None:
        failures = 0
        while self.running:
            batch: List[Dict[str, Any]] = []
            while self.events and len(batch) < 20:
                batch.append(self.events.popleft())
            info = dict(self.info)
            info.update(self._live_info())
            try:
                resp = post_json(f"{self.server}/api/agent/heartbeat", {"slot_id": self.slot_id, "roll_number": self.roll, "agent_key": self.key, "info": info, "events": batch})
                failures = 0
                cmd = resp.get("command")
                if cmd == "exit":
                    print("[AGENT] Exam submitted / concluded — releasing workstation.")
                    self.report("AGENT_STOPPED_CLEANLY", "Exam finished; agent exiting.")
                    self._flush_final()
                    self._write_flag()
                    self.stop()
                    return
                if cmd == "locked":
                    speak("Your exam is locked. Contact the invigilator.")
            except urllib.error.HTTPError as exc:
                if exc.code == 401:
                    print("[AGENT] Server rejected agent key. Re-run the launcher.")
                for ev in reversed(batch):
                    self.events.appendleft(ev)
                failures += 1
            except Exception as exc:
                for ev in reversed(batch):
                    self.events.appendleft(ev)
                failures += 1
                if failures % 6 == 1:
                    print(f"[AGENT] server unreachable ({exc}); events queued: {len(self.events)}")
            time.sleep(5 if failures == 0 else min(10, 2 + failures))

    def _flush_final(self) -> None:
        try:
            post_json(f"{self.server}/api/agent/heartbeat", {"slot_id": self.slot_id, "roll_number": self.roll, "agent_key": self.key, "info": self.info, "events": list(self.events)[:20]}, timeout=4)
        except Exception:
            pass

    def _write_flag(self) -> None:
        try:
            os.makedirs(self.state_dir, exist_ok=True)
            with open(os.path.join(self.state_dir, f"finished_{self.roll}.flag"), "w") as fh:
                fh.write(time.strftime("%Y-%m-%d %H:%M:%S"))
        except OSError:
            pass

    # ---- detections -----------------------------------------------------------
    def _live_info(self) -> Dict[str, Any]:
        out: Dict[str, Any] = {}
        if IS_WINDOWS:
            try:
                out["monitors"] = int(user32.GetSystemMetrics(80))
                out["remote_session"] = bool(user32.GetSystemMetrics(0x1000))
            except Exception:
                pass
        out["foreground"] = self._last_fg
        out["vm"] = self.vm_hint
        return out

    @staticmethod
    def _detect_vm() -> str:
        if not IS_WINDOWS:
            return ""
        try:
            res = subprocess.run(["powershell", "-NoProfile", "-Command",
                                  "(Get-CimInstance Win32_ComputerSystem | Select-Object -ExpandProperty Model) + '|' + (Get-CimInstance Win32_ComputerSystem | Select-Object -ExpandProperty Manufacturer)"],
                                 capture_output=True, text=True, timeout=15, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
            text = (res.stdout or "").strip()
            low = text.lower()
            for marker in ("virtualbox", "vmware", "virtual machine", "kvm", "qemu", "hyper-v", "xen", "parallels", "bochs"):
                if marker in low:
                    return text
        except Exception:
            pass
        return ""

    @staticmethod
    def _process_name(pid: int) -> str:
        if not IS_WINDOWS or not pid:
            return ""
        handle = kernel32.OpenProcess(0x1000, False, pid)  # PROCESS_QUERY_LIMITED_INFORMATION
        if not handle:
            return ""
        try:
            buf = ctypes.create_unicode_buffer(1024)
            size = wintypes.DWORD(1024)
            if kernel32.QueryFullProcessImageNameW(handle, 0, buf, ctypes.byref(size)):
                return os.path.basename(buf.value).lower()
        finally:
            kernel32.CloseHandle(handle)
        return ""

    def _check_foreground(self) -> None:
        hwnd = user32.GetForegroundWindow()
        if not hwnd:
            return
        pid = wintypes.DWORD()
        user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
        name = self._process_name(pid.value)
        title_buf = ctypes.create_unicode_buffer(256)
        user32.GetWindowTextW(hwnd, title_buf, 256)
        self._last_fg = name
        if name not in FOREGROUND_ALLOWED:
            self.report("FOREGROUND_APP_CHANGED", f"'{name}' came to the foreground ({title_buf.value[:80]})", throttle_s=8, process=name)
            speak("Return to the examination window.")
            self._focus_exam_window()

    BROWSER_NAMES = {"chrome.exe", "msedge.exe"}

    def _browser_windows(self) -> list:
        """[(hwnd, minimised)] for visible top-level Chrome/Edge windows (the kiosk exam window)."""
        found: list = []

        def cb(hwnd, _lparam):
            try:
                if user32.IsWindowVisible(hwnd):
                    pid = wintypes.DWORD()
                    user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
                    if self._process_name(pid.value) in self.BROWSER_NAMES:
                        found.append((hwnd, bool(user32.IsIconic(hwnd))))
            except Exception:
                pass
            return True

        user32.EnumWindows(WNDENUMPROC(cb), 0)
        return found

    def _focus_exam_window(self, only_if_minimised: bool = False) -> bool:
        """Un-minimise and raise the exam browser. True if a minimised window had to be restored."""
        restored = False
        for hwnd, iconic in self._browser_windows():
            if iconic:
                user32.ShowWindow(hwnd, 9)  # SW_RESTORE
                restored = True
            if not only_if_minimised or iconic:
                user32.BringWindowToTop(hwnd)
                user32.SetForegroundWindow(hwnd)
        return restored

    def _close_blacklisted_browser_windows(self) -> None:
        """Close any extra Chrome/Edge window whose title names a blacklisted site (AI chat, Q&A, code sites...)."""
        titles: list = []

        def cb(hwnd, _lparam):
            try:
                if user32.IsWindowVisible(hwnd):
                    pid = wintypes.DWORD()
                    user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
                    if self._process_name(pid.value) in self.BROWSER_NAMES:
                        buf = ctypes.create_unicode_buffer(300)
                        user32.GetWindowTextW(hwnd, buf, 300)
                        titles.append((hwnd, buf.value))
            except Exception:
                pass
            return True

        user32.EnumWindows(WNDENUMPROC(cb), 0)
        for hwnd, title in titles:
            low = title.lower()
            if low.startswith("uai lab"):
                continue
            hit = next((w for w in BLACKLIST_WINDOW_TITLES if w in low), None)
            if hit:
                user32.PostMessageW(hwnd, 0x0010, 0, 0)  # WM_CLOSE
                self.report("BLACKLISTED_PROCESS_KILLED", f"Closed prohibited browser window ('{hit}'): {title[:60]}", throttle_s=5, process="browser-window")
                speak("Prohibited website closed.")
                self._focus_exam_window()

    @staticmethod
    def _removable_drives() -> set:
        if not IS_WINDOWS:
            return set()
        drives = set()
        mask = kernel32.GetLogicalDrives()
        for i in range(26):
            if mask & (1 << i):
                letter = f"{chr(65 + i)}:\\"
                if kernel32.GetDriveTypeW(letter) == 2:  # DRIVE_REMOVABLE
                    drives.add(letter)
        return drives

    def _scan_processes(self) -> None:
        try:
            out = subprocess.check_output(["tasklist", "/FO", "CSV", "/NH"], creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), timeout=10).decode("utf-8", errors="ignore")
        except Exception:
            return
        for line in out.splitlines():
            parts = [p.strip('"') for p in line.split('","')]
            if len(parts) < 2:
                continue
            name, pid = parts[0].strip('"').lower(), parts[1]
            if name in BLACKLIST_PROCESSES:
                subprocess.run(["taskkill", "/F", "/T", "/PID", pid], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                               creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
                self.report("BLACKLISTED_PROCESS_KILLED", f"Terminated prohibited application '{name}' (PID {pid})", throttle_s=5, process=name)
                speak(f"Prohibited application {name.replace('.exe', '')} has been closed.")

    def watchdog_loop(self) -> None:
        if self.vm_hint:
            self.report("VIRTUAL_MACHINE_DETECTED", f"Workstation appears to be a virtual machine: {self.vm_hint}", throttle_s=600)
        while self.running:
            try:
                if IS_WINDOWS:
                    monitors = user32.GetSystemMetrics(80)
                    if monitors > 1:
                        self.report("MULTIPLE_MONITORS_DETECTED", f"{monitors} displays connected", throttle_s=20)
                        speak("Multiple displays detected. Disconnect the second screen.")
                    if user32.GetSystemMetrics(0x1000):
                        self.report("REMOTE_SESSION_DETECTED", "Running inside a Remote Desktop session", throttle_s=60)
                    self._check_foreground()
                    self._close_blacklisted_browser_windows()
                    if self._focus_exam_window(only_if_minimised=True):
                        self.report("WINDOW_MINIMIZED", "The exam window was minimised and has been restored", throttle_s=5)
                        speak("Do not minimise the examination window.")
                    drives = self._removable_drives()
                    for d in drives - self._drives:
                        self.report("USB_STORAGE_CONNECTED", f"Removable drive {d} connected", throttle_s=30)
                        speak("USB storage devices are not allowed.")
                    self._drives = drives
                    self._scan_processes()
            except Exception as exc:
                print(f"[WATCHDOG] {exc}")
            time.sleep(1.5)

    @staticmethod
    def volume_step(audio, report) -> bool:
        """One enforcement pass. True if the volume had to be restored."""
        level, muted = audio.get()
        if muted or level < 0.99:
            audio.force_full()
            report("VOLUME_RESTORED", f"Volume was {'muted' if muted else str(round(level * 100)) + '%'}; set back to 100%")
            return True
        return False

    def volume_loop(self) -> None:
        if not IS_WINDOWS:
            return
        audio = _AudioVolume()
        warned = False
        while self.running:
            try:
                self.volume_step(audio, lambda t, d: self.report(t, d, throttle_s=10))
                warned = False
            except Exception as exc:
                if not warned:  # e.g. no audio device; report once, keep trying
                    print(f"[VOLUME] {exc}")
                    warned = True
            time.sleep(1.0)

    def clipboard_loop(self) -> None:
        while self.running and IS_WINDOWS:
            try:
                if user32.OpenClipboard(None):
                    user32.EmptyClipboard()
                    user32.CloseClipboard()
            except Exception:
                pass
            time.sleep(1.0)

    def keyboard_loop(self) -> None:
        global _hook_handle, _hook_thread_id
        if not IS_WINDOWS:
            return
        _hook_thread_id = int(kernel32.GetCurrentThreadId())
        self._proc_ref = HOOKPROC(_keyboard_proc)
        _hook_handle = user32.SetWindowsHookExW(WH_KEYBOARD_LL, self._proc_ref, kernel32.GetModuleHandleW(None), 0)
        if not _hook_handle:
            print(f"[HOOK] Could not install keyboard hook (error {ctypes.get_last_error()}). Run as Administrator.")
            return
        print("[HOOK] Keyboard hook installed.")
        msg = wintypes.MSG()
        try:
            while self.running and user32.GetMessageW(ctypes.byref(msg), None, 0, 0) > 0:
                user32.TranslateMessage(ctypes.byref(msg))
                user32.DispatchMessageW(ctypes.byref(msg))
        finally:
            # Unhook on the thread that installed the hook.
            if _hook_handle:
                try:
                    user32.UnhookWindowsHookEx(_hook_handle)
                except Exception:
                    pass
                _hook_handle = None

    # ---- lifecycle -------------------------------------------------------------
    def start(self) -> None:
        global _agent
        _agent = self
        print("=" * 78)
        print(f"  UAI LAB EXAMINATIONS — SECURITY AGENT v{AGENT_VERSION}")
        print(f"  Candidate : {self.roll}    Server: {self.server}")
        print("=" * 78)
        self.report("WATCHDOG_AGENT_ONLINE", f"Agent started on {self.info['hostname']}", throttle_s=0)
        speak("Exam security agent active.")
        for target in (self.heartbeat_loop, self.watchdog_loop, self.clipboard_loop, self.keyboard_loop, self.volume_loop):
            threading.Thread(target=target, daemon=True).start()
        if IS_WINDOWS:
            handler_type = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.DWORD)

            def on_console(event):
                self.report("AGENT_TERMINATED", f"Agent console closed (signal {event})", throttle_s=0)
                self._flush_final()
                return False

            self._console_handler = handler_type(on_console)
            kernel32.SetConsoleCtrlHandler(self._console_handler, True)
        try:
            while self.running:
                time.sleep(0.5)
        except KeyboardInterrupt:
            self.report("AGENT_TERMINATED", "Agent interrupted with Ctrl+C", throttle_s=0)
            self._flush_final()
            self.stop()

    def stop(self) -> None:
        self.running = False
        self.enforcing = False
        if IS_WINDOWS and _hook_thread_id:
            try:  # wake GetMessageW so the hook thread exits and unhooks itself
                user32.PostThreadMessageW(_hook_thread_id, WM_QUIT, 0, 0)
            except Exception:
                pass
            time.sleep(0.2)
        if IS_WINDOWS and _hook_handle:
            try:
                user32.UnhookWindowsHookEx(_hook_handle)
            except Exception:
                pass
        print("[AGENT] Stopped. All hooks released.")


def single_instance(name: str):
    if not IS_WINDOWS:
        return True
    kernel32.CreateMutexW(None, False, name)
    return ctypes.get_last_error() != 183  # ERROR_ALREADY_EXISTS


def main() -> None:
    p = argparse.ArgumentParser(description="UAI Lab Examinations security agent")
    p.add_argument("--server", "-s", default="http://localhost:8000")
    p.add_argument("--roll", "-r", default="")
    p.add_argument("--slot", default="")
    p.add_argument("--key", default="")
    p.add_argument("--lab", default="")
    p.add_argument("--state-dir", default=os.path.join(os.environ.get("ProgramData", os.path.expanduser("~")), "UAIExam"))
    args = p.parse_args()
    server = args.server.rstrip("/")

    roll, slot, key = args.roll.strip().upper(), args.slot.strip(), args.key.strip()
    if not (roll and slot and key):
        print("Register this workstation for the exam (ask the invigilator for the entry password).")
        lab = args.lab or input("Exam Lab ID (UAIEXAM-...): ").strip().upper()
        roll = roll or input("Your Roll Number: ").strip().upper()
        entry = getpass.getpass("Exam entry password: ")
        while True:
            try:
                res = post_json(f"{server}/api/agent/register", {"exam_lab_id": lab, "entry_password": entry, "roll_number": roll})
                slot, key, roll = res["slot_id"], res["agent_key"], res["roll_number"]
                print(f"[AGENT] Registered for {res.get('exam_title')}")
                break
            except urllib.error.HTTPError as exc:
                print(f"[AGENT] Registration failed: {exc.read().decode(errors='ignore')[:200]}")
                entry = getpass.getpass("Exam entry password (retry): ")
            except Exception as exc:
                print(f"[AGENT] Server unreachable ({exc}); retrying in 5s...")
                time.sleep(5)
        try:
            os.makedirs(args.state_dir, exist_ok=True)
            with open(os.path.join(args.state_dir, "session.txt"), "w") as fh:
                fh.write(f"{lab}\n{roll}\n")
        except OSError:
            pass

    if not single_instance(f"Global\\UAIExamAgent_{roll}"):
        print("[AGENT] Another agent instance is already running for this candidate.")
        return
    Watchdog(server, slot, roll, key, args.state_dir).start()


if __name__ == "__main__":
    main()
