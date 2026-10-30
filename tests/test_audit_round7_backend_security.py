"""
===============================================================================
TEST SUITE: ROUND 7 BACKEND AND API SECURITY HARDENING AUDIT
===============================================================================
Verifies:
  1. Authorization & Role Bypasses (faculty_editor, super_admin_auth, kiosk_auth)
  2. Path traversal defenses (artifact paths, safe_rel_path, symlink rejection)
  3. Database query safety & identifier validation
  4. Submission immutability and post-submission write lockouts
  5. Faculty grading bounds and input validation
  6. Robustness against malformed/Unicode tokens
===============================================================================
"""

import io
import math
import uuid
import pytest
import zipfile
from fastapi import HTTPException
from fastapi.testclient import TestClient

from main import app, faculty_editor, super_admin_auth, kiosk_auth
from exam_service import service, ServiceError
from security import verify_token, sign_token, agent_key
from database import repo, DatabaseError, _check_ident
from evidence_packager import package_draft_files, verify_and_unpack
from polyglot_sandbox import safe_rel_path
from config import HMAC_SECRET_KEY, SUPER_ADMIN_EMAIL


@pytest.fixture
def test_slot_and_cand():
    uid = uuid.uuid4().hex[:6].upper()
    slot = service.create_slot({
        "exam_lab_id": f"UAIEXAM-R7-{uid}",
        "exam_title": "Round 7 Security Hardening",
        "faculty_in_charge": "Prof. Security",
        "entry_password": "enter-r7-pw",
        "viva_password": "viva-r7-pw",
        "finish_password": "finish-r7-pw",
        "duration_mins": 120,
        "num_sets": 2,
    }, {"email": SUPER_ADMIN_EMAIL, "role": "SUPER_ADMIN"})
    cand = service.add_candidate(slot["id"], {
        "roll_number": f"UAIR7{uid}",
        "full_name": "R7 Candidate",
        "password": "cand-password",
        "assigned_set": "SET_A",
    }, {"email": SUPER_ADMIN_EMAIL, "role": "SUPER_ADMIN"})
    slot = service.launch_slot(slot["id"], {"email": SUPER_ADMIN_EMAIL, "role": "SUPER_ADMIN"})
    return slot, cand


def test_faculty_editor_strictly_enforces_roles():
    # Only FACULTY and SUPER_ADMIN allowed; INVIGILATOR or unrecognized roles rejected with 403
    invigilator = {"email": "inv@test.com", "role": "INVIGILATOR"}
    with pytest.raises(HTTPException) as exc1:
        faculty_editor(invigilator)
    assert exc1.value.status_code == 403

    unknown_role = {"email": "guest@test.com", "role": "GUEST"}
    with pytest.raises(HTTPException) as exc2:
        faculty_editor(unknown_role)
    assert exc2.value.status_code == 403

    faculty_user = {"email": "fac@test.com", "role": "FACULTY"}
    assert faculty_editor(faculty_user) == faculty_user

    admin_user = {"email": "admin@test.com", "role": "SUPER_ADMIN"}
    assert faculty_editor(admin_user) == admin_user
    assert super_admin_auth(admin_user) == admin_user


def test_super_admin_self_demotion_prevention(client, test_slot_and_cand):
    # Verify Super Admin cannot accidentally demote their own account role via /api/faculty/users
    admin_token = sign_token("faculty", {"email": SUPER_ADMIN_EMAIL, "tv": 1}, 3600)
    headers = {"Authorization": f"Bearer {admin_token}"}
    res = client.post("/api/faculty/users", headers=headers, json={
        "email": SUPER_ADMIN_EMAIL,
        "password": "new_super_secret_pw",
        "full_name": "Prof. Sunay Potnuru",
        "role": "INVIGILATOR",
    })
    assert res.status_code == 400
    assert "demote" in res.json()["detail"].lower()


def test_kiosk_auth_dependency(client, test_slot_and_cand):
    slot, cand = test_slot_and_cand
    valid_key = agent_key(slot["id"], cand["roll_number"])

    # Missing kiosk authentication headers -> 401
    class DummyReq:
        def __init__(self, headers=None, query=None):
            self.headers = headers or {}
            self.query_params = query or {}

    with pytest.raises(HTTPException) as exc:
        kiosk_auth(DummyReq())
    assert exc.value.status_code == 401

    # Valid kiosk headers -> resolves slot and candidate
    req = DummyReq(headers={
        "x-slot-id": slot["id"],
        "x-roll-number": cand["roll_number"],
        "x-agent-key": valid_key,
    })
    resolved_slot, resolved_cand = kiosk_auth(req)
    assert resolved_slot["id"] == slot["id"]
    assert resolved_cand["roll_number"] == cand["roll_number"]


def test_verify_token_malformed_and_unicode():
    # Must never raise 500 unhandled errors on malformed, non-string, or non-ASCII tokens
    assert verify_token(None, "student") is None
    assert verify_token(12345, "student") is None
    assert verify_token("", "student") is None
    assert verify_token("no_dots_here", "student") is None
    assert verify_token("malformed.sig", "student") is None
    assert verify_token("invalid_base64_!@#$.sig", "student") is None
    assert verify_token("unicode_token_\u2603_\U0001f600.sig", "student") is None


def test_safe_rel_path_windows_reserved_device_names():
    # Reserved device names like CON, PRN, NUL, AUX, COM0-9, LPT0-9 must be rejected
    with pytest.raises(ValueError):
        safe_rel_path("nul.txt")
    with pytest.raises(ValueError):
        safe_rel_path("com1")
    with pytest.raises(ValueError):
        safe_rel_path("com0.py")
    with pytest.raises(ValueError):
        safe_rel_path("lpt0")
    with pytest.raises(ValueError):
        safe_rel_path("conin$.txt")
    with pytest.raises(ValueError):
        safe_rel_path("sub/conout$.dat")


def test_submission_immutability_post_sealing(test_slot_and_cand):
    slot, cand = test_slot_and_cand
    # Start candidate exam and write initial solution
    cand = service.start_exam(slot, cand)
    service.save_drafts(slot, cand, [{"file_path": "solution.py", "file_content": "initial code"}])

    # Seal submission
    sub = service.seal_submission(slot, cand, mode="MANUAL", submitted_by="student")
    assert sub["status"] == "VERIFIED"

    # Attempting to save, delete, or rename drafts must now be blocked
    with pytest.raises(ServiceError) as exc_save:
        service.save_drafts(slot, cand, [{"file_path": "solution.py", "file_content": "tampered code"}])
    assert exc_save.value.status == 403
    assert "already submitted" in exc_save.value.detail.lower()

    with pytest.raises(ServiceError) as exc_del:
        service.delete_draft(slot, cand, "solution.py")
    assert exc_del.value.status == 403
    assert "already submitted" in exc_del.value.detail.lower()

    with pytest.raises(ServiceError) as exc_ren:
        service.rename_draft(slot, cand, "solution.py", "solution_renamed.py")
    assert exc_ren.value.status == 403
    assert "already submitted" in exc_ren.value.detail.lower()

    # Drafts content remains unchanged
    drafts = service.get_drafts(slot["id"], cand["roll_number"])
    sol = next(d for d in drafts if d["file_path"] == "solution.py")
    assert sol["file_content"] == "initial code"


def test_grade_submission_bounds_validation(test_slot_and_cand):
    slot, cand = test_slot_and_cand
    cand = service.start_exam(slot, cand)
    service.seal_submission(slot, cand, mode="MANUAL")
    actor = {"email": "fac@test.com", "role": "FACULTY"}

    # Negative marks rejected
    with pytest.raises(ServiceError) as exc1:
        service.grade_submission(slot["id"], cand["roll_number"], -5.0, "remarks", actor)
    assert exc1.value.status == 400

    # Marks > 1000 rejected
    with pytest.raises(ServiceError) as exc2:
        service.grade_submission(slot["id"], cand["roll_number"], 1500.0, "remarks", actor)
    assert exc2.value.status == 400

    # NaN / Inf marks rejected
    with pytest.raises(ServiceError) as exc3:
        service.grade_submission(slot["id"], cand["roll_number"], float("nan"), "remarks", actor)
    assert exc3.value.status == 400

    with pytest.raises(ServiceError) as exc4:
        service.grade_submission(slot["id"], cand["roll_number"], float("inf"), "remarks", actor)
    assert exc4.value.status == 400

    # Valid marks accepted
    res = service.grade_submission(slot["id"], cand["roll_number"], 85.5, "Good job", actor)
    assert res["faculty_marks"] == 85.5


def test_database_identifier_and_query_safety():
    # Database identifier checks reject illegal identifiers (prevent injection)
    assert _check_ident("users") == "users"
    assert _check_ident("exam_slots") == "exam_slots"
    with pytest.raises(ValueError):
        _check_ident("users; DROP TABLE exam_slots;--")
    with pytest.raises(ValueError):
        _check_ident("users 1=1")
    with pytest.raises(ValueError):
        _check_ident("exam-slots")

    # SQLite select with offset only (LIMIT -1 OFFSET x)
    rows = repo.select("exam_slots", limit=None, offset=0)
    assert isinstance(rows, list)


def test_evidence_packager_symlink_detection_in_archive(tmp_path):
    # Construct a container with an archive entry flagged as a symlink
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        zi = zipfile.ZipInfo("symlink_entry")
        # 0o120000 in upper 16 bits indicates symlink
        zi.external_attr = 0o120000 << 16
        zf.writestr(zi, "/etc/passwd")

    import base64, hmac, hashlib, json, uuid
    zip_b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    meta = json.dumps({"roll_number": "UAISYM01", "student_name": "Test", "timestamp": "2026-01-01T00:00:00Z"})
    body = f'''# LAYER 1
WORKSPACE_ARCHIVE_B64 = """
{zip_b64}
"""
METADATA_JSON = """
{meta}
"""
'''
    body = body.replace("\r\n", "\n").rstrip("\n")
    marker_uuid = str(uuid.uuid4())
    sig = hmac.new(HMAC_SECRET_KEY, body.encode("utf-8"), hashlib.sha256).hexdigest()
    container = body + f"""
# INTEGRITY_BLOCK_{marker_uuid}_START
HMAC_SIGNATURE = "{sig}"
"""
    # When extract_dir is provided, verify_and_unpack must detect the symlink and raise PermissionError
    with pytest.raises(PermissionError) as exc:
        verify_and_unpack(container, extract_dir=str(tmp_path))
    assert "symlink" in str(exc.value).lower()
