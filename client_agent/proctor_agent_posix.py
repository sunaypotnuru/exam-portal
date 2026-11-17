"""
===============================================================================
UAI LAB EXAMINATIONS — macOS + LINUX SECURITY WATCHDOG AGENT (v7.3)
===============================================================================
POSIX counterpart of the Windows agent in proctor_agent.py. It plugs into the
same Watchdog base class (heartbeat, event queue, clean shutdown) and replaces
every Win32 call with the closest facility the host OS offers. Standard library
only; psutil / pyobjc are NOT required.

                       Windows            macOS                 Linux
  keyboard lock        WH_KEYBOARD_LL     CGEventTap (ctypes)   evdev grab + uinput
  process kill         ToolHelp32         ps / psutil           /proc / psutil
  foreground enforce   SetForegroundWnd   lsappinfo + open -a    xdotool (X11 only)
  clipboard flush      Win32 clipboard    pbcopy                xsel / xclip / wl-copy
  volume lock          Core Audio COM     osascript             pactl / wpctl
  speech               SAPI               say                   spd-say / espeak
  browser lockdown     registry policy    managed-prefs plist   /etc/*/policies JSON
  displays / VM / USB  Win32 + registry   Quartz / sysctl       /sys + DMI + /proc

What the OS does NOT allow (documented, reported to faculty as AGENT_CAPABILITIES
so nobody assumes more protection than exists):
  * macOS: no Task-Manager equivalent can be disabled without MDM. The keyboard
    tap needs the Accessibility permission, which the student could revoke -
    the tap then dies and the agent reports KEYBOARD_HOOK_UNAVAILABLE.
  * Linux/Wayland: no compositor-neutral API for "which window is focused", so
    foreground enforcement is X11-only. The evdev keyboard grab, process killer
    and browser policies work on both X11 and Wayland.
===============================================================================
"""

from __future__ import annotations

import ctypes
import ctypes.util
import json
import os
import platform
import plistlib
import re
import select
import shutil
import signal
import struct
import subprocess
import sys
import threading
import time
from typing import Any, Dict, List, Optional, Set, Tuple

IS_MAC = sys.platform == "darwin"
IS_LINUX = sys.platform.startswith("linux")
POSIX_AGENT_VERSION = "7.4.0"

try:  # optional accelerator
    import psutil
except ImportError:  # pragma: no cover
    psutil = None


def _core():
    """The Windows-agent module (shared Watchdog base, post_json, ...), however it was loaded."""
    mod = sys.modules.get("proctor_agent")
    if mod is None:
        import proctor_agent as mod  # type: ignore
    return mod


# =============================================================================
# Policy lists (lower-case executable / bundle names, no extension)
# =============================================================================
# Browsers that may run the exam. Never killed, never reported when in front.
EXAM_BROWSERS = {
    "chrome", "google-chrome", "google-chrome-stable", "google chrome", "google chrome helper",
    "chromium", "chromium-browser", "chromium-bin", "microsoft edge", "microsoft edge helper",
    "msedge", "microsoft-edge", "microsoft-edge-stable", "chrome_crashpad_handler",
}

BLACKLIST_POSIX = {
    # ---------------------------------------------------------------------------
    # AI assistants, AI-enabled editors, and AI desktop apps (v7.4 — 80+ entries)
    # ---------------------------------------------------------------------------
    "chatgpt", "claude", "cursor", "windsurf", "ollama", "ollama app", "lmstudio", "lm studio", "lm-studio",
    "gpt4all", "github-copilot", "antigravity", "trae", "zed", "zed-editor", "perplexity", "gemini",
    "deepseek", "grok", "cluely", "interviewcoder", "boltai", "msty", "kiro",
    # newer / niche AI tools that appeared after v7.3
    "chatbox", "cherry studio", "cherrystudio", "jan", "poe", "monica", "sider", "copilot",
    "kimi", "qwen", "doubao", "warp",                    # warp = AI-native terminal
    "finalroundai", "final round ai", "parakeetai", "parakeet",
    "leetcode wizard", "interviewai", "interview coder",
    "codeium", "tabnine", "continue",                   # AI autocomplete daemons
    "aider", "mentat", "void", "aide",                  # AI coding assistants
    "openai", "anthropic", "mistral",                   # standalone desktop clients
    "gpt4all", "dalai", "koboldcpp", "textgenwebui",    # local model runners
    "lm-studio", "llamafile", "llamacpp",               # more local LLMs
    "chatgpt-desktop", "claude-desktop",
    # ---------------------------------------------------------------------------
    # Editors / IDEs / notebooks / DB tools
    # ---------------------------------------------------------------------------
    "code", "code-insiders", "code - insiders", "visual studio code", "vscodium", "codium", "idea", "idea.sh",
    "pycharm", "pycharm.sh", "clion", "webstorm", "datagrip", "rider", "goland", "phpstorm", "rubymine",
    "android studio", "studio.sh", "eclipse", "netbeans", "sublime_text", "sublime text", "subl", "atom",
    "spyder", "jupyter-notebook", "jupyter-lab", "jupyter", "thonny", "codeblocks", "dbeaver", "mysql-workbench",
    "mysqlworkbench", "pgadmin4", "postman", "insomnia", "geany", "kate", "kwrite", "gedit", "mousepad",
    "gnome-text-editor", "textedit", "xcode", "bbedit", "brackets", "notepadqq", "obsidian", "notion",
    "rstudio", "matlab", "mathematica",
    # additional IDEs / editors not in v7.3
    "helix", "lapce", "fleet",                          # modern Rust-based editors
    "nova", "bbedit", "coderunner",                     # macOS-native editors
    "emacs", "vim", "gvim", "neovim", "nvim",           # terminal editors (GUI versions)
    "gedit", "pluma", "xed",                            # GNOME/MATE text editors
    "micro", "nano-editor",                             # terminal but GUI launchers
    "tableplus", "sequel-pro", "sequel pro", "sequel ace", "tableplus",
    "dbeaver", "heidisql", "pgadmin", "mysql workbench",
    "dbgate", "dbgateapp",                              # universal DB client
    "beekeeper studio", "beekeeper-studio",
    "r studio", "spyder3",
    "mathematica", "wolfram mathematica",
    "geogebra", "photomath",
    # ---------------------------------------------------------------------------
    # Remote access / screen sharing
    # ---------------------------------------------------------------------------
    "anydesk", "teamviewer", "teamviewerd", "tvnserver", "rustdesk", "parsec", "remmina", "vncviewer",
    "x11vnc", "xtightvncviewer", "krfb", "vino-server", "xrdp", "nomachine", "nxplayer", "ultraviewer",
    "todesk", "sunloginclient", "hoptodesk", "rdesktop", "xfreerdp", "chrome-remote-desktop-host",
    "screensharing", "screen sharing", "microsoft remote desktop", "jump desktop",
    # additional remote-control tools
    "awesun", "getscreen", "splashtop", "supremo", "logmein", "gotomypc",
    "screenconnect", "connectwise", "remotepc", "zoho assist", "zohoassist",
    "deskreen",                                         # turns any device into secondary screen
    "meshcentral", "meshagent",
    "dwagent", "ultraviewer", "ammyy", "ammyy admin",
    "quickassist", "remotely",                          # Windows Quick Assist (macOS may install)
    "tightvnc", "realvnc", "tigervnc",
    # ---------------------------------------------------------------------------
    # Recording / screen capture
    # ---------------------------------------------------------------------------
    "obs", "obs-studio", "simplescreenrecorder", "kazam", "vokoscreen", "vokoscreenng", "flameshot",
    "spectacle", "gnome-screenshot", "shutter", "ksnip", "screenflow", "camtasia", "cleanshot x", "snagit", "sharex",
    # additional
    "kap", "loom", "recordit", "gyroflow", "screenium",
    "screencastify",                                    # Chrome extension launcher
    "clipchamp", "apowerrec", "bandicam", "fraps",
    "xsplit", "streamlabs",
    "screenpresso", "lightshot",                        # screenshot tools
    "gyroflow", "shadowplay",                           # GPU-based capture
    "gyroflow toolbox",
    # ---------------------------------------------------------------------------
    # Communication
    # ---------------------------------------------------------------------------
    "discord", "slack", "teams", "teams-for-linux", "microsoft teams", "msteams", "zoom", "zoom.us", "telegram",
    "telegram-desktop", "whatsapp", "whatsapp-for-linux", "signal-desktop", "element-desktop", "skype",
    "skypeforlinux", "viber", "wechat", "messenger", "thunderbird",
    # additional
    "line", "kakaotalk", "rocketchat", "mattermost", "keybase",
    "wire", "wickr", "threema",                         # secure messengers
    "imo", "naver line",
    "beeper",                                           # universal chat aggregator
    "textsoap", "textsniper",                           # macOS message tools
    "faceTime", "facetime",                             # also in mac-only list below
    "google-chat", "google chat",
    "navi",                                             # AI-powered communication assistant
    # ---------------------------------------------------------------------------
    # Other browsers (only exam browser allowed)
    # ---------------------------------------------------------------------------
    "firefox", "firefox-bin", "firefox-esr", "brave", "brave-browser", "brave browser", "opera", "vivaldi",
    "vivaldi-bin", "torbrowser", "tor-browser", "tor browser", "epiphany", "gnome-web", "falkon", "midori",
    "konqueror", "qutebrowser", "safari", "waterfox", "librewolf", "thorium", "duckduckgo",
    "comet", "sidekick",
    # additional
    "arc", "orion", "max", "colibri", "lynx",           # alt browsers
    "yandex browser", "yandex-browser",
    "baidu browser",
    "maxthon", "pale moon", "palemoon",
    "beaker browser", "beakerbrowser",
    "puffin", "nox browser",
    "zen browser", "zen-browser",
    "dia", "caret",
    # ---------------------------------------------------------------------------
    # Debuggers / network sniffers / cheat tools / tunneling & tampering
    # ---------------------------------------------------------------------------
    "wireshark", "tshark", "dumpcap", "fiddler", "charles", "mitmproxy", "burpsuite", "ghidra", "x64dbg", "lldb", "autokey",
    "ngrok", "cloudflared", "localtunnel", "socat", "httptoolkit",
    # additional
    "proxyman", "charles proxy",                        # macOS network proxy debuggers
    "paw",                                              # advanced HTTP client (macOS)
    "proxifier",                                        # network proxy
    "little snitch",                                    # macOS firewall — reveals server traffic
    "radio silence",
    "surge",                                            # macOS network tool
    "reqable",                                          # API debug tool
    "dbg", "gdb",                                       # GNU debugger GUI
    "hopper", "hopper disassembler",                    # reverse engineering
    "binary ninja", "binaryninja",
    "class-dump",
    "cheat engine",                                     # macOS version exists
    "wallbreaker",
    "autohotkey",                                       # Windows AHK has macOS equivalents
    "keyboard maestro",                                 # macOS automation tool — can cheat
    "automator",                                        # macOS built-in automation
    "applescript editor", "script editor",
    "bettertouchtool",                                  # can remap keys to bypass blocks
    "karabiner", "karabiner-elements",                  # key remapper — can bypass blocks
    "hammerspoon",                                      # macOS Lua scripting (automation)
    "keystroke pro",
    # ---------------------------------------------------------------------------
    # Virtual machines / emulators / containers
    # ---------------------------------------------------------------------------
    "virtualbox", "virtualboxvm", "vboxheadless", "vmware", "vmware-vmx", "vmware fusion", "qemu-system-x86_64",
    "qemu-system-aarch64", "virt-manager", "parallels desktop", "prl_client_app", "utm", "genymotion",
    "bluestacks", "waydroid",
    # additional
    "rancher desktop", "rancherdesktop",
    "podman", "podman desktop",
    "docker", "docker desktop",
    "crossover",                                        # Wine-based compatibility layer
    "whisky",                                           # macOS Wine front-end
    "wineskin", "wine",
    # ---------------------------------------------------------------------------
    # File / clipboard / phone-mirroring sharing
    # ---------------------------------------------------------------------------
    "localsend", "localsend_app", "syncthing", "dropbox", "google drive", "onedrive", "megasync", "nextcloud",
    "kdeconnect-app", "kdeconnectd", "scrcpy", "airdroid", "copyq", "diodon", "clipit", "parcellite", "clipman",
    # additional
    "airserver",                                        # streams phone screen to Mac
    "reflector",                                        # iOS/Android mirroring
    "imazing",                                          # iOS device manager
    "apple configurator",
    "handmirror",
    "transmit", "cyberduck", "filezilla",               # FTP/SFTP clients
    "forkift", "forklift",                              # dual-pane file manager
    "pushbullet", "snapdrop",
    "clipboardfusion", "ditto",
    # ---------------------------------------------------------------------------
    # Task / process managers & system monitors
    # ---------------------------------------------------------------------------
    "gnome-system-monitor", "ksysguard", "plasma-systemmonitor", "mate-system-monitor", "xfce4-taskmanager",
    "lxtask", "activity monitor", "system monitor",
    # additional
    "istatmenus", "istat menus",                        # macOS system monitor
    "stats",                                            # macOS menu-bar stats
    "htop", "btop", "nmon",                             # terminal process viewers launched as GUI
    "top",                                              # same
    # ---------------------------------------------------------------------------
    # Note-taking & document apps (could be used to store hints/answers)
    # ---------------------------------------------------------------------------
    "onenote", "microsoft onenote",
    "notion", "obsidian",
    "bear", "craft",                                    # macOS markdown note apps
    "ulysses",                                          # writing app
    "devonthink", "devonthink 3", "devonthink3",        # knowledge base
    "notesnook",
    "joplin",
    "simplenote",
    "standard notes",                                   # encrypted notes
    "anki",                                             # flashcard / study tool
    "goodnotes", "goodnotes 6",                         # iPad notes on Mac via Catalyst
    "notability",
    "mymind",
    # ---------------------------------------------------------------------------
    # Productivity / launchers / automation that can bypass security
    # ---------------------------------------------------------------------------
    "alfred",                                           # also in mac-only list
    "launchbar",                                        # macOS launcher
    "popclip",                                          # clipboard action tool
    "textexpander",                                     # text expansion (could paste answers)
    "typinator",
    "espanso",                                          # cross-platform text expander
    "keystroke pro",
    "shortcuts",                                        # macOS Shortcuts app
    # ---------------------------------------------------------------------------
    # Office / PDF / diagram tools (can open external documents)
    # ---------------------------------------------------------------------------
    "libreoffice", "libreoffice writer", "libreoffice calc", "soffice",
    "abiword",
    "evince", "okular", "zathura",                      # PDF viewers
    "inkscape", "gimp", "krita",                        # image editors
    "dia", "drawio", "draw.io",                         # diagram tools
    "mermaid",
    # ---------------------------------------------------------------------------
    # Media players (hide-and-play for recorded solutions)
    # ---------------------------------------------------------------------------
    "vlc", "mpv", "mplayer",
    "iina",                                             # macOS media player
    "infuse",
    "plex", "emby",
    "spotify", "apple music",                           # can be used to store audio hints
}

# Short or generic macOS application NAMES: matched only against the .app bundle, never against a bare
# executable name (so a coreutils `paste` or a daemon called `tor` can never be hit on Linux).
# v7.4: significantly expanded from 23 → 60+ entries
BLACKLIST_MAC_APPS = {
    # browsers
    "arc", "zen", "orion", "comet", "dia", "caret", "yandex", "maxthon", "colibri",
    # AI tools (macOS-specific app bundles)
    "chatgpt", "claude", "copilot", "gemini", "perplexity", "ollama",
    "cursor", "windsurf", "jan", "lm studio", "gpt4all",
    # communication
    "messages", "mail", "facetime", "signal", "element", "discord", "slack",
    "telegram", "whatsapp", "zoom", "skype", "viber", "wechat", "line",
    "beeper", "mattermost", "keybase", "wire",
    # screen capture / recording
    "screenshot", "quicktime player", "kap", "loom", "screenflow",
    "cleanshot x", "snagit", "gyroflow toolbox",
    # remote access
    "screen sharing", "jump desktop", "splashtop business",
    "anydesk", "teamviewer", "microsoft remote desktop",
    # macOS system tools that could aid cheating
    "activity monitor", "terminal-notifier",
    # notes / documents
    "notes", "obsidian", "notion", "bear", "craft", "ulysses",
    "goodnotes", "notability", "devonthink 3",
    # launchers & automation (can bypass blocks)
    "alfred", "raycast", "launchbar", "popclip", "textexpander",
    "bettertouchtool", "keyboard maestro", "keystroke pro",
    "karabiner-elements",
    "hammerspoon",
    # utilities
    "maccy", "paste", "nova",
    # virtual machines
    "utm", "vmware fusion", "parallels desktop",
    # media
    "iina", "vlc", "infuse",
}

# Never kill / never flag these, whatever else matches.
PROTECTED = EXAM_BROWSERS | {
    "python", "python3", "pythonw", "bash", "sh", "zsh", "dash", "sudo", "su", "login", "launchd", "systemd",
    "init", "tini", "sshd", "dbus-daemon", "loginwindow", "windowserver", "dock", "systemuiserver",
    "terminal", "iterm2", "gnome-terminal", "gnome-terminal-server", "konsole", "xterm", "alacritty", "kitty",
    "exam_proctor_agent", "uai_proctor_agent", "proctor_agent.py", "xdotool", "xsel", "xclip", "wl-copy", "pbcopy", "osascript",
}

# Foreground applications that are fine to see in front (system chrome only).
FOREGROUND_OK = EXAM_BROWSERS | {
    "loginwindow", "dock", "systemuiserver", "notificationcenter", "controlcenter", "windowmanager",
    "gnome-shell", "plasmashell", "xfdesktop", "xfce4-panel", "unity", "cinnamon", "mutter", "kwin_x11",
    "kwin_wayland", "polkit-gnome-authentication-agent-1", "",
}


def app_bundle_name(path: str) -> str:
    """'/Applications/Visual Studio Code.app/Contents/MacOS/Electron' -> 'visual studio code'."""
    for part in (path or "").split("/"):
        if part.lower().endswith(".app"):
            return part[:-4].lower()
    return ""


def is_blacklisted_posix(name: str, path: str = "") -> bool:
    """True when a running executable must be terminated. Exact-name matching only (no fuzzy/substring rules)."""
    low = (name or "").strip().lower()
    base = os.path.basename(path).lower() if path else low
    bundle = app_bundle_name(path)
    if bundle in EXAM_BROWSERS or {low, base, bundle} & PROTECTED:
        return False
    # Never kill Apple system background extension workers (.appex) — they are spawned by macOS,
    # are harmless from a cheating perspective, and auto-restart anyway. This avoids false-positive
    # kills of e.g. the Notes Widget extension, SafariWidgetExtension, ScreenshotControls, etc.
    # The actual user-launchable versions of these apps (e.g. Safari.app, Messages.app) are still
    # killed because they run from standard .app bundles, not .appex.
    if path and ".appex" in path and (path.startswith("/System/") or path.startswith("/System/Volumes/")):
        return False
    if bundle and (bundle in BLACKLIST_MAC_APPS or bundle in BLACKLIST_POSIX):
        return True
    return bool({low, base} - {""} & BLACKLIST_POSIX)


# =============================================================================
# Keyboard policy (pure functions: unit-testable on any OS)
# =============================================================================
BlockResult = Optional[Tuple[str, str, str]]  # (event_type, detail, spoken warning)

# ---- macOS (CGEvent key codes, ANSI layout) ---------------------------------------
MAC = {
    "A": 0, "S": 1, "D": 2, "F": 3, "H": 4, "G": 5, "Z": 6, "X": 7, "C": 8, "V": 9, "B": 11, "Q": 12, "W": 13,
    "E": 14, "R": 15, "Y": 16, "T": 17, "1": 18, "2": 19, "3": 20, "4": 21, "6": 22, "5": 23, "9": 25, "7": 26,
    "8": 28, "0": 29, "O": 31, "U": 32, "I": 34, "P": 35, "RETURN": 36, "L": 37, "J": 38, "K": 40, "COMMA": 43,
    "N": 45, "M": 46, "TAB": 48, "SPACE": 49, "GRAVE": 50, "ESC": 53,
    "F1": 122, "F2": 120, "F3": 99, "F4": 118, "F5": 96, "F6": 97, "F7": 98, "F8": 100, "F9": 101, "F10": 109,
    "F11": 103, "F12": 111, "LEFT": 123, "RIGHT": 124, "DOWN": 125, "UP": 126,
}
MAC_SHIFT, MAC_CTRL, MAC_OPT, MAC_CMD = 0x20000, 0x40000, 0x80000, 0x100000
_MAC_DIGITS = {MAC[str(d)] for d in range(10)}
_MAC_FKEYS_BLOCKED = {MAC[k] for k in ("F1", "F3", "F4", "F6", "F7", "F9", "F10", "F11", "F12")}
_BLK = "KEYBOARD_TRAP_BLOCKED"


def mac_key_policy(code: int, flags: int, browser_fg: bool) -> BlockResult:
    cmd, opt, ctrl, shift = bool(flags & MAC_CMD), bool(flags & MAC_OPT), bool(flags & MAC_CTRL), bool(flags & MAC_SHIFT)
    K = MAC
    if cmd and code == K["TAB"]:
        return (_BLK, "Cmd+Tab blocked", "Window switching is not allowed.")
    if cmd and code == K["GRAVE"]:
        return (_BLK, "Cmd+` blocked", "Window switching is not allowed.")
    if cmd and code == K["SPACE"]:
        return (_BLK, "Cmd+Space (Spotlight) blocked", "Search is disabled.")
    if cmd and opt and code == K["ESC"]:
        return (_BLK, "Cmd+Opt+Esc (Force Quit) blocked", "Force quit is prohibited.")
    if shift and code == K["ESC"]:
        return (_BLK, "Shift+Esc (Browser Task Manager) blocked", "Task Manager is prohibited.")
    if cmd and code == K["Q"]:
        return (_BLK, "Cmd+Q blocked", "Quitting is disabled.")
    if cmd and code in (K["H"], K["M"], K["W"]):
        return (_BLK, "Cmd+H/M/W (hide, minimise, close) blocked", "Hiding or closing the window is disabled.")
    if cmd and ctrl and code == K["F"]:
        return (_BLK, "Cmd+Ctrl+F blocked", "Leaving full screen is not allowed.")
    if cmd and opt and code == K["D"]:
        return (_BLK, "Cmd+Opt+D (Dock) blocked", "That shortcut is disabled.")
    # screenshots / screen recording
    if cmd and shift and code in (K["3"], K["4"], K["5"], K["6"]):
        return ("SCREENSHOT_ATTEMPT_BLOCKED", "Cmd+Shift+3/4/5/6 screenshot shortcut blocked", "Screenshots are prohibited.")
    # developer tools
    if code == K["F12"] or (cmd and opt and code in (K["I"], K["J"], K["C"], K["U"], K["K"])) or (cmd and shift and code in (K["C"], K["J"], K["I"])):
        return ("DEVTOOLS_ATTEMPT", "DevTools shortcut blocked (OS)", "Developer tools are prohibited.")
    # Spaces / Mission Control / Launchpad / function keys
    if ctrl and not cmd and code in (K["UP"], K["DOWN"], K["LEFT"], K["RIGHT"]):
        return (_BLK, "Ctrl+Arrow (Mission Control / Spaces) blocked", "Desktop switching is prohibited.")
    if code in _MAC_FKEYS_BLOCKED:
        return (_BLK, "Function key blocked", "")
    # browser navigation / dialogs
    if cmd and code in (K["T"], K["N"]):
        return (_BLK, "Cmd+T/N blocked", "That shortcut is disabled.")
    if cmd and shift and code in (K["T"], K["N"], K["W"], K["B"]):
        return (_BLK, "Cmd+Shift+browser shortcut blocked", "That shortcut is disabled.")
    if cmd and code in _MAC_DIGITS:
        return (_BLK, "Cmd+number tab switch blocked", "Switching tabs is not allowed.")
    if cmd and code in (K["L"], K["R"], K["O"], K["P"], K["J"], K["COMMA"]) and not opt:
        return (_BLK, "Cmd+browser dialog blocked", "Dialog shortcut is disabled.")
    if cmd and code == K["S"] and not opt:
        if browser_fg:
            return None  # the exam IDE's own "Save all"
        return (_BLK, "Cmd+S dialog blocked", "Dialog shortcut is disabled.")
    # clipboard: allowed only inside the exam browser (the page enforces its own in-editor clipboard)
    if cmd and code in (K["V"], K["X"]):
        if opt or not browser_fg:
            return ("CLIPBOARD_PASTE_BLOCKED", "Paste/Cut shortcut blocked (OS)", "Pasting is prohibited.")
    return None


# ---- Linux (evdev key codes) ---------------------------------------------------------
LX = {
    "ESC": 1, "BACKSPACE": 14, "TAB": 15, "Q": 16, "W": 17, "E": 18, "R": 19, "T": 20, "Y": 21, "U": 22, "I": 23,
    "O": 24, "P": 25, "ENTER": 28, "LCTRL": 29, "A": 30, "S": 31, "D": 32, "F": 33, "G": 34, "H": 35, "J": 36,
    "K": 37, "L": 38, "GRAVE": 41, "LSHIFT": 42, "Z": 44, "X": 45, "C": 46, "V": 47, "B": 48, "N": 49, "M": 50,
    "RSHIFT": 54, "LALT": 56, "SPACE": 57, "F1": 59, "F2": 60, "F3": 61, "F4": 62, "F5": 63, "F6": 64, "F7": 65,
    "F8": 66, "F9": 67, "F10": 68, "F11": 87, "F12": 88, "RCTRL": 97, "SYSRQ": 99, "RALT": 100, "HOME": 102,
    "UP": 103, "PAGEUP": 104, "LEFT": 105, "RIGHT": 106, "END": 107, "DOWN": 108, "PAGEDOWN": 109,
    "INSERT": 110, "DELETE": 111, "LMETA": 125, "RMETA": 126, "COMPOSE": 127,
}
LX_DIGITS = set(range(2, 12))  # KEY_1 .. KEY_0
LX_SPECIAL = ({113, 114, 115, 116, 142, 143, 150, 152, 155, 156, 158, 159, 163, 164, 165, 166, 172, 173, 217,
               224, 225, 227, 228, 229, 230, 231, 232, 233} | set(range(240, 256)))
LX_MODIFIERS = {LX["LCTRL"], LX["RCTRL"], LX["LSHIFT"], LX["RSHIFT"], LX["LALT"], LX["RALT"], LX["LMETA"], LX["RMETA"]}


def linux_key_policy(code: int, ctrl: bool, shift: bool, alt: bool, meta: bool, browser_fg: bool) -> BlockResult:
    """`alt` is the LEFT alt only: RIGHT alt is AltGr (international characters) and is never a shortcut modifier."""
    K = LX
    if code in (K["LMETA"], K["RMETA"]):
        return (_BLK, "Super/Windows key blocked", "Windows shortcuts are disabled.")
    if meta:
        return (_BLK, "Super+key shortcut blocked", "Windows shortcuts are disabled.")
    if code in LX_SPECIAL:
        return (_BLK, "Media/launcher/power key blocked", "")
    if code == K["SYSRQ"]:
        return ("SCREENSHOT_ATTEMPT_BLOCKED", "PrintScreen/SysRq blocked", "Screenshots are prohibited.")
    if code == K["COMPOSE"]:
        return (_BLK, "Context menu key blocked", "Context menu is disabled.")
    if ctrl and alt and code not in LX_MODIFIERS:
        return (_BLK, "Ctrl+Alt shortcut blocked (VT switch / terminal / desktop)", "That shortcut is disabled.")
    if alt and code == K["TAB"]:
        return (_BLK, "Alt+Tab blocked", "Window switching is not allowed.")
    if alt and code in (K["ESC"], K["SPACE"], K["GRAVE"], K["ENTER"], K["LEFT"], K["RIGHT"], K["HOME"], K["D"]):
        return (_BLK, "Alt shortcut blocked", "That shortcut is disabled.")
    if alt and K["F1"] <= code <= K["F10"] or alt and code in (K["F11"], K["F12"]):
        return (_BLK, "Alt+Function key blocked", "That shortcut is disabled.")
    if (ctrl or shift) and code == K["ESC"]:
        desc = "Ctrl+Shift+Esc blocked" if (ctrl and shift) else ("Shift+Esc (Task Manager) blocked" if shift else "Ctrl+Esc blocked")
        return (_BLK, desc, "Task Manager is prohibited.")
    if code == K["F12"] or (ctrl and shift and code in (K["I"], K["J"], K["C"])) or (ctrl and not alt and code == K["U"]):
        return ("DEVTOOLS_ATTEMPT", "DevTools shortcut blocked (OS)", "Developer tools are prohibited.")
    if code in (K["F1"], K["F3"], K["F6"], K["F7"], K["F11"]):
        return (_BLK, "Function key blocked", "")
    if shift and code == K["F10"]:
        return (_BLK, "Context menu blocked", "Context menu is disabled.")
    if ctrl and code == K["TAB"]:
        return (_BLK, "Ctrl+Tab blocked", "Switching tabs is not allowed.")
    if ctrl and code in (K["PAGEUP"], K["PAGEDOWN"]):
        return (_BLK, "Ctrl+PageUp/Down blocked", "Switching tabs is not allowed.")
    if ctrl and code in LX_DIGITS:
        return (_BLK, "Ctrl+number tab switch blocked", "Switching tabs is not allowed.")
    if ctrl and shift and code in (K["DELETE"], K["B"], K["O"], K["Y"], K["T"], K["N"], K["W"]):
        return (_BLK, "Ctrl+Shift browser shortcut blocked", "That shortcut is disabled.")
    if ctrl and code in (K["T"], K["N"], K["W"], K["Q"], K["L"]):
        return (_BLK, "Ctrl browser shortcut blocked", "That shortcut is disabled.")
    if ctrl and code == K["S"]:
        if browser_fg:
            return None  # the exam IDE's own "Save all"
        return (_BLK, "Ctrl+S dialog blocked", "Dialog shortcut is disabled.")
    if ctrl and code in (K["O"], K["P"], K["H"], K["J"]):
        return (_BLK, "Ctrl dialog shortcut blocked", "Dialog shortcut is disabled.")
    if shift and code == K["INSERT"]:
        return ("CLIPBOARD_PASTE_BLOCKED", "Shift+Insert paste blocked (OS)", "Pasting is prohibited.")
    if ctrl and code in (K["V"], K["X"]) and (not browser_fg):
        return ("CLIPBOARD_PASTE_BLOCKED", "Paste/Cut shortcut blocked (OS)", "Pasting is prohibited.")
    return None


# =============================================================================
# Browser lockdown policies (written as root by `--policy apply`, removed by `--policy restore`)
# =============================================================================
POLICY_FILE = "uai_exam_lockdown.json"
LINUX_POLICY_DIRS = (
    "/etc/opt/chrome/policies/managed",
    "/etc/chromium/policies/managed",
    "/etc/chromium-browser/policies/managed",
    "/etc/opt/edge/policies/managed",
    "/var/snap/chromium/current/policies/managed",
)
MAC_POLICY_PLISTS = (
    "/Library/Managed Preferences/com.google.Chrome.plist",
    "/Library/Managed Preferences/com.microsoft.Edge.plist",
)


def server_origin(server_url: str) -> str:
    """'http://10.0.0.5:8000/x' -> 'http://10.0.0.5:8000' (a valid Chromium URL-filter pattern)."""
    m = re.match(r"^(https?://[^/\s]+)", (server_url or "").strip())
    return m.group(1) if m else ""


def build_browser_policy(server_url: str) -> Dict[str, Any]:
    origin = server_origin(server_url)
    return {
        "DeveloperToolsAvailability": 2,
        "PrintingEnabled": False,
        "BrowserGuestModeEnabled": False,
        "IncognitoModeAvailability": 1,
        "InPrivateModeAvailability": 1,
        "SearchSuggestEnabled": False,
        "TranslateEnabled": False,
        "GenAiDefaultSettings": 2,
        "GeminiSettings": 1,
        "AIModeSettings": 1,
        "HubsSidebarEnabled": False,
        "CopilotPageContext": False,
        "EdgeCopilotEnabled": False,
        "DefaultSearchProviderEnabled": False,
        "PasswordManagerEnabled": False,
        "AutofillAddressEnabled": False,
        "AutofillCreditCardEnabled": False,
        "HardwareAccelerationModeEnabled": True,
        "DefaultPopupsSetting": 2,
        "DefaultClipboardSetting": 2,
        "BookmarkBarEnabled": False,
        "EditBookmarksEnabled": False,
        "PromptForDownloadLocation": False,
        "DefaultWebBluetoothGuardSetting": 2,
        "DefaultWebUsbGuardSetting": 2,
        "ScreenCaptureAllowed": False,
        "TaskManagerEndProcessEnabled": False,
        "ExtensionInstallBlocklist": ["*"],
        "URLBlocklist": ["*"],
        "URLAllowlist": [origin] if origin else [],
    }


def policy_apply(server_url: str, state_dir: str) -> List[str]:
    """Writes the lockdown policies. Needs root. Returns the list of paths written."""
    policy = build_browser_policy(server_url)
    written: List[str] = []
    if IS_MAC:
        for path in MAC_POLICY_PLISTS:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            with open(path, "wb") as fh:
                plistlib.dump(policy, fh)
            written.append(path)
        _run(["killall", "cfprefsd"])
    else:
        for d in LINUX_POLICY_DIRS:
            # Only touch browsers that are actually installed (their parent policy dir tree exists or can be made safely).
            top = os.path.dirname(os.path.dirname(d))
            if not os.path.isdir(top) and os.path.basename(top) not in ("chrome", "edge"):
                continue
            os.makedirs(d, exist_ok=True)
            path = os.path.join(d, POLICY_FILE)
            with open(path, "w", encoding="utf-8") as fh:
                json.dump(policy, fh, indent=2)
            os.chmod(path, 0o644)
            written.append(path)
    os.makedirs(state_dir, exist_ok=True)
    with open(os.path.join(state_dir, "policy_state.json"), "w", encoding="utf-8") as fh:
        json.dump({"written": written, "at": time.time()}, fh)
    return written


def policy_restore(state_dir: str = "") -> List[str]:
    """Removes every policy file this agent could have written (state file + well-known paths)."""
    targets: Set[str] = set(MAC_POLICY_PLISTS if IS_MAC else ())
    targets.update(os.path.join(d, POLICY_FILE) for d in LINUX_POLICY_DIRS)
    state_file = os.path.join(state_dir, "policy_state.json") if state_dir else ""
    if state_file and os.path.isfile(state_file):
        try:
            with open(state_file, encoding="utf-8") as fh:
                targets.update(json.load(fh).get("written", []))
        except (OSError, ValueError):
            pass
    removed = []
    for path in targets:
        if os.path.isfile(path):
            try:
                os.unlink(path)
                removed.append(path)
            except OSError:
                pass
    if IS_MAC and removed:
        _run(["killall", "cfprefsd"])
    return removed


# =============================================================================
# Small OS helpers
# =============================================================================
def _euid() -> int:
    return getattr(os, "geteuid", lambda: 1)()


def _run(cmd: List[str], timeout: float = 4.0, as_user: bool = False, text: bool = True) -> Tuple[int, str]:
    """Run a helper command; never raises. When root (Linux launcher), desktop tools run as the logged-in user."""
    if as_user and _euid() == 0 and os.environ.get("SUDO_USER") and os.environ["SUDO_USER"] != "root":
        env = ["env"] + [f"{k}={os.environ[k]}" for k in ("DISPLAY", "XAUTHORITY", "WAYLAND_DISPLAY", "XDG_RUNTIME_DIR", "DBUS_SESSION_BUS_ADDRESS") if os.environ.get(k)]
        cmd = ["sudo", "-n", "-u", os.environ["SUDO_USER"]] + env + cmd
    try:
        r = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=timeout, text=text)
        return r.returncode, (r.stdout or "").strip()
    except (OSError, subprocess.SubprocessError):
        return 127, ""


def _have(tool: str) -> bool:
    return shutil.which(tool) is not None


def process_snapshot() -> List[Tuple[int, int, str, str]]:
    """[(pid, ppid, name, exe_path)] for every process."""
    out: List[Tuple[int, int, str, str]] = []
    if psutil is not None:
        try:
            for p in psutil.process_iter(["pid", "ppid", "name", "exe"]):
                i = p.info
                out.append((i["pid"], i.get("ppid") or 0, (i.get("name") or ""), (i.get("exe") or "")))
            return out
        except Exception:
            out = []
    if IS_MAC:
        rc, txt = _run(["ps", "-axo", "pid=,ppid=,comm="], timeout=6)
        for line in txt.splitlines():
            parts = line.strip().split(None, 2)
            if len(parts) == 3 and parts[0].isdigit() and parts[1].isdigit():
                out.append((int(parts[0]), int(parts[1]), os.path.basename(parts[2]), parts[2]))
        return out
    for entry in os.listdir("/proc") if os.path.isdir("/proc") else []:
        if not entry.isdigit():
            continue
        pid = int(entry)
        try:
            with open(f"/proc/{pid}/stat", "rb") as fh:
                stat = fh.read().decode("utf-8", "replace")
            fields = stat.rsplit(")", 1)[1].split()
            if fields[0] == "Z":  # already dead, waiting to be reaped
                continue
            ppid = int(fields[1])
            comm = stat[stat.index("(") + 1: stat.rindex(")")]
            try:
                exe = os.readlink(f"/proc/{pid}/exe")
            except OSError:
                exe = ""
            out.append((pid, ppid, comm, exe))
        except (OSError, ValueError, IndexError):
            continue
    return out


_SIGKILL = getattr(signal, "SIGKILL", signal.SIGTERM)


def kill_tree(root_pid: int, procs: List[Tuple[int, int, str, str]]) -> None:
    children: Dict[int, List[int]] = {}
    for pid, ppid, _n, _p in procs:
        children.setdefault(ppid, []).append(pid)
    order, stack = [], [root_pid]
    while stack:
        cur = stack.pop()
        if cur in order:
            continue
        order.append(cur)
        stack.extend(children.get(cur, []))
    for pid in reversed(order):
        try:
            os.kill(pid, _SIGKILL)
        except (ProcessLookupError, PermissionError, OSError):
            pass


def protected_pids(procs: List[Tuple[int, int, str, str]]) -> Set[int]:
    """This process, its ancestors (launcher shell, terminal) and pid 1 are never killed."""
    parent = {pid: ppid for pid, ppid, _n, _p in procs}
    keep, cur = {1, os.getpid()}, os.getpid()
    while cur in parent and parent[cur] not in keep and parent[cur] > 1:
        cur = parent[cur]
        keep.add(cur)
    return keep


# ---- display / VM / remote / USB detection ------------------------------------------
def count_displays() -> int:
    if IS_MAC:
        try:
            cg = ctypes.CDLL("/System/Library/Frameworks/ApplicationServices.framework/ApplicationServices")
            buf = (ctypes.c_uint32 * 16)()
            n = ctypes.c_uint32()
            cg.CGGetOnlineDisplayList.argtypes = [ctypes.c_uint32, ctypes.c_void_p, ctypes.c_void_p]
            if cg.CGGetOnlineDisplayList(16, buf, ctypes.byref(n)) == 0:
                return max(1, int(n.value))
        except OSError:
            pass
        return 1
    connected = 0
    drm = "/sys/class/drm"
    if os.path.isdir(drm):
        for name in os.listdir(drm):
            if "-" not in name:
                continue
            try:
                with open(os.path.join(drm, name, "status")) as fh:
                    if fh.read().strip() == "connected":
                        connected += 1
            except OSError:
                continue
    return max(1, connected)


def detect_vm() -> str:
    if IS_MAC:
        _rc, hv = _run(["sysctl", "-n", "kern.hv_vmm_present"])
        _rc, model = _run(["sysctl", "-n", "hw.model"])
        low = model.lower()
        for vendor in ("vmware", "virtualbox", "parallels", "qemu", "virtual"):
            if vendor in low:
                return f"{vendor} ({model})"
        return f"Hypervisor guest ({model})" if hv.strip() == "1" else ""
    dmi = {}
    for key in ("sys_vendor", "product_name", "board_vendor", "bios_vendor"):
        try:
            with open(f"/sys/class/dmi/id/{key}") as fh:
                dmi[key] = fh.read().strip()
        except OSError:
            pass
    blob = " ".join(dmi.values()).lower()
    for vendor, label in (("vmware", "VMware"), ("virtualbox", "VirtualBox"), ("innotek", "VirtualBox"), ("qemu", "QEMU/KVM"),
                          ("kvm", "KVM"), ("parallels", "Parallels"), ("xen", "Xen"), ("microsoft corporation virtual", "Hyper-V")):
        if vendor in blob:
            return f"{label} ({dmi.get('product_name', '')})"
    if "microsoft" in blob and "virtual" in blob:
        return "Hyper-V guest"
    if _have("systemd-detect-virt"):
        rc, out = _run(["systemd-detect-virt"])
        if rc == 0 and out and out != "none":
            return f"Virtualised ({out})"
    return ""


def detect_remote_session() -> str:
    if os.environ.get("SSH_CONNECTION") or os.environ.get("SSH_TTY"):
        return "SSH session"
    if IS_LINUX and os.environ.get("XDG_SESSION_ID") and _have("loginctl"):
        _rc, out = _run(["loginctl", "show-session", os.environ["XDG_SESSION_ID"], "-p", "Remote", "--value"])
        if out.strip().lower() == "yes":
            return "Remote login session (xrdp/VNC)"
    return ""


def removable_mounts() -> Set[str]:
    found: Set[str] = set()
    if IS_MAC:
        try:
            for name in os.listdir("/Volumes"):
                p = os.path.join("/Volumes", name)
                if not os.path.islink(p):  # the boot volume is a symlink to /
                    found.add(p)
        except OSError:
            pass
        return found
    try:
        with open("/proc/mounts") as fh:
            for line in fh:
                dev, mnt = line.split()[:2]
                if mnt.startswith(("/media/", "/run/media/")):
                    found.add(mnt)
                    continue
                m = re.match(r"^/dev/(sd[a-z]+|vd[a-z]+|mmcblk\d+|nvme\d+n\d+)", dev)
                if m:
                    try:
                        with open(f"/sys/block/{m.group(1)}/removable") as rf:
                            if rf.read().strip() == "1":
                                found.add(mnt)
                    except OSError:
                        pass
    except OSError:
        pass
    return found


# ---- audio ------------------------------------------------------------------------------
class AudioPosix:
    """Master volume lock via osascript (macOS) or pactl/wpctl (Linux). Silent no-op when unavailable."""

    def available(self) -> bool:
        return IS_MAC or _have("pactl") or _have("wpctl")

    def get(self) -> Tuple[float, bool]:
        if IS_MAC:
            _rc, out = _run(["osascript", "-e", "set s to get volume settings", "-e", "return (output volume of s as string) & \",\" & (output muted of s as string)"])
            vol, _, muted = out.partition(",")
            return float(vol or 100) / 100.0, muted.strip().lower() == "true"
        if _have("wpctl"):
            _rc, out = _run(["wpctl", "get-volume", "@DEFAULT_AUDIO_SINK@"], as_user=True)
            m = re.search(r"([0-9.]+)", out)
            return float(m.group(1)) if m else 1.0, "[MUTED]" in out
        _rc, out = _run(["pactl", "get-sink-volume", "@DEFAULT_SINK@"], as_user=True)
        m = re.search(r"(\d+)%", out)
        _rc, mu = _run(["pactl", "get-sink-mute", "@DEFAULT_SINK@"], as_user=True)
        return (int(m.group(1)) / 100.0 if m else 1.0), "yes" in mu.lower()

    def set(self, level: float, muted: bool) -> None:
        pct = max(0, min(150, int(round(level * 100))))
        if IS_MAC:
            _run(["osascript", "-e", f"set volume output volume {min(pct, 100)}", "-e", f"set volume {'with' if muted else 'without'} output muted"])
        elif _have("wpctl"):
            _run(["wpctl", "set-volume", "@DEFAULT_AUDIO_SINK@", f"{pct}%"], as_user=True)
            _run(["wpctl", "set-mute", "@DEFAULT_AUDIO_SINK@", "1" if muted else "0"], as_user=True)
        elif _have("pactl"):
            _run(["pactl", "set-sink-volume", "@DEFAULT_SINK@", f"{pct}%"], as_user=True)
            _run(["pactl", "set-sink-mute", "@DEFAULT_SINK@", "1" if muted else "0"], as_user=True)


# =============================================================================
# macOS keyboard tap (ctypes, no pyobjc)
# =============================================================================
class MacEventTap:
    EVENT_KEY_DOWN, EVENT_KEY_UP, EVENT_SYSTEM_DEFINED = 10, 11, 14
    TAP_DISABLED_TIMEOUT, TAP_DISABLED_USER = 0xFFFFFFFE, 0xFFFFFFFF

    def __init__(self, on_block, is_browser_fg):
        self.on_block, self.is_browser_fg = on_block, is_browser_fg
        self.ok = False
        self._tap = None
        self._loop = None
        self._cf = None
        self._cb = None

    @staticmethod
    def trusted() -> bool:
        try:
            ax = ctypes.CDLL("/System/Library/Frameworks/ApplicationServices.framework/ApplicationServices")
            ax.AXIsProcessTrusted.restype = ctypes.c_bool
            return bool(ax.AXIsProcessTrusted())
        except OSError:
            return False

    def run(self, running, on_ready=None) -> str:
        """Blocks in the CFRunLoop until stop(). Returns '' on a clean stop or an error string."""
        try:
            cg = ctypes.CDLL("/System/Library/Frameworks/ApplicationServices.framework/ApplicationServices")
            cf = ctypes.CDLL("/System/Library/Frameworks/CoreFoundation.framework/CoreFoundation")
        except OSError as exc:
            return f"frameworks unavailable: {exc}"
        self._cf = cf
        callback_t = ctypes.CFUNCTYPE(ctypes.c_void_p, ctypes.c_void_p, ctypes.c_uint32, ctypes.c_void_p, ctypes.c_void_p)
        cg.CGEventTapCreate.restype = ctypes.c_void_p
        cg.CGEventTapCreate.argtypes = [ctypes.c_uint32, ctypes.c_uint32, ctypes.c_uint32, ctypes.c_uint64, callback_t, ctypes.c_void_p]
        cg.CGEventGetIntegerValueField.restype = ctypes.c_int64
        cg.CGEventGetIntegerValueField.argtypes = [ctypes.c_void_p, ctypes.c_uint32]
        cg.CGEventGetFlags.restype = ctypes.c_uint64
        cg.CGEventGetFlags.argtypes = [ctypes.c_void_p]
        cg.CGEventTapEnable.argtypes = [ctypes.c_void_p, ctypes.c_bool]
        cf.CFMachPortCreateRunLoopSource.restype = ctypes.c_void_p
        cf.CFMachPortCreateRunLoopSource.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_long]
        cf.CFRunLoopGetCurrent.restype = ctypes.c_void_p
        cf.CFRunLoopAddSource.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p]
        cf.CFRunLoopRunInMode.argtypes = [ctypes.c_void_p, ctypes.c_double, ctypes.c_bool]
        cf.CFRunLoopRunInMode.restype = ctypes.c_int32
        modes = ctypes.c_void_p.in_dll(cf, "kCFRunLoopCommonModes")
        keycode_field = 9  # kCGKeyboardEventKeycode

        def tap_cb(_proxy, etype, event, _refcon):
            try:
                if etype in (self.TAP_DISABLED_TIMEOUT, self.TAP_DISABLED_USER):
                    cg.CGEventTapEnable(self._tap, True)
                    return event
                if etype == self.EVENT_SYSTEM_DEFINED:
                    self.on_block(("KEYBOARD_TRAP_BLOCKED", "Media/power key blocked", ""))
                    return None
                if etype == self.EVENT_KEY_DOWN:
                    code = int(cg.CGEventGetIntegerValueField(event, keycode_field))
                    res = mac_key_policy(code, int(cg.CGEventGetFlags(event)), self.is_browser_fg())
                    if res:
                        self.on_block(res)
                        return None
            except Exception:
                pass
            return event

        self._cb = callback_t(tap_cb)
        mask = (1 << self.EVENT_KEY_DOWN) | (1 << self.EVENT_SYSTEM_DEFINED)
        # kCGSessionEventTap=1, kCGHeadInsertEventTap=0, kCGEventTapOptionDefault=0 (active: may swallow events)
        self._tap = cg.CGEventTapCreate(1, 0, 0, mask, self._cb, None)
        if not self._tap:
            return "CGEventTapCreate failed - grant Accessibility (and Input Monitoring) permission to Terminal/Python in System Settings > Privacy & Security"
        source = cf.CFMachPortCreateRunLoopSource(None, self._tap, 0)
        loop = cf.CFRunLoopGetCurrent()
        cf.CFRunLoopAddSource(loop, source, modes)
        cg.CGEventTapEnable(self._tap, True)
        self.ok = True
        if on_ready:
            on_ready()
        default_mode = ctypes.c_void_p.in_dll(cf, "kCFRunLoopDefaultMode")
        while running():
            cf.CFRunLoopRunInMode(default_mode, 0.5, False)
        cg.CGEventTapEnable(self._tap, False)
        self.ok = False
        return ""


# =============================================================================
# Linux keyboard guard: exclusive evdev grab + re-injection through uinput
# =============================================================================
EV_SYN, EV_KEY = 0, 1
EVIOCGRAB = 0x40044590
UI_SET_EVBIT, UI_SET_KEYBIT, UI_DEV_SETUP, UI_DEV_CREATE, UI_DEV_DESTROY = 0x40045564, 0x40045565, 0x405C5503, 0x5501, 0x5502
_EVENT_FMT = "llHHi"  # timeval(sec, usec), type, code, value  (64-bit)
_EVENT_SIZE = struct.calcsize(_EVENT_FMT)
VIRTUAL_KBD_NAME = b"UAI Exam Virtual Keyboard"


def _ioc_read(nr: int, size: int, typ: int = 0x45) -> int:
    return (2 << 30) | (size << 16) | (typ << 8) | nr


class LinuxKeyboardGuard:
    def __init__(self, on_block, is_browser_fg):
        self.on_block, self.is_browser_fg = on_block, is_browser_fg
        self.fds: Dict[int, str] = {}
        self.uinput = -1
        self.mods = {"ctrl": set(), "shift": set(), "alt": set(), "meta": set()}
        self.swallowed: Set[int] = set()
        self.ok = False

    # ---- device handling -------------------------------------------------------------
    @staticmethod
    def _is_keyboard(fd: int) -> bool:
        import fcntl
        buf = bytearray(96)
        try:
            fcntl.ioctl(fd, _ioc_read(0x20 + EV_KEY, 96), buf)
        except OSError:
            return False
        def has(k):
            return bool(buf[k // 8] & (1 << (k % 8)))
        return has(LX["ENTER"]) and has(LX["A"]) and has(LX["Z"]) and has(LX["SPACE"])

    def _open_new_keyboards(self) -> None:
        import fcntl
        base = "/dev/input"
        try:
            names = sorted(n for n in os.listdir(base) if n.startswith("event"))
        except OSError:
            return
        for n in names:
            path = os.path.join(base, n)
            if path in self.fds.values():
                continue
            try:
                fd = os.open(path, os.O_RDONLY | os.O_NONBLOCK)
            except OSError:
                continue
            try:
                nm = bytearray(256)
                fcntl.ioctl(fd, _ioc_read(0x06, 256), nm)
                if VIRTUAL_KBD_NAME in bytes(nm) or not self._is_keyboard(fd):
                    os.close(fd)
                    continue
                fcntl.ioctl(fd, EVIOCGRAB, 1)
                self.fds[fd] = path
            except OSError:
                os.close(fd)

    def _create_uinput(self) -> bool:
        import fcntl
        for path in ("/dev/uinput", "/dev/input/uinput"):
            try:
                fd = os.open(path, os.O_WRONLY | os.O_NONBLOCK)
                break
            except OSError:
                fd = -1
        if fd < 0:
            return False
        try:
            fcntl.ioctl(fd, UI_SET_EVBIT, EV_KEY)
            for k in range(1, 256):
                fcntl.ioctl(fd, UI_SET_KEYBIT, k)
            setup = struct.pack("HHHH80sI", 0x03, 0x1209, 0x5541, 1, VIRTUAL_KBD_NAME, 0)
            fcntl.ioctl(fd, UI_DEV_SETUP, setup)
            fcntl.ioctl(fd, UI_DEV_CREATE)
        except OSError:
            os.close(fd)
            return False
        self.uinput = fd
        time.sleep(0.3)  # let udev/X pick the device up
        return True

    def _emit(self, etype: int, code: int, value: int) -> None:
        try:
            os.write(self.uinput, struct.pack(_EVENT_FMT, 0, 0, etype, code, value))
        except OSError:
            pass

    # ---- main loop ---------------------------------------------------------------------
    def _track_mod(self, code: int, value: int) -> None:
        groups = {LX["LCTRL"]: "ctrl", LX["RCTRL"]: "ctrl", LX["LSHIFT"]: "shift", LX["RSHIFT"]: "shift",
                  LX["LALT"]: "alt", LX["LMETA"]: "meta", LX["RMETA"]: "meta"}  # RALT (AltGr) intentionally untracked
        g = groups.get(code)
        if g:
            (self.mods[g].add if value else self.mods[g].discard)(code)

    def _handle(self, etype: int, code: int, value: int) -> None:
        if etype != EV_KEY:
            self._emit(etype, code, value)
            return
        self._track_mod(code, value)
        if value == 0:  # key-up: swallow if the matching down was swallowed
            if code in self.swallowed:
                self.swallowed.discard(code)
                return
            self._emit(etype, code, value)
            return
        if code in self.swallowed:  # auto-repeat of a blocked key
            return
        res = linux_key_policy(code, bool(self.mods["ctrl"]), bool(self.mods["shift"]), bool(self.mods["alt"]), bool(self.mods["meta"]), self.is_browser_fg())
        if res:
            if value == 1:
                self.on_block(res)
            self.swallowed.add(code)
            return
        self._emit(etype, code, value)

    def run(self, running, on_ready=None) -> str:
        if _euid() != 0:
            return "root privileges required for the evdev keyboard grab (the launcher runs the agent via sudo)"
        if not self._create_uinput():
            return "cannot create the virtual keyboard (/dev/uinput missing - run: sudo modprobe uinput)"
        self._open_new_keyboards()
        if not self.fds:
            self.close()
            return "no keyboard device could be grabbed"
        self.ok = True
        if on_ready:
            on_ready()
        last_scan = time.time()
        try:
            while running():
                ready, _, _ = select.select(list(self.fds), [], [], 0.5)
                for fd in ready:
                    try:
                        data = os.read(fd, _EVENT_SIZE * 64)
                    except BlockingIOError:
                        continue
                    except OSError:  # device unplugged
                        self.fds.pop(fd, None)
                        try:
                            os.close(fd)
                        except OSError:
                            pass
                        continue
                    for off in range(0, len(data) - _EVENT_SIZE + 1, _EVENT_SIZE):
                        _s, _u, etype, code, value = struct.unpack_from(_EVENT_FMT, data, off)
                        self._handle(etype, code, value)
                if time.time() - last_scan > 5:  # hot-plugged keyboards must be guarded too
                    last_scan = time.time()
                    self._open_new_keyboards()
                if not self.fds:
                    time.sleep(0.5)
        finally:
            self.close()
        return ""

    def close(self) -> None:
        import fcntl
        self.ok = False
        for fd in list(self.fds):
            try:
                fcntl.ioctl(fd, EVIOCGRAB, 0)
                os.close(fd)
            except OSError:
                pass
        self.fds.clear()
        if self.uinput >= 0:
            try:
                fcntl.ioctl(self.uinput, UI_DEV_DESTROY)
                os.close(self.uinput)
            except OSError:
                pass
            self.uinput = -1


# =============================================================================
# The agent
# =============================================================================
def _make_watchdog_class():
    core = _core()

    class PosixWatchdog(core.Watchdog):
        BROWSER_NAMES = EXAM_BROWSERS

        def __init__(self, server, slot_id, roll, key, state_dir, ca_cert=None):
            super().__init__(server, slot_id, roll, key, state_dir, ca_cert=ca_cert)
            core.speak = self._speak  # route the shared "speak(...)" calls to the native TTS
            self.info.update({
                "agent_version": f"{POSIX_AGENT_VERSION}-{'macos' if IS_MAC else 'linux'}",
                "platform": "macos" if IS_MAC else "linux",
                "os": platform.platform(),
                "session_type": os.environ.get("XDG_SESSION_TYPE", "aqua" if IS_MAC else "unknown"),
            })
            self._pos_audio = AudioPosix()
            self._pos_vol: Optional[Tuple[float, bool]] = None
            self._pos_drives = removable_mounts()
            self._vm = detect_vm()
            self._fg_name = ""
            self._fg_supported = IS_MAC and _have("lsappinfo") or (IS_LINUX and _have("xdotool") and bool(os.environ.get("DISPLAY")) and os.environ.get("XDG_SESSION_TYPE") != "wayland")
            self._kbd_ok = False
            self._kbd_error = ""
            self._speech_last = 0.0
            self._clip_tool = self._pick_clip_tool()
            self._tap: Optional[MacEventTap] = None
            self._guard: Optional[LinuxKeyboardGuard] = None
            self._dock_saved: Dict[str, Optional[str]] = {}
            try:
                if self._pos_audio.available():
                    self._pos_vol = self._pos_audio.get()
            except Exception:
                self._pos_vol = None

        # ---- plumbing ------------------------------------------------------------------
        def is_browser_foreground(self) -> bool:
            # Where the OS cannot tell us (Wayland) the kiosk browser is the only reachable window.
            return (not self._fg_supported) or self._fg_name in EXAM_BROWSERS

        def _on_block(self, res) -> None:
            self.report(res[0], res[1])
            if res[2]:
                self._speak(res[2])

        def _speak(self, text: str) -> None:
            now = time.time()
            if now - self._speech_last < 4.0:
                return
            self._speech_last = now
            tool = ["say"] if IS_MAC else next(([t] for t in ("spd-say", "espeak-ng", "espeak") if _have(t)), None)
            if not tool:
                return
            threading.Thread(target=_run, args=(tool + [text],), kwargs={"timeout": 8, "as_user": True}, daemon=True).start()

        @staticmethod
        def _pick_clip_tool() -> Optional[List[List[str]]]:
            if IS_MAC:
                return [["pbcopy"]]
            if os.environ.get("WAYLAND_DISPLAY") and _have("wl-copy"):
                return [["wl-copy", "--clear"], ["wl-copy", "--primary", "--clear"]]
            if _have("xsel"):
                return [["xsel", "--clear", "--clipboard"], ["xsel", "--clear", "--primary"]]
            if _have("xclip"):
                return [["xclip", "-selection", "clipboard", "-i", "/dev/null"], ["xclip", "-selection", "primary", "-i", "/dev/null"]]
            return None

        def _live_info(self) -> Dict[str, Any]:
            out: Dict[str, Any] = {"foreground": self._fg_name, "vm": self._vm,
                                   "monitors": count_displays(), "keyboard_lock": self._kbd_ok,
                                   "foreground_enforcement": bool(self._fg_supported),
                                   "sanitized": getattr(self, "_is_sanitized", True)}
            remote = detect_remote_session()
            if remote:
                out["remote_session"] = True
            return out

        # ---- keyboard ------------------------------------------------------------------
        def _kbd_ready(self) -> None:
            self._kbd_ok = True
            self._announce_capabilities()

        def keyboard_loop(self) -> None:
            opened_settings = False
            while self.running:
                if IS_MAC:
                    backend = self._tap = MacEventTap(self._on_block, self.is_browser_foreground)
                else:
                    backend = self._guard = LinuxKeyboardGuard(self._on_block, self.is_browser_foreground)
                err = backend.run(lambda: self.running, self._kbd_ready)
                self._kbd_ok = False
                if not err or not self.running:
                    return
                self._kbd_error = err
                self.report("KEYBOARD_HOOK_UNAVAILABLE", f"Keyboard lock is NOT active: {err}", throttle_s=60)
                if not getattr(self, "_caps_announced", False):
                    self._caps_announced = True
                    self._announce_capabilities()
                print(f"[HOOK] {err}")
                if IS_MAC and not opened_settings:
                    opened_settings = True
                    _run(["open", "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility"])
                time.sleep(5)  # the student may grant the permission while the launcher is running: retry

        def _announce_capabilities(self) -> None:
            caps = {
                "keyboard_lock": self._kbd_ok,
                "foreground_enforcement": bool(self._fg_supported),
                "process_killer": True,
                "clipboard_flush": self._clip_tool is not None,
                "volume_lock": self._pos_audio.available(),
                "platform": self.info.get("platform"),
                "session_type": self.info.get("session_type"),
            }
            self.report("AGENT_CAPABILITIES", "Enforcement available: " + ", ".join(f"{k}={v}" for k, v in caps.items()), throttle_s=0, **{k: str(v) for k, v in caps.items()})

        # ---- foreground ---------------------------------------------------------------------
        def _foreground(self) -> Tuple[str, str]:
            """(process/app name lower-case, window title) of the focused window; ('', '') when unknown."""
            if IS_MAC:
                rc, asn = _run(["lsappinfo", "front"])
                if rc != 0 or not asn:
                    return "", ""
                _rc, info = _run(["lsappinfo", "info", "-only", "name", asn])
                m = re.search(r'"?(?:LSDisplayName|name)"?\s*=\s*"([^"]+)"', info)
                return (m.group(1).lower() if m else ""), ""
            if not self._fg_supported:
                return "", ""
            _rc, wid = _run(["xdotool", "getwindowfocus"], as_user=True)
            if not wid.strip().isdigit():
                return "", ""
            _rc, title = _run(["xdotool", "getwindowname", wid.strip()], as_user=True)
            _rc, pid = _run(["xdotool", "getwindowpid", wid.strip()], as_user=True)
            name = ""
            if pid.strip().isdigit():
                try:
                    with open(f"/proc/{int(pid)}/comm") as fh:
                        name = fh.read().strip().lower()
                    exe = os.path.basename(os.readlink(f"/proc/{int(pid)}/exe")).lower()
                    name = exe or name
                except OSError:
                    pass
            return name, title

        def _focus_exam_window(self) -> None:
            if IS_MAC:
                for app in ("Google Chrome", "Microsoft Edge"):
                    rc, _o = _run(["open", "-a", app], timeout=5)
                    if rc == 0:
                        return
                return
            if self._fg_supported:
                _rc, ids = _run(["xdotool", "search", "--onlyvisible", "--class", "chrom|edge|chrome"], as_user=True)
                first = ids.split()[0] if ids.split() else ""
                if first:
                    _run(["xdotool", "windowactivate", first], as_user=True)

        def _check_foreground(self) -> None:
            name, title = self._foreground()
            self._fg_name = name
            if name in FOREGROUND_OK:
                return
            self.report("FOREGROUND_APP_CHANGED", f"'{name}' came to the foreground ({title[:80]})", throttle_s=8, process=name)
            self._speak("Return to the examination window.")
            self._focus_exam_window()

        # ---- main watchdog ----------------------------------------------------------------------
        def _scan_processes(self, procs) -> None:
            keep = protected_pids(procs)
            killed_labels = set()
            prohibited_running = []
            for pid, _ppid, name, path in procs:
                if pid in keep:
                    continue
                if is_blacklisted_posix(name, path):
                    label = (app_bundle_name(path) or os.path.basename(path or name) or name)
                    success = kill_tree(pid, procs)
                    if label in killed_labels:
                        continue
                    killed_labels.add(label)
                    if success:
                        self.report("BLACKLISTED_PROCESS_KILLED", f"Terminated prohibited application '{label}' (PID {pid})", throttle_s=15, process=label)
                        self._speak(f"Prohibited application {label} has been closed.")
                    else:
                        prohibited_running.append(label)
                        self.report("BLACKLISTED_PROCESS_DETECTED", f"Prohibited application '{label}' is running (PID {pid}) and could not be terminated automatically", throttle_s=30, process=label)
                        self._speak(f"Please close {label} to continue.")
            self._is_sanitized = (len(prohibited_running) == 0)

        def watchdog_loop(self) -> None:
            if self._vm:
                self.report("VIRTUAL_MACHINE_DETECTED", f"Workstation appears to be a virtual machine: {self._vm}", throttle_s=600)
            while self.running:
                try:
                    monitors = count_displays()
                    if monitors > 1:
                        self.report("MULTIPLE_MONITORS_DETECTED", f"{monitors} displays connected", throttle_s=20)
                        self._speak("Multiple displays detected. Disconnect the second screen.")
                    remote = detect_remote_session()
                    if remote:
                        self.report("REMOTE_SESSION_DETECTED", f"Running inside a remote session: {remote}", throttle_s=60)
                    procs = process_snapshot()
                    self._scan_processes(procs)
                    if IS_MAC and any(n.lower() in ("screensharingd", "screensharingagent", "ardagent") for _p, _pp, n, _x in procs):
                        self.report("REMOTE_SESSION_DETECTED", "macOS Screen Sharing / Remote Management is active", throttle_s=60)
                    self._check_foreground()
                    drives = removable_mounts()
                    for d in sorted(drives - self._pos_drives):
                        self.report("USB_STORAGE_CONNECTED", f"Removable volume {d} connected", throttle_s=30)
                        self._speak("USB storage devices are not allowed.")
                    self._pos_drives = drives
                except Exception as exc:  # never let the loop die
                    print(f"[WATCHDOG] {exc}")
                time.sleep(0.5)  # Faster refocus: check every 0.5 seconds instead of 1.5

        def clipboard_loop(self) -> None:
            while self.running:
                if self._clip_tool:
                    for cmd in self._clip_tool:
                        if IS_MAC:
                            try:
                                subprocess.run(cmd, input=b"", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=3)
                            except (OSError, subprocess.SubprocessError):
                                pass
                        else:
                            _run(cmd, timeout=3, as_user=True)
                time.sleep(1.0)

        def volume_loop(self) -> None:
            if not self._pos_audio.available():
                return
            while self.running:
                try:
                    level, muted = self._pos_audio.get()
                    if muted or level < 0.99:
                        self._pos_audio.set(1.0, False)
                        self.report("VOLUME_RESTORED", f"Volume was {'muted' if muted else str(round(level * 100)) + '%'}; set back to 100%", throttle_s=10)
                except Exception:
                    pass
                time.sleep(1.0)

        # ---- macOS Dock & Multitouch Trackpad lockdown, user domain, restored on exit ---
        _DOCK_KEYS = ("mcx-expose-disabled", "showMissionControlGestureEnabled", "wvous-tl-corner", "wvous-tr-corner", "wvous-bl-corner", "wvous-br-corner")
        _TRACKPAD_DOMAINS = ("com.apple.AppleMultitouchTrackpad", "com.apple.driver.AppleBluetoothMultitouch.trackpad")
        _TRACKPAD_INT_KEYS = (
            "TrackpadThreeFingerHorizSwipeGesture",      # 0 = disabled (swiping spaces/full screen apps)
            "TrackpadFourFingerHorizSwipeGesture",       # 0 = disabled (swiping spaces/full screen apps)
            "TrackpadThreeFingerVertSwipeGesture",        # 0 = disabled (Mission Control / Exposé)
            "TrackpadFourFingerVertSwipeGesture",         # 0 = disabled (Mission Control / Exposé)
            "TrackpadFourFingerPinchGesture",             # 0 = disabled (Launchpad)
            "TrackpadFiveFingerPinchGesture",             # 0 = disabled (Launchpad)
            "TrackpadTwoFingerFromRightEdgeSwipeGesture", # 0 = disabled (Notification Center)
        )

        def _dock_lock(self) -> None:
            if not IS_MAC:
                return
            # 1. Dock and Mission Control
            for k in self._DOCK_KEYS:
                rc, val = _run(["defaults", "read", "com.apple.dock", k])
                self._dock_saved[f"dock:{k}"] = val if rc == 0 else None
            _run(["defaults", "write", "com.apple.dock", "mcx-expose-disabled", "-bool", "true"])
            _run(["defaults", "write", "com.apple.dock", "showMissionControlGestureEnabled", "-bool", "false"])
            for k in self._DOCK_KEYS[2:]:
                _run(["defaults", "write", "com.apple.dock", k, "-int", "0"])

            # 2. Multitouch trackpad gestures (swiping spaces/windows, Exposé, Launchpad, Notification Center)
            for dom in self._TRACKPAD_DOMAINS:
                for k in self._TRACKPAD_INT_KEYS:
                    rc, val = _run(["defaults", "read", dom, k])
                    self._dock_saved[f"{dom}:{k}"] = val if rc == 0 else None
                    _run(["defaults", "write", dom, k, "-int", "0"])

            # 3. Global swipe history navigation
            rc, val = _run(["defaults", "read", "-g", "AppleEnableSwipeNavigateWithScrolls"])
            self._dock_saved["global:AppleEnableSwipeNavigateWithScrolls"] = val if rc == 0 else None
            _run(["defaults", "write", "-g", "AppleEnableSwipeNavigateWithScrolls", "-bool", "false"])

            _run(["killall", "Dock"])
            _run(["killall", "cfprefsd"])
            try:
                os.makedirs(self.state_dir, exist_ok=True)
                with open(os.path.join(self.state_dir, "dock_state.json"), "w") as fh:
                    json.dump(self._dock_saved, fh)
            except OSError:
                pass

        def _dock_restore(self) -> None:
            if not IS_MAC:
                return
            saved = self._dock_saved
            if not saved:
                path = os.path.join(self.state_dir, "dock_state.json")
                try:
                    with open(path) as fh:
                        saved = json.load(fh)
                except (OSError, ValueError):
                    return
            for entry, v in saved.items():
                if ":" not in entry:
                    # Legacy dock key format
                    k = entry
                    if v is None:
                        _run(["defaults", "delete", "com.apple.dock", k])
                    else:
                        flag = "-bool" if k in ("mcx-expose-disabled", "showMissionControlGestureEnabled") else "-int"
                        _run(["defaults", "write", "com.apple.dock", k, flag, ("true" if v in ("1", "true") else "false") if flag == "-bool" else v])
                    continue

                prefix, k = entry.split(":", 1)
                if prefix == "dock":
                    if v is None:
                        _run(["defaults", "delete", "com.apple.dock", k])
                    else:
                        flag = "-bool" if k in ("mcx-expose-disabled", "showMissionControlGestureEnabled") else "-int"
                        _run(["defaults", "write", "com.apple.dock", k, flag, ("true" if v in ("1", "true") else "false") if flag == "-bool" else v])
                elif prefix in self._TRACKPAD_DOMAINS:
                    if v is None:
                        _run(["defaults", "delete", prefix, k])
                    else:
                        _run(["defaults", "write", prefix, k, "-int", str(v)])
                elif prefix == "global":
                    if v is None:
                        _run(["defaults", "delete", "-g", k])
                    else:
                        _run(["defaults", "write", "-g", k, "-bool", ("true" if v in ("1", "true") else "false")])

            _run(["killall", "Dock"])
            _run(["killall", "cfprefsd"])
            self._dock_saved = {}
            try:
                os.unlink(os.path.join(self.state_dir, "dock_state.json"))
            except OSError:
                pass

        # ---- lifecycle -----------------------------------------------------------------------------
        def start(self) -> None:
            self._dock_lock()
            super().start()

        def stop(self) -> None:
            super().stop()
            if self._guard:
                self._guard.close()
            if self._pos_vol is not None:
                try:
                    self._pos_audio.set(*self._pos_vol)
                except Exception:
                    pass
                self._pos_vol = None
            self._dock_restore()

    return PosixWatchdog


def make_watchdog(*args, **kwargs):
    return _make_watchdog_class()(*args, **kwargs)


def run_policy(action: str, server: str, state_dir: str) -> int:
    """Entry for `proctor_agent.py --policy apply|restore` (run through sudo by the launcher)."""
    if _euid() != 0:
        print("[POLICY] root privileges are required to manage browser policies.")
        return 1
    if action == "apply":
        paths = policy_apply(server, state_dir)
        print(f"[POLICY] Browser lockdown applied ({len(paths)} file(s)).")
    else:
        paths = policy_restore(state_dir)
        print(f"[POLICY] Browser lockdown removed ({len(paths)} file(s)).")
    return 0
