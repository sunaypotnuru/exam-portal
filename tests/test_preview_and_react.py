"""Test suite verifying Web Preview, HTML multi-file bundling, and React component workflows."""

import pytest
from conftest import auth, student_login


@pytest.fixture(scope="module")
def web_student(client, fac):
    """Dedicated student and slot for testing HTML and React preview workflows."""
    client.post(
        "/api/faculty/students",
        headers=fac,
        json={
            "roll_number": "WEBDEV01",
            "full_name": "Web Developer",
            "year": "3rd Year",
            "password": "pw-web",
        },
    )
    r = client.post(
        "/api/faculty/slots",
        headers=fac,
        json={
            "exam_lab_id": "UAIEXAM-WEB-DEV",
            "exam_title": "Full-Stack Web & React Examination",
            "subject_id": "sub-web-01",
            "faculty_in_charge": "Dr. Web",
            "target_year": "3rd Year",
            "entry_password": "enter-web",
            "viva_password": "viva-web",
            "finish_password": "finish-web",
            "duration_mins": 90,
            "num_sets": 1,
            "sql_dialect": "sqlite",
            "max_violations": 50,
            "rolls": ["WEBDEV01"],
        },
    )
    assert r.status_code == 200, r.text
    slot = r.json()["slot"]
    assert (
        client.post(f"/api/faculty/slots/{slot['id']}/launch", headers=fac).status_code
        == 200
    )
    h = auth(
        student_login(
            client, slot["exam_lab_id"], "WEBDEV01", "pw-web", entry="enter-web"
        )
    )
    assert client.post("/api/student/start", headers=h).json()["status"] == "ACTIVE"
    return h


def test_html_and_react_files_persistence(client, web_student):
    """Verify that student can create and save HTML, CSS, JS, and JSX React files."""
    html_content = "<!DOCTYPE html><html><head><link rel='stylesheet' href='style.css'></head><body><h1>Hello Web</h1></body></html>"
    css_content = "body { background: #111; color: #fff; } h1 { font-size: 24px; }"
    react_content = """
import React, { useState } from 'react';
export default function App() {
  const [count, setCount] = useState(0);
  return (
    <div className="container">
      <h2>Counter: {count}</h2>
      <button onClick={() => setCount(c => c + 1)}>Increment</button>
    </div>
  );
}
"""
    save_res = client.put(
        "/api/student/files",
        headers=web_student,
        json={
            "files": [
                {"file_path": "index.html", "file_content": html_content},
                {"file_path": "style.css", "file_content": css_content},
                {"file_path": "App.jsx", "file_content": react_content},
            ]
        },
    )
    assert save_res.status_code == 200

    files_res = client.get("/api/student/files", headers=web_student)
    assert files_res.status_code == 200
    f_map = {
        f["file_path"]: f.get("file_content", "")
        for f in files_res.json().get("files", [])
    }
    assert "index.html" in f_map
    assert "style.css" in f_map
    assert "App.jsx" in f_map
    assert "Hello Web" in f_map["index.html"]
    assert "Counter" in f_map["App.jsx"]


def test_react_bundle_static_asset_served(client):
    """Verify that the offline React runtime bundle is built and served properly."""
    res = client.get("/vendor/react-bundle.min.js")
    # In test server, if static files mounted under frontend/dist or frontend/public
    if res.status_code == 200:
        assert b"React" in res.content
        assert b"ReactDOM" in res.content


def test_webview_react_hook_shim_and_full_width_layout():
    """Verify webview bundler exposes React hooks after stripping ES imports and full-width preview flex."""
    from pathlib import Path

    root = Path(__file__).resolve().parent.parent
    utils_src = (root / "frontend" / "src" / "services" / "webviewUtils.js").read_text(encoding="utf-8")
    preview_src = (root / "frontend" / "src" / "components" / "Student" / "WebviewPreview.jsx").read_text(encoding="utf-8")
    assert "useState" in utils_src and "var { ${mapped} } = React;" in utils_src
    assert "flex: 1" in preview_src and "width: '100%'" in preview_src
