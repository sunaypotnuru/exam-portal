import pytest
from fastapi.testclient import TestClient
import main
from main import repo, hash_password


def test_rbac_complete_separation(client):
    # Setup accounts for each role:
    # 1. Super Admin
    super_admin_email = "admin@example.test"
    super_admin_pw = "TestAdmin#2026"
    r = client.post(
        "/api/faculty/login",
        json={"email": super_admin_email, "password": super_admin_pw},
    )
    assert r.status_code == 200
    admin_token = r.json()["token"]
    admin_hdr = {"Authorization": f"Bearer {admin_token}"}
    assert r.json()["faculty"]["role"] == "SUPER_ADMIN"

    # Create a FACULTY user via super admin
    fac_email = "faculty.owner@example.test"
    fac_pw = "FacultySecure#123"
    r = client.post(
        "/api/faculty/users",
        json={
            "email": fac_email,
            "password": fac_pw,
            "full_name": "Prof. Alan Turing",
            "role": "FACULTY",
            "department": "Computer Science & AI",
        },
        headers=admin_hdr,
    )
    assert r.status_code == 200, r.text

    # Create an INVIGILATOR user via super admin
    invig_email = "invigilator.duty@example.test"
    invig_pw = "Invigilator#Secure2026"
    r = client.post(
        "/api/faculty/users",
        json={
            "email": invig_email,
            "password": invig_pw,
            "full_name": "Dr. Proctor Smith",
            "role": "INVIGILATOR",
            "department": "Computer Science & AI",
        },
        headers=admin_hdr,
    )
    assert r.status_code == 200, r.text

    # Create a SECOND INVIGILATOR user who is NOT assigned to the test slot
    unassigned_invig_email = "unassigned.invig@example.test"
    unassigned_invig_pw = "Invigilator#Secure2026"
    r = client.post(
        "/api/faculty/users",
        json={
            "email": unassigned_invig_email,
            "password": unassigned_invig_pw,
            "full_name": "Dr. Unassigned Proctor",
            "role": "INVIGILATOR",
            "department": "Computer Science & AI",
        },
        headers=admin_hdr,
    )
    assert r.status_code == 200, r.text

    # Login as FACULTY
    r = client.post("/api/faculty/login", json={"email": fac_email, "password": fac_pw})
    assert r.status_code == 200
    fac_token = r.json()["token"]
    fac_hdr = {"Authorization": f"Bearer {fac_token}"}
    assert r.json()["faculty"]["role"] == "FACULTY"

    # Login as ASSIGNED INVIGILATOR
    r = client.post(
        "/api/faculty/login", json={"email": invig_email, "password": invig_pw}
    )
    assert r.status_code == 200
    invig_token = r.json()["token"]
    invig_hdr = {"Authorization": f"Bearer {invig_token}"}
    assert r.json()["faculty"]["role"] == "INVIGILATOR"

    # Login as UNASSIGNED INVIGILATOR
    r = client.post(
        "/api/faculty/login",
        json={"email": unassigned_invig_email, "password": unassigned_invig_pw},
    )
    assert r.status_code == 200
    unassigned_invig_token = r.json()["token"]
    unassigned_invig_hdr = {"Authorization": f"Bearer {unassigned_invig_token}"}
    assert r.json()["faculty"]["role"] == "INVIGILATOR"

    # -------------------------------------------------------------
    # 1. SUPER_ADMIN CHECKS
    # -------------------------------------------------------------
    # Super Admin can manage branding
    r = client.get("/api/faculty/settings/branding", headers=admin_hdr)
    assert r.status_code == 200

    # Super Admin can view global audit log
    r = client.get("/api/faculty/audit", headers=admin_hdr)
    assert r.status_code == 200

    # Super Admin can manage users (get, patch, delete)
    r = client.get("/api/faculty/users", headers=admin_hdr)
    assert r.status_code == 200
    user_list = r.json()["users"]
    assert any(u["email"] == fac_email for u in user_list)

    # -------------------------------------------------------------
    # 2. FACULTY CHECKS
    # -------------------------------------------------------------
    # Faculty CANNOT modify branding
    r = client.put(
        "/api/faculty/settings/branding",
        json={"institution_name": "Hacked"},
        headers=fac_hdr,
    )
    assert r.status_code == 403

    # Faculty CANNOT create or delete other faculty users
    r = client.post(
        "/api/faculty/users",
        json={
            "email": "hacked@example.test",
            "password": "Password#123",
            "full_name": "Hacker",
            "role": "FACULTY",
        },
        headers=fac_hdr,
    )
    assert r.status_code == 403

    # Faculty CAN create their own slot with assigned invigilator
    slot_payload = {
        "exam_lab_id": "RBAC-SLOT-01",
        "exam_title": "Algorithms & Systems Lab",
        "faculty_in_charge": "Prof. Alan Turing",
        "faculty_email": fac_email,
        "target_year": "3rd Year",
        "duration_mins": 120,
        "num_sets": 2,
        "assigned_invigilators": [invig_email],
        "entry_password": "entry-test-123",
        "viva_password": "viva-test-123",
        "finish_password": "finish-test-123",
        "allowed_languages": ["python"],
    }
    r = client.post("/api/faculty/slots", json=slot_payload, headers=fac_hdr)
    assert r.status_code == 200, r.text
    slot_id = r.json()["slot"]["id"]

    # Faculty CAN view question papers
    r = client.get(f"/api/faculty/slots/{slot_id}/papers", headers=fac_hdr)
    assert r.status_code == 200
    assert len(r.json()["question_sets"]) == 2

    # Faculty CAN add a candidate to the slot
    cand_roll = "2026CS999"
    r = client.post(
        f"/api/faculty/slots/{slot_id}/candidates",
        json={
            "roll_number": cand_roll,
            "full_name": "Grace Hopper",
            "password": "examPassword#2026",
            "assigned_set": "SET_A",
        },
        headers=fac_hdr,
    )
    assert r.status_code == 200

    # -------------------------------------------------------------
    # 3. INVIGILATOR RESTRICTIONS
    # -------------------------------------------------------------
    # Invigilator CANNOT create exam slots
    r = client.post("/api/faculty/slots", json=slot_payload, headers=invig_hdr)
    assert r.status_code == 403

    # Invigilator CANNOT edit slot settings
    r = client.put(
        f"/api/faculty/slots/{slot_id}", json={"duration_mins": 999}, headers=invig_hdr
    )
    assert r.status_code == 403

    # Invigilator CANNOT delete slot
    r = client.delete(f"/api/faculty/slots/{slot_id}", headers=invig_hdr)
    assert r.status_code == 403

    # Invigilator CANNOT launch or conclude slot
    r = client.post(f"/api/faculty/slots/{slot_id}/launch", headers=invig_hdr)
    assert r.status_code == 403
    r = client.post(f"/api/faculty/slots/{slot_id}/complete", headers=invig_hdr)
    assert r.status_code == 403

    # Invigilator CANNOT view question papers
    r = client.get(f"/api/faculty/slots/{slot_id}/papers", headers=invig_hdr)
    assert r.status_code == 403

    # Invigilator CANNOT update question papers
    r = client.put(
        f"/api/faculty/slots/{slot_id}/papers/SET_A",
        json={"title": "Hacked Paper"},
        headers=invig_hdr,
    )
    assert r.status_code == 403

    # Invigilator CANNOT grade or alter marks
    r = client.put(
        f"/api/faculty/slots/{slot_id}/candidates/{cand_roll}/marks",
        json={"faculty_marks": 100, "faculty_remarks": "Proctor altered marks"},
        headers=invig_hdr,
    )
    assert r.status_code == 403

    # Invigilator CANNOT access user management
    r = client.get("/api/faculty/users", headers=invig_hdr)
    assert r.status_code == 403

    # Invigilator CANNOT access global student directory
    r = client.get("/api/faculty/students", headers=invig_hdr)
    assert r.status_code == 403

    # Invigilator CANNOT access subjects directory
    r = client.get("/api/faculty/subjects", headers=invig_hdr)
    assert r.status_code == 403

    # Invigilator CANNOT access global audit log
    r = client.get("/api/faculty/audit", headers=invig_hdr)
    assert r.status_code == 403

    # Invigilator CANNOT export results or archives
    r = client.get(f"/api/faculty/slots/{slot_id}/results.csv", headers=invig_hdr)
    assert r.status_code == 403
    r = client.get(f"/api/faculty/slots/{slot_id}/results.xlsx", headers=invig_hdr)
    assert r.status_code == 403

    # -------------------------------------------------------------
    # 4. UNASSIGNED INVIGILATOR ACCESS CHECK
    # -------------------------------------------------------------
    # Unassigned invigilator CANNOT access this slot at all
    r = client.get(f"/api/faculty/slots/{slot_id}", headers=unassigned_invig_hdr)
    assert r.status_code == 403

    r = client.get(
        f"/api/faculty/slots/{slot_id}/candidates", headers=unassigned_invig_hdr
    )
    assert r.status_code == 403

    # -------------------------------------------------------------
    # 5. ASSIGNED INVIGILATOR DUTIES & NEW PROCTORING TOOLS
    # -------------------------------------------------------------
    # Assigned invigilator CAN access slot details & candidates
    r = client.get(f"/api/faculty/slots/{slot_id}", headers=invig_hdr)
    assert r.status_code == 200
    assert r.json()["id"] == slot_id

    r = client.get(f"/api/faculty/slots/{slot_id}/candidates", headers=invig_hdr)
    assert r.status_code == 200
    assert len(r.json()["candidates"]) >= 1

    # Assigned invigilator CAN send live warning to candidate
    r = client.post(
        f"/api/faculty/slots/{slot_id}/candidates/{cand_roll}/warn",
        json={"message": "Please look straight at your screen. Second warning."},
        headers=invig_hdr,
    )
    assert r.status_code == 200
    assert r.json()["success"] is True
    assert "Please look straight" in r.json()["warning"]

    # Assigned invigilator CAN log official incident report on candidate
    r = client.post(
        f"/api/faculty/slots/{slot_id}/candidates/{cand_roll}/incident",
        json={
            "remarks": "Candidate observed whispering to neighboring bench at desk 14.",
            "severity": "HIGH",
            "category": "COMMUNICATION_TALKING",
        },
        headers=invig_hdr,
    )
    assert r.status_code == 200
    assert r.json()["success"] is True
    assert r.json()["severity"] == "HIGH"

    # Assigned invigilator CAN lock workstation with reason
    r = client.post(
        f"/api/faculty/slots/{slot_id}/candidates/{cand_roll}/lock",
        json={"reason": "Suspicious communication"},
        headers=invig_hdr,
    )
    assert r.status_code == 200
    assert r.json()["candidate"]["is_locked"] is True

    # Assigned invigilator CAN unlock workstation
    r = client.post(
        f"/api/faculty/slots/{slot_id}/candidates/{cand_roll}/unlock",
        json={},
        headers=invig_hdr,
    )
    assert r.status_code == 200
    assert r.json()["candidate"]["is_locked"] is False

    # Faculty launches the slot so students can log in
    r = client.post(f"/api/faculty/slots/{slot_id}/launch", headers=fac_hdr)
    assert r.status_code == 200

    # To test pause/resume, candidate logs in and starts exam
    from conftest import student_login

    r = student_login(
        client,
        "RBAC-SLOT-01",
        cand_roll,
        password="examPassword#2026",
        entry="entry-test-123",
    )
    assert r.status_code == 200, r.text
    stu_hdr = {"Authorization": f"Bearer {r.json()['token']}"}
    r = client.post("/api/student/start", headers=stu_hdr)
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "ACTIVE"

    # Assigned invigilator CAN pause viva
    r = client.post(
        f"/api/faculty/slots/{slot_id}/candidates/{cand_roll}/pause",
        json={},
        headers=invig_hdr,
    )
    assert r.status_code == 200
    assert r.json()["candidate"]["is_paused"] is True

    # Assigned invigilator CAN resume viva
    r = client.post(
        f"/api/faculty/slots/{slot_id}/candidates/{cand_roll}/resume",
        json={},
        headers=invig_hdr,
    )
    assert r.status_code == 200
    assert r.json()["candidate"]["is_paused"] is False

    # Assigned invigilator CAN force submit candidate
    r = client.post(
        f"/api/faculty/slots/{slot_id}/candidates/{cand_roll}/force-submit",
        json={},
        headers=invig_hdr,
    )
    assert r.status_code == 200
    assert r.json()["success"] is True

    # Invigilator CANNOT unsubmit a candidate
    r = client.post(
        f"/api/faculty/slots/{slot_id}/candidates/{cand_roll}/unsubmit",
        json={},
        headers=invig_hdr,
    )
    assert r.status_code == 403

    print("ALL RBAC AND PROCTORING TOOL TESTS PASSED!")
