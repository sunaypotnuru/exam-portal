#!/usr/bin/env python3
"""
===============================================================================
ExamProctor v1 - Multi-Platform Release Asset Packager
===============================================================================
Packages standalone student kiosk launchers and security watchdog agents for:
  - Windows 10/11: .bat launcher, .exe binary / python agent, RESTORE_STUDENT_LAPTOP.bat, unlock.ps1
  - Linux (Ubuntu/Debian/Fedora, X11/Wayland): .sh launcher, native/posix agent, restore_workstation.sh
  - macOS 12+ (Monterey, Ventura, Sonoma, Sequoia): .command/.sh launcher, native/posix agent, restore_workstation.sh

Outputs zip bundles and standalone scripts to release-assets/ along with SHA256SUMS.txt.
Can be executed in GitHub Actions CI or locally on any development host.
===============================================================================
"""

import hashlib
import io
import os
import shutil
import stat
import sys
import time
from pathlib import Path
import zipfile

PROJECT_ROOT = Path(__file__).resolve().parent.parent
RELEASE_DIR = PROJECT_ROOT / "release-assets"
CLIENT_AGENT_DIR = PROJECT_ROOT / "client_agent"


WINDOWS_README = """==========================================================
   UAI LAB EXAMINATIONS - SECURE KIOSK WORKSTATION LAUNCHER
   PLATFORM: WINDOWS 10 / 11
==========================================================

QUICK START INSTRUCTIONS:
1. Extract this entire zip file to a folder on your computer
   (e.g., Downloads or Desktop). Do NOT run directly inside the ZIP.
2. Right-click on 'launch_exam_kiosk.bat' and select:
   'Run as administrator'
3. If prompted for Server URL / IP, verify or enter your lab server URL:
   Default: http://localhost:8080/
   For lab LAN: http://<server-ip>:8080/
4. Enter your Student Roll Number, Exam Lab ID, and Entry Password
   (when using the generic launcher). Personalized bundles pre-fill these.

REQUIREMENTS:
- Official Google Chrome must be installed (Microsoft Edge, Opera, Brave,
  and Firefox are blocked during the examination).

IF ANTIVIRUS OR SMARTSCREEN BLOCKS EXECUTION:
- Right-click 'launch_exam_kiosk.bat' -> Properties -> check 'Unblock' -> OK.
- Windows SmartScreen: Click 'More info' -> 'Run anyway'.
- McAfee / Defender: Select 'Allow this file' or 'Exclude from scan'.
  (Administrator rights are required to enforce browser policies and keyboard locks.)

AFTER EXAM SUBMISSION / EMERGENCY RESTORE:
- The exam session automatically unlocks, restores workstation policies/audio,
  cleans up temporary files, and exits.
- If an unexpected power cut or crash interrupted restoration, run
  'RESTORE_STUDENT_LAPTOP.bat' as Administrator (or visit '/unlock' on the portal).
==========================================================
"""

LINUX_README = """==========================================================
   UAI LAB EXAMINATIONS - SECURE KIOSK WORKSTATION LAUNCHER
   PLATFORM: LINUX (X11 / WAYLAND)
==========================================================

QUICK START INSTRUCTIONS:
1. Extract this entire zip file:
   unzip UAI_Exam_Kiosk_Linux.zip -d uai_exam
   cd uai_exam
2. Make sure execution permissions are set:
   chmod +x launch_exam_kiosk.sh restore_workstation.sh
3. Run the launcher:
   bash ./launch_exam_kiosk.sh
   (Or: bash ./launch_exam_kiosk.sh http://<server-ip>:8080/)
4. Enter your sudo password when prompted (elevates only the keyboard/evdev
   lockdown agent; Chrome runs as your normal desktop user).

PREREQUISITES:
- Official Google Chrome installed (Edge, Opera, Brave, Firefox, and Chromium forks are blocked)
- Sudo privileges (required for evdev low-level keyboard grab and /etc managed policies)
- Recommended session: Xorg (on Wayland, focus tracking is limited while evdev keyboard lock remains active)

AFTER EXAM SUBMISSION / EMERGENCY RESTORE:
- Workstation settings and keyboard grab are restored automatically upon exit.
- In case of an unexpected crash or power loss, run:
  sudo bash ./restore_workstation.sh   (or visit '/unlock' on the portal)
==========================================================
"""

MACOS_README = """==========================================================
   UAI LAB EXAMINATIONS - SECURE KIOSK WORKSTATION LAUNCHER
   PLATFORM: macOS 12+ (INTEL & APPLE SILICON)
==========================================================

QUICK START INSTRUCTIONS:
1. Extract this entire zip archive in Downloads or Desktop.
2. Run the launcher (requires Official Google Chrome; Safari/Edge/Brave/Opera/Firefox are blocked):
   Option A (Terminal): Open Terminal in the extracted folder and run:
     bash ./launch_exam_kiosk.sh
   Option B (Finder): Right-click 'launch_exam_kiosk.command' -> Open (confirm Gatekeeper if prompted).
3. Enter your Mac administrator (sudo) password when prompted inside Terminal.

FIRST-TIME ACCESSIBILITY & INPUT MONITORING PERMISSIONS:
- macOS requires Accessibility AND Input Monitoring permissions for keyboard enforcement.
  When prompted, open:
  System Settings -> Privacy & Security -> Accessibility (and Input Monitoring)
  and enable Terminal (or iTerm2). The exam cannot start until permission is granted.

AFTER EXAM SUBMISSION / EMERGENCY RESTORE:
- The kiosk window will close and Dock/trackpad/audio settings restore automatically.
- Note: you do NOT need to type 'sudo' before running the launcher — just run:
  bash ./launch_exam_kiosk.sh   (it prompts for your Mac password only for Chrome policies).
- In case of unexpected termination, failed launch, or power loss, run:
  bash ./restore_workstation.sh --force   (or double-click Restore_Student_Mac.command, or visit '/unlock').
==========================================================
"""

MACOS_RESTORE_COMMAND = """#!/usr/bin/env bash
cd "$(dirname "$0")" || exit 1
bash ./restore_workstation.sh --force
printf '\\nPress Enter to close...'
read -r _
"""


def _normalize_line_endings(content: bytes, crlf: bool = False) -> bytes:
    """Normalize line endings to CRLF for Windows, LF for POSIX."""
    # First convert all CRLF and CR to LF
    text = content.replace(b"\r\n", b"\n").replace(b"\r", b"\n")
    if crlf:
        return text.replace(b"\n", b"\r\n")
    return text


def _add_file_to_zip(zf: zipfile.ZipFile, arcname: str, data: bytes, is_exec: bool = False, is_win: bool = False):
    """Add a file to a zip archive with proper POSIX permissions or Windows flags."""
    info = zipfile.ZipInfo(arcname, date_time=time.localtime()[:6])
    info.compress_type = zipfile.ZIP_DEFLATED
    if is_win:
        info.create_system = 0  # Windows
        info.external_attr = 0o644 << 16
    else:
        info.create_system = 3  # Unix
        mode = 0o755 if is_exec else 0o644
        info.external_attr = mode << 16
    zf.writestr(info, data)


def package_windows(dist_dir: Path):
    """Package Windows Kiosk zip and standalone scripts."""
    zip_path = dist_dir / "UAI_Exam_Kiosk_Windows.zip"
    print(f"[*] Packaging Windows release -> {zip_path.name}")

    bat_launcher = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_bytes()
    restore_laptop_bat = (PROJECT_ROOT / "RESTORE_STUDENT_LAPTOP.bat").read_bytes()
    pre_exam_bat = (PROJECT_ROOT / "pre_exam_check.bat").read_bytes()
    unlock_ps1 = (PROJECT_ROOT / "unlock.ps1").read_bytes()

    bat_launcher_crlf = _normalize_line_endings(bat_launcher, crlf=True)
    restore_laptop_bat_crlf = _normalize_line_endings(restore_laptop_bat, crlf=True)
    pre_exam_bat_crlf = _normalize_line_endings(pre_exam_bat, crlf=True)
    unlock_ps1_crlf = _normalize_line_endings(unlock_ps1, crlf=True)

    # Standalone files
    (dist_dir / "launch_exam_kiosk.bat").write_bytes(bat_launcher_crlf)
    (dist_dir / "RESTORE_STUDENT_LAPTOP.bat").write_bytes(restore_laptop_bat_crlf)
    (dist_dir / "pre_exam_check.bat").write_bytes(pre_exam_bat_crlf)
    (dist_dir / "unlock.ps1").write_bytes(unlock_ps1_crlf)

    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        _add_file_to_zip(zf, "launch_exam_kiosk.bat", bat_launcher_crlf, is_win=True)
        _add_file_to_zip(zf, "RESTORE_STUDENT_LAPTOP.bat", restore_laptop_bat_crlf, is_win=True)
        _add_file_to_zip(zf, "unlock.ps1", unlock_ps1_crlf, is_win=True)
        _add_file_to_zip(zf, "README_INSTRUCTIONS.txt", _normalize_line_endings(WINDOWS_README.encode("utf-8"), crlf=True), is_win=True)

        # Include client_agent executable if available (omit readable .py source)
        exe_src = CLIENT_AGENT_DIR / "dist" / "exam_proctor_agent.exe"
        if exe_src.is_file():
            print(f"  [+] Including compiled binary: {exe_src.name} ({exe_src.stat().st_size:,} bytes)")
            _add_file_to_zip(zf, "exam_proctor_agent.exe", exe_src.read_bytes(), is_win=True)
            # Copy to dist_dir as standalone
            shutil.copy2(exe_src, dist_dir / "exam_proctor_agent.exe")
        else:
            # Fallback python source only when compiled binary does not exist
            py_agent = CLIENT_AGENT_DIR / "proctor_agent.py"
            if py_agent.is_file():
                _add_file_to_zip(zf, "proctor_agent.py", _normalize_line_endings(py_agent.read_bytes(), crlf=True), is_win=True)


def package_linux(dist_dir: Path):
    """Package Linux Kiosk zip and standalone scripts."""
    zip_path = dist_dir / "UAI_Exam_Kiosk_Linux.zip"
    print(f"[*] Packaging Linux release -> {zip_path.name}")

    sh_launcher = (PROJECT_ROOT / "launch_exam_kiosk.sh").read_bytes()
    restore_sh = (PROJECT_ROOT / "restore_workstation.sh").read_bytes()

    sh_launcher_lf = _normalize_line_endings(sh_launcher, crlf=False)
    restore_sh_lf = _normalize_line_endings(restore_sh, crlf=False)

    (dist_dir / "launch_exam_kiosk.sh").write_bytes(sh_launcher_lf)
    (dist_dir / "launch_exam_kiosk_linux.sh").write_bytes(sh_launcher_lf)
    (dist_dir / "restore_workstation.sh").write_bytes(restore_sh_lf)
    for exe_p in ("launch_exam_kiosk.sh", "launch_exam_kiosk_linux.sh", "restore_workstation.sh"):
        try:
            (dist_dir / exe_p).chmod(0o755)
        except OSError:
            pass

    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        _add_file_to_zip(zf, "launch_exam_kiosk.sh", sh_launcher_lf, is_exec=True)
        _add_file_to_zip(zf, "restore_workstation.sh", restore_sh_lf, is_exec=True)
        _add_file_to_zip(zf, "README_INSTRUCTIONS.txt", _normalize_line_endings(LINUX_README.encode("utf-8"), crlf=False))

        linux_bin = CLIENT_AGENT_DIR / "dist" / "exam_proctor_agent_linux"
        if not linux_bin.is_file():
            linux_bin = CLIENT_AGENT_DIR / "dist" / "linux" / "exam_proctor_agent"
        if linux_bin.is_file():
            print(f"  [+] Including compiled Linux binary: {linux_bin.name} ({linux_bin.stat().st_size:,} bytes)")
            _add_file_to_zip(zf, "exam_proctor_agent", linux_bin.read_bytes(), is_exec=True)
            shutil.copy2(linux_bin, dist_dir / "exam_proctor_agent_linux")
        else:
            agent_main = CLIENT_AGENT_DIR / "proctor_agent.py"
            agent_posix = CLIENT_AGENT_DIR / "proctor_agent_posix.py"
            if agent_main.is_file():
                _add_file_to_zip(zf, "proctor_agent.py", _normalize_line_endings(agent_main.read_bytes(), crlf=False))
            if agent_posix.is_file():
                _add_file_to_zip(zf, "proctor_agent_posix.py", _normalize_line_endings(agent_posix.read_bytes(), crlf=False))


def package_macos(dist_dir: Path):
    """Package macOS Kiosk zip and standalone scripts."""
    zip_path = dist_dir / "UAI_Exam_Kiosk_macOS.zip"
    print(f"[*] Packaging macOS release -> {zip_path.name}")

    sh_launcher = (PROJECT_ROOT / "launch_exam_kiosk.sh").read_bytes()
    restore_sh = (PROJECT_ROOT / "restore_workstation.sh").read_bytes()

    command_launcher_lf = _normalize_line_endings(sh_launcher, crlf=False)
    restore_sh_lf = _normalize_line_endings(restore_sh, crlf=False)

    (dist_dir / "launch_exam_kiosk.command").write_bytes(command_launcher_lf)
    (dist_dir / "launch_exam_kiosk.sh").write_bytes(command_launcher_lf)
    (dist_dir / "launch_exam_kiosk_mac.sh").write_bytes(command_launcher_lf)
    (dist_dir / "restore_workstation.sh").write_bytes(restore_sh_lf)
    for exe_p in ("launch_exam_kiosk.command", "launch_exam_kiosk.sh", "launch_exam_kiosk_mac.sh", "restore_workstation.sh"):
        try:
            (dist_dir / exe_p).chmod(0o755)
        except OSError:
            pass

    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        _add_file_to_zip(zf, "launch_exam_kiosk.command", command_launcher_lf, is_exec=True)
        _add_file_to_zip(zf, "launch_exam_kiosk.sh", command_launcher_lf, is_exec=True)
        _add_file_to_zip(zf, "restore_workstation.sh", restore_sh_lf, is_exec=True)
        _add_file_to_zip(zf, "Restore_Student_Mac.command", _normalize_line_endings(MACOS_RESTORE_COMMAND.encode("utf-8"), crlf=False), is_exec=True)
        _add_file_to_zip(zf, "README_INSTRUCTIONS.txt", _normalize_line_endings(MACOS_README.encode("utf-8"), crlf=False))

        mac_bin = CLIENT_AGENT_DIR / "dist" / "exam_proctor_agent_macos"
        if not mac_bin.is_file():
            mac_bin = CLIENT_AGENT_DIR / "dist" / "macos" / "exam_proctor_agent"
        if mac_bin.is_file():
            print(f"  [+] Including compiled macOS binary: {mac_bin.name} ({mac_bin.stat().st_size:,} bytes)")
            _add_file_to_zip(zf, "exam_proctor_agent", mac_bin.read_bytes(), is_exec=True)
            shutil.copy2(mac_bin, dist_dir / "exam_proctor_agent_macos")
        else:
            agent_main = CLIENT_AGENT_DIR / "proctor_agent.py"
            agent_posix = CLIENT_AGENT_DIR / "proctor_agent_posix.py"
            if agent_main.is_file():
                _add_file_to_zip(zf, "proctor_agent.py", _normalize_line_endings(agent_main.read_bytes(), crlf=False))
            if agent_posix.is_file():
                _add_file_to_zip(zf, "proctor_agent_posix.py", _normalize_line_endings(agent_posix.read_bytes(), crlf=False))


def compute_checksums(dist_dir: Path):
    """Generate SHA256 checksums file for all artifacts in dist_dir."""
    checksums_file = dist_dir / "SHA256SUMS.txt"
    lines = []
    print(f"[*] Generating SHA-256 Checksums -> {checksums_file.name}")

    for file_path in sorted(dist_dir.iterdir()):
        if file_path.is_file() and file_path.name != "SHA256SUMS.txt":
            h = hashlib.sha256()
            with open(file_path, "rb") as f:
                while chunk := f.read(65536):
                    h.update(chunk)
            digest = h.hexdigest()
            lines.append(f"{digest}  {file_path.name}")
            print(f"  {digest[:16]}...  {file_path.name} ({file_path.stat().st_size:,} bytes)")

    checksums_content = "\n".join(lines) + "\n"
    checksums_file.write_text(checksums_content, encoding="utf-8")


def main():
    print("=" * 80)
    print(" ExamProctor v1.0 - Multi-Platform Release Asset Packager")
    print("=" * 80)

    RELEASE_DIR.mkdir(parents=True, exist_ok=True)

    package_windows(RELEASE_DIR)
    package_linux(RELEASE_DIR)
    package_macos(RELEASE_DIR)
    compute_checksums(RELEASE_DIR)

    print("=" * 80)
    print(f"[SUCCESS] All release assets successfully built in: {RELEASE_DIR}")
    print("=" * 80)


if __name__ == "__main__":
    main()
