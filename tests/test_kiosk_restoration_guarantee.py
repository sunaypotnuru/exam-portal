import os
import re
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
    assert "SPI_SETTOUCHPADGESTURES" in agent_src or "0x0057" in agent_src

def test_launch_kiosk_bat_watchdog_and_restoration():
    """Verify launch_exam_kiosk.bat watchdog loop does not deadlock on lockfile and calls RESTORE_STUDENT_LAPTOP.bat."""
    kiosk_bat = (PROJECT_ROOT / "launch_exam_kiosk.bat").read_text(encoding="utf-8")
    assert "BrowserRunning" in kiosk_bat
    assert "HasFinishedFlag" in kiosk_bat
    assert "finished*.flag" in kiosk_bat
    assert "RESTORE_STUDENT_LAPTOP.bat" in kiosk_bat
    assert "ThreeFingerSlideHorzAction" in kiosk_bat
    assert "FourFingerSlideHorzAction" in kiosk_bat

def test_release_packaging_includes_restore_student_laptop():
    """Verify release packager and backend zip builder include RESTORE_STUDENT_LAPTOP.bat."""
    packager_src = (PROJECT_ROOT / "scripts" / "package_kiosk_releases.py").read_text(encoding="utf-8")
    assert "RESTORE_STUDENT_LAPTOP.bat" in packager_src
    backend_main = (PROJECT_ROOT / "backend" / "main.py").read_text(encoding="utf-8")
    assert "RESTORE_STUDENT_LAPTOP.bat" in backend_main
