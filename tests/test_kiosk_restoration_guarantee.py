import os
import re
import sys
from pathlib import Path
import pytest

PROJECT_ROOT = Path(__file__).resolve().parent.parent

def test_assistant_modal_no_completion_summary():
    """Verify that AssistantModal.jsx in the student portal does not show the Exam Completion Summary box."""
    modal_src = (PROJECT_ROOT / "frontend" / "src" / "components" / "Student" / "AssistantModal.jsx").read_text(encoding="utf-8")
    assert "Exam Completion Summary" not in modal_src
    assert "Unattempted" not in modal_src
    assert "unanswered question(s)" not in modal_src
    assert "Marked Review" not in modal_src

def test_student_app_auto_close_kiosk():
    """Verify that StudentApp.jsx includes an automated window close timer upon submission/conclusion."""
    app_src = (PROJECT_ROOT / "frontend" / "src" / "components" / "Student" / "StudentApp.jsx").read_text(encoding="utf-8")
    assert "window.open('', '_self', '')" in app_src
    assert "window.close()" in app_src
    assert "isSubmitted" in app_src

def test_proctor_agent_finishing_and_browser_teardown():
    """Verify that proctor_agent.py terminates kiosk browser and writes multi-dir flags on exam completion."""
    agent_src = (PROJECT_ROOT / "client_agent" / "proctor_agent.py").read_text(encoding="utf-8")
    assert "_terminate_kiosk_browser" in agent_src
    assert "finished.flag" in agent_src
    assert "ExamProctor" in agent_src
    assert "UAIExam" in agent_src
    assert "SPI_SETGESTUREVISUALIZATION" in agent_src or "0x201B" in agent_src

def test_launch_kiosk_bat_watchdog_and_restoration():
    """Verify launch_exam_kiosk.bat watchdog loop does not deadlock on lockfile and calls RESTORE_STUDENT_LAPTOP.bat."""
    kiosk_bat = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_text(encoding="utf-8")
    assert "BrowserRunning" in kiosk_bat
    assert "HasFinishedFlag" in kiosk_bat
    assert "finished*.flag" in kiosk_bat
    assert "RESTORE_STUDENT_LAPTOP.bat" in kiosk_bat
    assert "ThreeFingerSlideHorzAction" in kiosk_bat
    assert "FourFingerSlideHorzAction" in kiosk_bat
    assert 'set "EXAM_LAUNCHER_HANDLES_RESTORE=1"' in kiosk_bat
    assert "ExamKernUnlock2" in kiosk_bat or "UaiKernUnlock2" in kiosk_bat
    # Restoration MUST run synchronously BEFORE any script/zip/folder deletion
    restore_pos = kiosk_bat.index('call "%~dp0RESTORE_STUDENT_LAPTOP.bat" --silent')
    cd_temp_pos = kiosk_bat.index('cd /d "%TEMP%"')
    folder_rm_pos = kiosk_bat.index("Remove-Item -LiteralPath $f -Recurse -Force")
    assert restore_pos < cd_temp_pos < folder_rm_pos
    assert "Set-Location -LiteralPath $env:TEMP" in kiosk_bat
    assert "[Environment]::CurrentDirectory = $env:TEMP" in kiosk_bat


def test_extracted_kiosk_folder_and_zip_cleanup_on_windows(tmp_path):
    """Verify the cleanup routine releases directory handles and deletes extracted exam folder & zip."""
    if sys.platform != "win32":
        pytest.skip("Windows PowerShell folder cleanup simulation")
    import subprocess

    parent = tmp_path / "Downloads"
    parent.mkdir()
    zip_file = parent / "UAI_Exam_Kiosk_ROLL1.zip"
    zip_file.write_bytes(b"PK\x05\x06" + b"\x00" * 18)

    ext_dir = parent / "UAI_Exam_Kiosk_ROLL1"
    ext_dir.mkdir()
    bat_file = ext_dir / "UAI_Exam_Kiosk_ROLL1.bat"
    bat_file.write_text("@echo off\r\n", encoding="utf-8")
    (ext_dir / "RESTORE_STUDENT_LAPTOP.bat").write_text("@echo off\r\n", encoding="utf-8")

    ps_cmd = (
        "$f = $env:TEST_SELF_FOLDER; "
        "[Environment]::CurrentDirectory = $env:TEMP; "
        "Set-Location -LiteralPath $env:TEMP; "
        "Get-ChildItem -LiteralPath (Split-Path -Parent $f) -Filter 'UAI_Exam_Kiosk*.zip' -Force -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue; "
        "Remove-Item -LiteralPath $env:TEST_SELF_BAT -Force -ErrorAction SilentlyContinue; "
        "$bn = Split-Path -Leaf $f; "
        "if ($bn -match '^(UAI_Exam|Exam_Kiosk|ExamProctor)' -or ((Get-ChildItem -LiteralPath $f -Force -ErrorAction SilentlyContinue | Measure-Object).Count -eq 0)) { "
        "Remove-Item -LiteralPath $f -Recurse -Force -ErrorAction SilentlyContinue }"
    )
    env = dict(os.environ, TEST_SELF_FOLDER=str(ext_dir), TEST_SELF_BAT=str(bat_file))
    # Spawn WITH cwd=ext_dir to prove Set-Location $env:TEMP releases the handle!
    res = subprocess.run(["powershell", "-NoProfile", "-Command", ps_cmd], cwd=str(ext_dir), env=env, timeout=15)
    assert res.returncode == 0
    assert not zip_file.exists()
    assert not bat_file.exists()
    assert not ext_dir.exists()

def test_release_packaging_includes_restore_student_laptop():
    """Verify release packager and backend zip builder include RESTORE_STUDENT_LAPTOP.bat."""
    packager_src = (PROJECT_ROOT / "scripts" / "package_kiosk_releases.py").read_text(encoding="utf-8")
    assert "RESTORE_STUDENT_LAPTOP.bat" in packager_src
    backend_main = (PROJECT_ROOT / "backend" / "main.py").read_text(encoding="utf-8")
    assert "RESTORE_STUDENT_LAPTOP.bat" in backend_main


def test_launch_kiosk_cleans_stale_finished_flags_before_start():
    """Verify launchers purge stale finished*.flag across ALL state dirs before starting the agent."""
    kiosk_bat = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_text(encoding="utf-8")
    agent_start_pos = kiosk_bat.index('start "" %AGENT_CMD% --server')
    for expected_dir in ("%STATE_DIR%", "%ProgramData%\\ExamProctor", "%ProgramData%\\UAIExam", "%USERPROFILE%\\.uai_exam"):
        clean_snip = f'del /q "{expected_dir}\\finished*.flag"'
        assert clean_snip in kiosk_bat, f"Missing stale flag cleanup for {expected_dir}"
        assert kiosk_bat.index(clean_snip) < agent_start_pos
    assert "$loopTicks -ge 4" in kiosk_bat

    kiosk_sh = (PROJECT_ROOT / "launch_exam_kiosk.sh").read_text(encoding="utf-8")
    assert '/tmp/uai_exam/finished*.flag' in kiosk_sh
    assert '$HOME/.uai_exam"/finished*.flag' in kiosk_sh


def test_students_directory_uses_inportal_reset_pw_modal():
    """Verify Faculty Student Directory resets passwords via an in-portal Modal (no window.prompt)."""
    students_src = (PROJECT_ROOT / "frontend" / "src" / "components" / "Faculty" / "pages" / "StudentsPage.jsx").read_text(encoding="utf-8")
    assert "window.prompt" not in students_src
    assert "dialog === 'reset-pw'" in students_src
    assert 'f-input-icon' in students_src
    assert 'f-pw-toggle' in students_src
    assert 'f-btn f-btn-primary' in students_src
    assert 'autoComplete="new-password"' in students_src
    assert 'data-lpignore="true"' in students_src


def test_restore_student_laptop_bat_complete_parity():
    """Verify RESTORE_STUDENT_LAPTOP.bat restores HKLM touchpad snapshots, NoLogoff/NoClose, firewall rules, and blankers."""
    restore_bat = (PROJECT_ROOT / "RESTORE_STUDENT_LAPTOP.bat").read_text(encoding="utf-8")
    assert "orig_touchpad_hklm.reg" in restore_bat
    assert "NoLogoff" in restore_bat
    assert "NoClose" in restore_bat
    assert "ExamProctor - Secondary Display Disabled" in restore_bat
    assert "UAI Exam - Secondary Display Disabled" in restore_bat
    assert "ExamProctor - HTTP" in restore_bat
    assert "ExamKernUnlock" in restore_bat
    assert "VideoCaptureAllowed" in restore_bat
    assert "AudioCaptureAllowed" in restore_bat
    assert "DisableTaskMgr" in restore_bat
    assert "bthserv" in restore_bat and "Audiosrv" in restore_bat
