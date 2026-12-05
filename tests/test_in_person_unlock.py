import pytest
from unittest.mock import MagicMock, patch
from main import app, _is_authorized_faculty_override, StudentUnlockReq
from config import SUPER_ADMIN_PASSWORD


def test_is_authorized_faculty_override_superadmin():
    is_override, role_desc = _is_authorized_faculty_override(SUPER_ADMIN_PASSWORD, {})
    assert is_override is True
    assert "Super Administrator" in role_desc


def test_is_authorized_faculty_override_empty():
    is_override, role_desc = _is_authorized_faculty_override("", {})
    assert is_override is False
    assert role_desc == ""


def test_is_authorized_faculty_override_wrong():
    is_override, role_desc = _is_authorized_faculty_override(
        "completely_wrong_pass_12345", {}
    )
    assert is_override is False
    assert role_desc == ""


@pytest.mark.asyncio
async def test_student_unlock_endpoint_logic():
    # Verify StudentUnlockReq schema and endpoint import
    from main import student_in_person_unlock, StudentUnlockReq

    assert student_in_person_unlock is not None
    assert StudentUnlockReq(password="test").password == "test"


def test_verify_student_credentials_success(client):
    from exam_service import service

    res = service.verify_student_credentials(
        "UAI05BT12500", "test@gmail.com", "exam2026"
    )
    assert res["status"] == "success"
    assert res["verified"] is True
    assert res["student"]["roll_number"] == "UAI05BT12500"
    assert "windows_bat" in res["download_urls"]
    assert "linux_mac_sh" in res["download_urls"]


def test_verify_student_credentials_invalid_password(client):
    from exam_service import service, ServiceError

    with pytest.raises(ServiceError) as exc:
        service.verify_student_credentials(
            "UAI05BT12500", "test@gmail.com", "wrongpass"
        )
    assert exc.value.status == 401
    assert "Invalid password" in exc.value.detail


def test_verify_student_credentials_not_found(client):
    from exam_service import service, ServiceError

    with pytest.raises(ServiceError) as exc:
        service.verify_student_credentials(
            "NONEXISTENT999", "nonexistent@gmail.com", "exam2026"
        )
    assert exc.value.status == 401
    assert "not found in the database" in exc.value.detail


def test_api_unlock_verify_endpoint(client):
    resp = client.post(
        "/api/unlock/verify",
        json={
            "uuid": "UAI05BT12500",
            "email": "student@gmail.com",
            "password": "exam2026",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["verified"] is True
    assert data["student"]["roll_number"] == "UAI05BT12500"


def test_api_unlock_verify_invalid(client):
    resp = client.post(
        "/api/unlock/verify",
        json={
            "uuid": "UAI05BT12500",
            "email": "student@gmail.com",
            "password": "incorrectpassword",
        },
    )
    assert resp.status_code == 401


def test_restore_scripts_download(client):
    # Test batch download
    r_bat = client.get("/api/kiosk/restore_workstation.bat")
    assert r_bat.status_code == 200
    assert len(r_bat.content) > 0

    # Test powershell download
    r_ps1 = client.get("/unlock.ps1")
    assert r_ps1.status_code == 200
    assert len(r_ps1.content) > 0

    # Test shell script download
    r_sh = client.get("/api/kiosk/restore_workstation.sh")
    assert r_sh.status_code == 200
    assert len(r_sh.content) > 0


def test_branding_short_name_dynamic():
    from exam_service import service

    actor = {"email": "admin@institution.edu", "role": "SUPER_ADMIN"}
    orig = service.get_branding()
    try:
        service.update_branding({"short_name": "EXAM"}, actor)
        b = service.get_branding()
        assert b.get("short_name") == "EXAM"

        service.update_branding({"short_name": "TESTLAB"}, actor)
        b2 = service.get_branding()
        assert b2.get("short_name") == "TESTLAB"

        # Mixed/lowercase short_name must be preserved verbatim (no forced uppercase)
        service.update_branding({"short_name": "MyUni"}, actor)
        b3 = service.get_branding()
        assert b3.get("short_name") == "MyUni"
    finally:
        service.update_branding(orig, actor)


def test_frontend_short_name_preserves_admin_casing():
    from pathlib import Path

    root = Path(__file__).resolve().parent.parent
    for rel in (
        "frontend/src/components/Faculty/pages/SettingsPage.jsx",
        "frontend/src/components/Common/ExamLogo.jsx",
        "frontend/src/components/Student/UnlockPortal.jsx",
        "frontend/src/components/Student/StudentLoginModal.jsx",
        "frontend/src/components/Faculty/SlotFormModal.jsx",
    ):
        src = (root / rel).read_text(encoding="utf-8")
        for line in src.splitlines():
            if "short_name" in line:
                assert ".toUpperCase()" not in line, f"{rel} still uppercases short_name: {line}"
