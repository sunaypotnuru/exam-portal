import os
import subprocess
import sys
import tempfile
from pathlib import Path

import pytest
from conftest import auth, student_login

import polyglot_sandbox as ps


@pytest.fixture(autouse=True)
def reset_rate_limiters():
    """Reset all rate limiters before each test to prevent test interference."""
    from main import ip_limiter, slot_limiter, login_limiter, account_lockout
    ip_limiter._hits.clear()
    slot_limiter._hits.clear()
    login_limiter._hits.clear()
    account_lockout._failures.clear()
    account_lockout._lockout_until.clear()
    yield
    ip_limiter._hits.clear()
    slot_limiter._hits.clear()
    login_limiter._hits.clear()
    account_lockout._failures.clear()
    account_lockout._lockout_until.clear()


def test_sitecustomize_hook_matplotlib_capture():
    """Verify that sitecustomize hook intercepts matplotlib plt.show() and atexit headless plotting."""
    hook_dir = Path(__file__).resolve().parent.parent / "backend" / "sandbox_hooks"
    assert (hook_dir / "sitecustomize.py").exists(), "sitecustomize.py must exist in backend/sandbox_hooks"

    with tempfile.TemporaryDirectory() as tmpdir:
        test_py = Path(tmpdir) / "test_plot.py"
        test_py.write_text(
            """
import matplotlib.pyplot as plt
plt.plot([1, 2, 3], [10, 20, 30])
plt.title("Sample Graph")
plt.show()
""",
            encoding="utf-8",
        )

        env = dict(os.environ)
        env["PYTHONPATH"] = f"{hook_dir}{os.pathsep}{env.get('PYTHONPATH', '')}".rstrip(os.pathsep)
        env["MPLBACKEND"] = "Agg"

        res = subprocess.run([sys.executable, str(test_py)], cwd=tmpdir, env=env, capture_output=True, text=True)
        assert "[Plot saved to workspace: plot_1.png]" in res.stderr
        assert (Path(tmpdir) / "plot_1.png").exists()
        assert (Path(tmpdir) / "plot_1.png").stat().st_size > 100


def test_student_artifacts_api_workflow(client, fac):
    """Verify listing and downloading visual artifacts via both Bearer and Query token authentication."""
    # Create dedicated student & launched slot so it never collides with session-scoped slots
    client.post(
        "/api/faculty/students",
        headers=fac,
        json={"roll_number": "UAIVIZ001", "full_name": "Viz Tester", "year": "2nd Year", "password": "pw-test"},
    )
    r = client.post(
        "/api/faculty/slots",
        headers=fac,
        json={
            "exam_lab_id": "UAIEXAM-VIZ-TEST",
            "exam_title": "Visualizer Test",
            "subject_id": "sub-002",
            "faculty_in_charge": "Dr. Test",
            "target_year": "2nd Year",
            "entry_password": "enter-viz",
            "viva_password": "viva-viz",
            "finish_password": "finish-viz",
            "duration_mins": 30,
            "num_sets": 1,
            "auto_enroll": True,
        },
    )
    assert r.status_code == 200, r.text
    slot = r.json()["slot"]
    client.post(f"/api/faculty/slots/{slot['id']}/launch", headers=fac)

    r = student_login(client, slot["exam_lab_id"], "UAIVIZ001", "pw-test", entry="enter-viz")
    assert r.status_code == 200
    token = r.json()["token"]
    h = auth(r)

    # Start the exam
    client.post("/api/student/start", headers=h)

    # 1. Workspace initially has no visual artifacts
    res = client.get("/api/student/artifacts", headers=h)
    assert res.status_code == 200
    assert res.json() == {"artifacts": []}

    # 2. Materialise a plot image and an html file in the candidate's workspace
    wdir = ps.workspace_dir(slot["id"], "UAIVIZ001")
    wdir.mkdir(parents=True, exist_ok=True)
    sample_png = wdir / "plot_1.png"
    sample_png.write_bytes(b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82")
    sample_bmp = wdir / "output.bmp"
    sample_bmp.write_bytes(b"BM\x3a\x00\x00\x00\x00\x00\x00\x00\x36\x00\x00\x00\x28\x00\x00\x00\x01\x00\x00\x00\x01\x00\x00\x00\x01\x00\x18\x00\x00\x00\x00\x00\x04\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\xff\x00")
    sample_html = wdir / "dashboard.html"
    sample_html.write_text("<!DOCTYPE html><html><body><h1>ML Report</h1></body></html>", encoding="utf-8")

    # Also write a non-visual file to ensure it gets filtered out of visual artifacts
    (wdir / "model.py").write_text("print('python code')", encoding="utf-8")

    # 3. List artifacts
    res = client.get("/api/student/artifacts", headers=h)
    assert res.status_code == 200
    artifacts = res.json()["artifacts"]
    assert len(artifacts) == 3
    names = [a["name"] for a in artifacts]
    assert "plot_1.png" in names
    assert "output.bmp" in names
    assert "dashboard.html" in names
    assert "model.py" not in names

    png_art = next(a for a in artifacts if a["name"] == "plot_1.png")
    assert png_art["type"] == "image"
    assert png_art["mime"] == "image/png"

    bmp_art = next(a for a in artifacts if a["name"] == "output.bmp")
    assert bmp_art["type"] == "image"
    assert bmp_art["mime"] == "image/bmp"

    html_art = next(a for a in artifacts if a["name"] == "dashboard.html")
    assert html_art["type"] == "html"
    assert html_art["mime"] == "text/html"

    # 4. Download artifact via Authorization header
    dl1 = client.get("/api/student/artifacts/plot_1.png", headers=h)
    assert dl1.status_code == 200
    assert dl1.headers["content-type"] == "image/png"
    assert dl1.content.startswith(b"\x89PNG")

    # 5. Download artifact via query parameter ?token=... (for <img> and <iframe> tags)
    dl2 = client.get(f"/api/student/artifacts/plot_1.png?token={token}")
    assert dl2.status_code == 200
    assert dl2.headers["content-type"] == "image/png"

    # 6. Verify HTML CSP headers
    dl_html = client.get(f"/api/student/artifacts/dashboard.html?token={token}")
    assert dl_html.status_code == 200
    assert dl_html.headers["content-type"].startswith("text/html")
    assert "Content-Security-Policy" in dl_html.headers

    # 7. Security: Path traversal rejected
    bad_traversal = client.get(f"/api/student/artifacts/..%2F..%2Fsecret.txt?token={token}")
    assert bad_traversal.status_code in (400, 403, 404)

    # 8. Security: Non-visual file extension rejected
    bad_ext = client.get(f"/api/student/artifacts/model.py?token={token}")
    assert bad_ext.status_code == 400
    assert "not a viewable artifact" in bad_ext.json()["detail"]

    # 9. Non-existent artifact returns 404
    not_found = client.get(f"/api/student/artifacts/missing.png?token={token}")
    assert not_found.status_code == 404


def test_sitecustomize_multi_figure_sequential_capture():
    """Verify that sitecustomize hook assigns unique sequential filenames for multiple figures."""
    hook_dir = Path(__file__).resolve().parent.parent / "backend" / "sandbox_hooks"

    with tempfile.TemporaryDirectory() as tmpdir:
        test_py = Path(tmpdir) / "multi_plot.py"
        test_py.write_text(
            """
import matplotlib.pyplot as plt

# First figure
plt.figure()
plt.plot([1, 2], [3, 4])
plt.title("Fig 1")
plt.show()

# Second figure
plt.figure()
plt.plot([5, 6], [7, 8])
plt.title("Fig 2")
plt.show()
""",
            encoding="utf-8",
        )

        env = dict(os.environ)
        env["PYTHONPATH"] = f"{hook_dir}{os.pathsep}{env.get('PYTHONPATH', '')}".rstrip(os.pathsep)
        env["MPLBACKEND"] = "Agg"

        res = subprocess.run([sys.executable, str(test_py)], cwd=tmpdir, env=env, capture_output=True, text=True)
        assert "[Plot saved to workspace: plot_1.png]" in res.stderr
        assert "[Plot saved to workspace: plot_2.png]" in res.stderr
        assert (Path(tmpdir) / "plot_1.png").exists()
        assert (Path(tmpdir) / "plot_2.png").exists()
        assert (Path(tmpdir) / "plot_1.png").stat().st_size > 100
        assert (Path(tmpdir) / "plot_2.png").stat().st_size > 100


def test_visual_artifacts_multi_format_support(client, fac):
    """Verify SVG, JPEG, WebP visual artifact detection and correct Content-Type handling."""
    client.post(
        "/api/faculty/students",
        headers=fac,
        json={"roll_number": "UAIFMT001", "full_name": "Format Tester", "year": "3rd Year", "password": "pw-fmt"},
    )
    r = client.post(
        "/api/faculty/slots",
        headers=fac,
        json={
            "exam_lab_id": "UAIEXAM-FMT-TEST",
            "exam_title": "Format Test",
            "subject_id": "sub-003",
            "faculty_in_charge": "Prof. Graphics",
            "target_year": "3rd Year",
            "entry_password": "enter-fmt",
            "viva_password": "viva-fmt",
            "finish_password": "finish-fmt",
            "duration_mins": 30,
            "num_sets": 1,
            "auto_enroll": True,
        },
    )
    assert r.status_code == 200
    slot = r.json()["slot"]
    client.post(f"/api/faculty/slots/{slot['id']}/launch", headers=fac)

    r = student_login(client, slot["exam_lab_id"], "UAIFMT001", "pw-fmt", entry="enter-fmt")
    assert r.status_code == 200
    token = r.json()["token"]
    h = auth(r)
    client.post("/api/student/start", headers=h)

    wdir = ps.workspace_dir(slot["id"], "UAIFMT001")
    wdir.mkdir(parents=True, exist_ok=True)

    # Write SVG and JPEG artifacts
    svg_file = wdir / "vector_chart.svg"
    svg_file.write_text('<svg xmlns="http://www.w3.org/2000/svg"><rect width="100" height="100" fill="blue"/></svg>', encoding="utf-8")

    jpg_file = wdir / "photo.jpg"
    jpg_file.write_bytes(b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x01\x00`\x00`\x00\x00\xff\xdb\x00C\x00\xff\xd9")

    res = client.get("/api/student/artifacts", headers=h)
    assert res.status_code == 200
    artifacts = res.json()["artifacts"]
    names = [a["name"] for a in artifacts]
    assert "vector_chart.svg" in names
    assert "photo.jpg" in names

    # Download SVG
    res_svg = client.get(f"/api/student/artifacts/vector_chart.svg?token={token}")
    assert res_svg.status_code == 200
    assert "image/svg+xml" in res_svg.headers["content-type"]

    # Download JPEG
    res_jpg = client.get(f"/api/student/artifacts/photo.jpg?token={token}")
    assert res_jpg.status_code == 200
    assert "image/jpeg" in res_jpg.headers["content-type"]


def test_polyglot_sandbox_env_qt_and_java_headless():
    """Verify that sandbox env configures QT_QPA_PLATFORM offscreen and Java runs with -Djava.awt.headless=true."""
    import tempfile
    with tempfile.TemporaryDirectory() as tmpdir:
        wdir = Path(tmpdir)
        env = ps._sandbox_env(wdir)
        assert env.get("QT_QPA_PLATFORM") == "offscreen"
        assert env.get("MPLBACKEND") == "Agg"

        # Check Java build plan
        java_src = wdir / "PlotApp.java"
        java_src.write_text("public class PlotApp { public static void main(String[] args) {} }", encoding="utf-8")
        if ps.LANGUAGES.get("java", {}).get("bin"):
            plan = ps.build_plan("java", "PlotApp.java", wdir)
            assert "-Djava.awt.headless=true" in plan.run_cmd


def test_candidate_process_registry_and_termination():
    """Verify active process registration, retrieval, and termination."""
    import subprocess
    import sys

    slot_id = "test-term-slot"
    roll = "TERM01"

    # Start a dummy process
    proc = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(10)"])
    try:
        ps.register_active_process(slot_id, roll, proc)
        key = (slot_id, roll.upper())
        assert key in ps._active_processes
        assert proc in ps._active_processes[key]

        # Terminate sessions
        ps.terminate_candidate_sessions(slot_id, roll)
        assert key not in ps._active_processes
        assert proc.poll() is not None or proc.returncode is not None
    finally:
        try:
            proc.kill()
        except Exception:
            pass


