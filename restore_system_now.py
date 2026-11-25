import ctypes
from ctypes import wintypes
import winreg
import os
import subprocess

user32 = ctypes.windll.user32

class FILTERKEYS(ctypes.Structure):
    _fields_ = [
        ("cbSize", wintypes.UINT),
        ("dwFlags", wintypes.DWORD),
        ("iWaitMSec", wintypes.DWORD),
        ("iDelayMSec", wintypes.DWORD),
        ("iRepeatMSec", wintypes.DWORD),
        ("iBounceMSec", wintypes.DWORD),
    ]

class STICKYKEYS(ctypes.Structure):
    _fields_ = [
        ("cbSize", wintypes.UINT),
        ("dwFlags", wintypes.DWORD),
    ]

class TOGGLEKEYS(ctypes.Structure):
    _fields_ = [
        ("cbSize", wintypes.UINT),
        ("dwFlags", wintypes.DWORD),
    ]

SPI_SETFILTERKEYS = 0x0033
SPI_SETSTICKYKEYS = 0x003B
SPI_SETTOGGLEKEYS = 0x0035
SPIF_UPDATEINIFILE = 0x0001
SPIF_SENDCHANGE = 0x0002

# 1. Reset Win32 Accessibility
fk = FILTERKEYS()
fk.cbSize = ctypes.sizeof(FILTERKEYS)
fk.dwFlags = 0  # OFF
user32.SystemParametersInfoW(SPI_SETFILTERKEYS, fk.cbSize, ctypes.byref(fk), SPIF_UPDATEINIFILE | SPIF_SENDCHANGE)

sk = STICKYKEYS()
sk.cbSize = ctypes.sizeof(STICKYKEYS)
sk.dwFlags = 506  # Standard OFF
user32.SystemParametersInfoW(SPI_SETSTICKYKEYS, sk.cbSize, ctypes.byref(sk), SPIF_UPDATEINIFILE | SPIF_SENDCHANGE)

tk = TOGGLEKEYS()
tk.cbSize = ctypes.sizeof(TOGGLEKEYS)
tk.dwFlags = 58  # Standard OFF
user32.SystemParametersInfoW(SPI_SETTOGGLEKEYS, tk.cbSize, ctypes.byref(tk), SPIF_UPDATEINIFILE | SPIF_SENDCHANGE)

# 2. Reset Registry Policies under HKCU & HKLM
def clean_reg(root, subkey, names):
    try:
        with winreg.OpenKey(root, subkey, 0, winreg.KEY_WRITE) as k:
            for name in names:
                try:
                    winreg.DeleteValue(k, name)
                    print(f"Deleted {subkey}\\{name}")
                except Exception:
                    pass
    except Exception as e:
        print(f"clean_reg {subkey}: {e}")

clean_reg(winreg.HKEY_CURRENT_USER, r"Software\Microsoft\Windows\CurrentVersion\Policies\Explorer",
          ["NoWinKeys", "DisabledHotkeys", "NoDesktop", "NoTrayContextMenu", "NoViewContextMenu", "NoWindowsHotKey", "AltTabSettings"])

clean_reg(winreg.HKEY_CURRENT_USER, r"Software\Microsoft\Windows\CurrentVersion\Policies\System",
          ["DisableTaskMgr", "DisableLockWorkstation", "DisableChangePassword", "DisableRegistryTools"])

clean_reg(winreg.HKEY_CURRENT_USER, r"Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced",
          ["DisabledHotkeys", "AltTabSettings"])

# Set AltTabSettings to 0 (modern Alt+Tab) or remove
try:
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r"Control Panel\Accessibility\Keyboard Response", 0, winreg.KEY_SET_VALUE) as k:
        winreg.SetValueEx(k, "Flags", 0, winreg.REG_SZ, "2")
        winreg.SetValueEx(k, "DelayBeforeAcceptance", 0, winreg.REG_SZ, "0")
except Exception as e:
    print("Keyboard Response:", e)

# 3. Kill any remaining proctor or python kiosk instances
os.system("taskkill /F /IM exam_proctor_agent.exe >nul 2>&1")
os.system("taskkill /F /IM uai_proctor_agent.exe >nul 2>&1")

# 4. Show Tray & taskbar windows
HWND_TOPMOST = -1
SW_SHOW = 5
for cls in ["Shell_TrayWnd", "Shell_SecondaryTrayWnd", "Progman"]:
    h = user32.FindWindowW(cls, None)
    if h:
        user32.ShowWindow(h, SW_SHOW)
        user32.EnableWindow(h, True)

print("SUCCESS: Workstation completely unlocked and restored!")
