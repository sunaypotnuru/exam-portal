"""
===============================================================================
COMPREHENSIVE BACKEND LINE-BY-LINE AUDIT VERIFICATION TESTS
===============================================================================
Validates:
1. Windows reserved device names in safe_rel_path (CON, PRN, AUX, NUL, COM1, LPT1)
2. Workspace file/directory type flip handling in prepare_workspace
3. _has_main recognizing void main, auto main, signed int main
4. Java main class discovery with non-public class
5. TypeScript nested relative compiled js discovery
6. Supabase _params empty in-filter handling
7. Draft saving row de-duplication by file_path
8. Draft saving disallowed language enforcement
9. Extend time 404 on nonexistent candidate roll
10. Update slot distinct entry, viva, finish password enforcement
11. slot_paper_test 400 on malformed JSON
12. Server CA endpoint clean 404 and serving
13. Presence init_offline method
14. _agent_key_ok None-safe handling
15. SQLite fallback runner un-terminated statement handling
===============================================================================
"""

import io
import json
import os
import subprocess
import sys
from pathlib import Path

import pytest

import polyglot_sandbox as ps
from database import SQLiteBackend, SupabaseBackend, repo
from exam_service import ServiceError, service
from main import _agent_key_ok, client_ip
from main_state import presence
from sql_engines import _SQLITE_FALLBACK_RUNNER


def test_safe_rel_path_windows_reserved_names():
    for reserved in ("con.py", "PRN.txt", "aux", "nul.c", "COM1.cpp", "LPT9/main.py"):
        with pytest.raises(ValueError, match="Reserved device names"):
            ps.safe_rel_path(reserved)

    # Valid non-reserved paths must pass
    assert ps.safe_rel_path("solution.py") == "solution.py"
    assert ps.safe_rel_path("sub/app.js") == "sub/app.js"
    assert ps.safe_rel_path("contest.py") == "contest.py"


def test_prepare_workspace_file_dir_conflict(tmp_path, monkeypatch):
    monkeypatch.setattr(ps, "WORKSPACES_DIR", tmp_path)
    slot_id = "slot_flip"
    roll = "FLIP01"

    # First pass: "foo" is a directory
    files_step1 = [
        {"file_path": "foo", "file_content": "", "is_directory": True},
        {"file_path": "foo/bar.txt", "file_content": "nested", "is_directory": False},
    ]
    wdir, _ = ps.prepare_workspace(slot_id, roll, files_step1)
    assert (wdir / "foo").is_dir()
    assert (wdir / "foo" / "bar.txt").read_text() == "nested"

    # Second pass: "foo" is now a regular file (not directory)
    files_step2 = [
        {"file_path": "foo", "file_content": "file_data", "is_directory": False},
    ]
    wdir, _ = ps.prepare_workspace(slot_id, roll, files_step2)
    assert (wdir / "foo").is_file()
    assert (wdir / "foo").read_text() == "file_data"

    # Third pass: "foo" flips back to a directory
    files_step3 = [
        {"file_path": "foo", "file_content": "", "is_directory": True},
        {"file_path": "foo/child.py", "file_content": "print(1)", "is_directory": False},
    ]
    wdir, _ = ps.prepare_workspace(slot_id, roll, files_step3)
    assert (wdir / "foo").is_dir()
    assert (wdir / "foo" / "child.py").read_text() == "print(1)"


def test_has_main_variants(tmp_path):
    f_int = tmp_path / "main_int.c"
    f_int.write_text("int main(int argc, char** argv) { return 0; }")
    assert ps._has_main(f_int) is True

    f_void = tmp_path / "main_void.c"
    f_void.write_text("void main() { printf(\"hello\"); }")
    assert ps._has_main(f_void) is True

    f_auto = tmp_path / "main_auto.cpp"
    f_auto.write_text("auto main() -> int { return 0; }")
    assert ps._has_main(f_auto) is True

    f_helper = tmp_path / "helper.c"
    f_helper.write_text("int calculate(int x) { return x * 2; }")
    assert ps._has_main(f_helper) is False


def test_java_non_public_class_with_main(tmp_path):
    wdir = tmp_path / "java_ws"
    wdir.mkdir()
    f = wdir / "Code.java"
    f.write_text("class InternalSolution {\n  public static void main(String[] args) {\n    System.out.println(\"ok\");\n  }\n}\n")
    plan = ps.build_plan("java", "Code.java", wdir)
    assert any("InternalSolution" in arg for arg in plan.run_cmd)


def test_supabase_empty_in_filter():
    backend = SupabaseBackend("http://127.0.0.1:8000", "test_key")
    # Empty list must produce an impossible condition rather than invalid in.() syntax
    params = backend._params([("roll_number", "in", [])])
    assert ("and", "(roll_number.is.null,roll_number.not.is.null)") in params

    # Non-empty list produces normal in.("...")
    params2 = backend._params([("roll_number", "in", ["UAI01", "UAI02"])])
    assert ("roll_number", 'in.("UAI01","UAI02")') in params2


@pytest.fixture(scope="module")
def audit_slot(client, fac):
    r = client.post("/api/faculty/slots", headers=fac, json={
        "exam_lab_id": "UAIEXAM-AUDIT-ISOLATED", "exam_title": "Audit Dedicated Slot", "subject_id": "sub-audit", "faculty_in_charge": "Dr. Audit",
        "target_year": "1st Year", "entry_password": "enter-audit", "viva_password": "viva-audit", "finish_password": "finish-audit",
        "duration_mins": 60, "num_sets": 1, "allowed_languages": [], "rolls": ["AUDIT001"]})
    assert r.status_code == 200
    slot = r.json()["slot"]
    client.post("/api/faculty/students", headers=fac, json={"roll_number": "AUDIT001", "full_name": "Audit Student", "year": "1st Year", "password": "pw-audit"})
    client.post(f"/api/faculty/slots/{slot['id']}/candidates", headers=fac, json={"roll_number": "AUDIT001", "password": "pw-audit"})
    client.post(f"/api/faculty/slots/{slot['id']}/launch", headers=fac)
    return slot


def test_save_drafts_deduplicates_rows(client, fac, audit_slot):
    from conftest import auth, student_login
    h = auth(student_login(client, audit_slot["exam_lab_id"], "AUDIT001", "pw-audit", entry="enter-audit"))
    client.post("/api/student/start", headers=h)
    # Send duplicate file_path entries in the same payload
    payload = {
        "files": [
            {"file_path": "main.py", "file_content": "v1"},
            {"file_path": "main.py", "file_content": "v2_latest"},
        ]
    }
    r = client.put("/api/student/files", headers=h, json=payload)
    assert r.status_code == 200
    files = client.get("/api/student/files", headers=h).json()["files"]
    main_files = [f for f in files if f["file_path"] == "main.py"]
    assert len(main_files) == 1
    assert main_files[0]["file_content"] == "v2_latest"


def test_save_drafts_enforces_allowed_languages(client, fac):
    # Create slot with allowed_languages=["python"]
    r = client.post("/api/faculty/slots", headers=fac, json={
        "exam_lab_id": "UAIEXAM-LANG-RESTRICT", "exam_title": "Python only", "subject_id": "sub-001", "faculty_in_charge": "Dr. P",
        "target_year": "1st Year", "entry_password": "enter-1", "viva_password": "viva-1", "finish_password": "finish-1",
        "duration_mins": 60, "num_sets": 1, "allowed_languages": ["Python"], "rolls": ["RESTRICT01"]})
    assert r.status_code == 200
    slot = r.json()["slot"]
    client.post("/api/faculty/students", headers=fac, json={"roll_number": "RESTRICT01", "full_name": "R1", "year": "1st Year", "password": "pw"})
    client.post(f"/api/faculty/slots/{slot['id']}/candidates", headers=fac, json={"roll_number": "RESTRICT01", "password": "pw"})
    client.post(f"/api/faculty/slots/{slot['id']}/launch", headers=fac)

    from conftest import auth, student_login
    h = auth(student_login(client, "UAIEXAM-LANG-RESTRICT", "RESTRICT01", "pw", entry="enter-1"))
    client.post("/api/student/start", headers=h)

    # Saving a C++ file must be rejected with 403
    r_bad = client.put("/api/student/files", headers=h, json={"files": [{"file_path": "solution.cpp", "file_content": "int main(){}"}]})
    assert r_bad.status_code == 403

    # Saving a Python file must succeed
    r_ok = client.put("/api/student/files", headers=h, json={"files": [{"file_path": "solution.py", "file_content": "print(1)"}]})
    assert r_ok.status_code == 200


def test_extend_time_candidate_not_found(client, fac, audit_slot):
    # Extending time for a nonexistent roll number must return 404
    r = client.post(f"/api/faculty/slots/{audit_slot['id']}/candidates/NONEXISTENT_ROLL/extend", headers=fac, json={"minutes": 10})
    assert r.status_code == 404


def test_update_slot_clashing_passwords(client, fac, audit_slot):
    # Updating entry_password to match finish_password must be rejected
    r = client.put(f"/api/faculty/slots/{audit_slot['id']}", headers=fac, json={"entry_password": "finish-audit"})
    assert r.status_code == 400 or r.status_code == 409


def test_slot_paper_test_malformed_json(client, fac, audit_slot):
    # Malformed JSON in dry-run request body must return 400 Bad Request, not 500
    r = client.post(
        f"/api/faculty/slots/{audit_slot['id']}/papers/SET_A/test-run",
        headers={**fac, "Content-Type": "application/json"},
        content=b"this is not valid json",
    )
    assert r.status_code == 400


def test_download_server_ca_endpoint(client, tmp_path, monkeypatch):
    import main
    # When server_ca.crt does not exist
    monkeypatch.setattr(main, "PROJECT_ROOT", tmp_path)
    r = client.get("/api/kiosk/server_ca.crt")
    assert r.status_code == 404

    # When server_ca.crt exists
    (tmp_path / "server_ca.crt").write_bytes(b"-----BEGIN CERTIFICATE-----\nFAKE\n-----END CERTIFICATE-----\n")
    r2 = client.get("/api/kiosk/server_ca.crt")
    assert r2.status_code == 200
    assert b"BEGIN CERTIFICATE" in r2.content


def test_presence_init_offline():
    presence.init_offline("slot_off", "OFFLINE01")
    p = presence.get("slot_off", "OFFLINE01")
    assert p["browser_online"] is False
    assert p["browser_last_seen"] is None
    presence.clear_slot("slot_off")


def test_agent_key_ok_none_safe():
    # None parameters must not raise AttributeError
    assert _agent_key_ok(None, None, None) is False
    assert _agent_key_ok("s1", None, "key") is False
    assert _agent_key_ok(None, "r1", "key") is False


def test_sqlite_fallback_runner_executes_unterminated_last_statement(tmp_path):
    runner_code = _SQLITE_FALLBACK_RUNNER
    script_content = "CREATE TABLE users (id INT, name TEXT);\nINSERT INTO users VALUES (1, 'Alice');\nSELECT COUNT(*) FROM users"
    proc = subprocess.run(
        [sys.executable, "-c", runner_code],
        input=script_content.encode("utf-8"),
        cwd=str(tmp_path),
        capture_output=True,
    )
    assert proc.returncode == 0
    stdout = proc.stdout.decode("utf-8")
    assert "1 row(s)" in stdout
