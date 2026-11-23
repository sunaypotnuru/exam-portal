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
