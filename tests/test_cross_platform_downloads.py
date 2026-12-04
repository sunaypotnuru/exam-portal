"""
Server side of multi-OS support: the kiosk launcher / agent downloads for Windows, macOS and Linux.
"""

import io
import os
import shutil
import subprocess
import zipfile
from pathlib import Path
from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException

from conftest import auth, student_login
from main import (
    _kiosk_script,
    _kiosk_target,
    _kiosk_zip,
    KIOSK_TARGETS,
    POSIX_AGENT_FILES,
)

ROOT = Path(__file__).resolve().parent.parent


def _req(ua=""):
    req = MagicMock()
    req.base_url = "http://10.1.2.3:8000/"
    req.headers = {"user-agent": ua}
    req.client.host = "10.1.2.3"
    return req


def _login(client, live_slot, roll="UAITEST000"):
    r = student_login(
        client, live_slot["exam_lab_id"], roll, password="pw-test", entry="enter-1"
    )
    assert r.status_code == 200, r.text
    return auth(r)


# ---- target detection ------------------------------------------------------------------
@pytest.mark.parametrize(
    "ua,expected",
    [
        (
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15",
            "macos",
        ),
        (
            "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:109.0) Gecko/20100101 Firefox/118.0",
            "linux",
        ),
        (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120",
            "windows",
        ),
        (
            "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36",
            "windows",
        ),  # unsupported device -> legacy default
        ("", "windows"),
    ],
)
def test_target_is_detected_from_user_agent(ua, expected):
    assert _kiosk_target(_req(ua)) == expected


def test_explicit_target_wins_and_aliases_work():
    assert _kiosk_target(_req("Macintosh"), "linux") == "linux"
    assert _kiosk_target(None, "darwin") == "macos"
    assert _kiosk_target(None, "Win32") == "windows"
    with pytest.raises(HTTPException) as exc:
        _kiosk_target(None, "beos")
    assert exc.value.status_code == 400


# ---- script templating ---------------------------------------------------------------------
def test_shell_launcher_is_personalised_lf_and_valid_bash():
    text = _kiosk_script(
        _req(),
        lab_id="UAIEXAM-X-1",
        roll="UAI05BT12500",
        slot_id="slot-abc123",
        key="k3y_-AbC",
        target="macos",
    )
    assert text.startswith("#!/usr/bin/env bash")
    assert "\r" not in text
    assert (
        "SERVER_URL='http://10.1.2.3:8000/'" in text and "ROLL='UAI05BT12500'" in text
    )
    assert (
        "LAB_ID='UAIEXAM-X-1'" in text
        and "SLOT_ID='slot-abc123'" in text
        and "AGENT_KEY='k3y_-AbC'" in text
    )
    bash = shutil.which("bash")
    if bash and os.name != "nt":
        r = subprocess.run(
            [bash, "-n"], input=text.encode(), capture_output=True, timeout=5
        )
        assert r.returncode == 0, r.stderr.decode()


def test_windows_launcher_is_still_crlf_batch():
    text = _kiosk_script(
        _req(), lab_id="L", roll="R1", slot_id="s", key="k", target="windows"
    )
    assert (
        text.startswith("@echo off")
        and "\r\n" in text
        and "\n" not in text.replace("\r\n", "")
    )


@pytest.mark.parametrize(
    "bad",
    [
        "A'; rm -rf ~; '",
        "a b",
        "$(whoami)",
        "x`id`",
        "a\nb",
        'q"w',
        "a\\b",
        "a;b",
        "a|b",
    ],
)
def test_shell_launcher_rejects_injection(bad):
    with pytest.raises(HTTPException) as exc:
        _kiosk_script(
            _req(), lab_id="L", roll=bad, slot_id="s", key="k", target="linux"
        )
    assert exc.value.status_code == 500


def test_missing_shell_template_is_reported(monkeypatch, tmp_path):
    import main

    monkeypatch.setattr(main, "PROJECT_ROOT", tmp_path / "a" / "b")
    monkeypatch.setattr(main, "BASE_DIR", tmp_path / "c")
    with pytest.raises(HTTPException) as exc:
        _kiosk_script(_req(), target="linux")
    assert "launch_exam_kiosk.sh" in exc.value.detail


def test_shell_template_has_every_placeholder_the_server_fills():
    tpl = (ROOT / "launch_exam_kiosk.sh").read_text(encoding="utf-8")
    for ph in (
        "__SERVER_URL__",
        "__LAB_ID__",
        "__ROLL__",
        "__SLOT_ID__",
        "__AGENT_KEY__",
    ):
        assert ph in tpl
    assert "\r" not in tpl


# ---- zips -------------------------------------------------------------------------------------------
@pytest.mark.parametrize("target,ext", [("macos", "command"), ("linux", "sh")])
def test_posix_zip_contents_and_permissions(target, ext):
    from main import _find_posix_agent_binary

    data = _kiosk_zip(
        _req(), lab_id="L1", roll="UAI001", slot_id="s1", key="k", target=target
    )
    with zipfile.ZipFile(io.BytesIO(data)) as zf:
        names = set(zf.namelist())
        script = f"UAI_Exam_Kiosk_UAI001.{ext}"
        assert script in names and "README_INSTRUCTIONS.txt" in names
        has_bin = _find_posix_agent_binary(target) is not None
        if has_bin:
            assert "exam_proctor_agent" in names
            assert "proctor_agent.py" not in names and "proctor_agent_posix.py" not in names
            bin_mode = zf.getinfo("exam_proctor_agent").external_attr >> 16
            assert (bin_mode & 0o111) == 0o111, "native binary must keep its executable bit"
        else:
            assert set(POSIX_AGENT_FILES) <= names
        assert not any(n.endswith(".exe") or n.endswith(".bat") for n in names)
        mode = zf.getinfo(script).external_attr >> 16
        assert (
            mode & 0o111 == 0o111
        ), "launcher must keep its executable bit inside the zip"
        assert b"ROLL='UAI001'" in zf.read(script)
        readme = zf.read("README_INSTRUCTIONS.txt")
        assert b"Python 3.8" in readme
        if target == "macos":
            assert "Restore_Student_Mac.command" not in names
            assert f"UAI_Exam_Kiosk_UAI001.sh" not in names
            assert "launch_exam_kiosk.sh" in names
            assert "restore_workstation.sh" in names
            assert b"bash ./launch_exam_kiosk.sh" in readme
            assert b"bash ./restore_workstation.sh --force" in readme
            assert b"sudo bash ./launch_exam_kiosk.sh" not in readme


def test_windows_zip_unchanged(monkeypatch):
    data = _kiosk_zip(_req(), lab_id="L1", roll="UAI001", slot_id="s1", key="k")
    with zipfile.ZipFile(io.BytesIO(data)) as zf:
        names = set(zf.namelist())
        assert "UAI_Exam_Kiosk_UAI001.bat" in names
        assert "RESTORE_STUDENT_LAPTOP.bat" in names
        assert "unlock.ps1" not in names
        assert not any(
            n.endswith(".command") or n.endswith(".sh") for n in names
        )


# ---- HTTP endpoints ----------------------------------------------------------------------------------
@pytest.mark.parametrize(
    "path,fname",
    [
        ("/api/kiosk/launcher.sh", "UAI_Exam_Kiosk.sh"),
        ("/api/kiosk/launcher.command", "UAI_Exam_Kiosk.command"),
        ("/api/kiosk/launcher.bat", "UAI_Exam_Kiosk.bat"),
        ("/api/kiosk/download?os=linux", "UAI_Exam_Kiosk.sh"),
        (
            "/api/kiosk/download",
            "UAI_Exam_Kiosk.bat",
        ),  # legacy URL keeps meaning Windows
    ],
)
def test_generic_launcher_endpoints(client, path, fname):
    r = client.get(path)
    assert r.status_code == 200, r.text
    assert fname in r.headers["content-disposition"]
    assert r.headers["cache-control"] == "no-store"


def test_generic_zip_endpoint_per_os(client):
    for qs, expect in (
        ("", "UAI_Exam_Kiosk.zip"),
        ("?os=macos", "UAI_Exam_Kiosk_macos.zip"),
        ("?os=linux", "UAI_Exam_Kiosk_linux.zip"),
    ):
        r = client.get("/api/kiosk/launcher.zip" + qs)
        assert r.status_code == 200 and expect in r.headers["content-disposition"]
        assert zipfile.is_zipfile(io.BytesIO(r.content))
    assert client.get("/api/kiosk/launcher.zip?os=beos").status_code == 400


def test_student_launcher_is_personalised_per_os(client, live_slot):
    h = _login(client, live_slot)
    mac = client.get("/api/student/kiosk-launcher?os=macos", headers=h)
    assert mac.status_code == 200 and ".command" in mac.headers["content-disposition"]
    assert (
        "ROLL='UAITEST000'" in mac.text
        and "AGENT_KEY='" in mac.text
        and "AGENT_KEY=''" not in mac.text
    )
    lin = client.get(
        "/api/student/kiosk-launcher",
        headers={**h, "User-Agent": "Mozilla/5.0 (X11; Linux x86_64)"},
    )
    assert ".sh" in lin.headers["content-disposition"] and lin.text.startswith(
        "#!/usr/bin/env bash"
    )
    win = client.get("/api/student/kiosk-launcher?os=windows", headers=h)
    assert ".bat" in win.headers["content-disposition"] and win.text.startswith(
        "@echo off"
    )
    z = client.get("/api/student/kiosk-zip?os=linux", headers=h)
    assert (
        z.status_code == 200
        and zipfile.is_zipfile(io.BytesIO(z.content))
        and "_linux.zip" in z.headers["content-disposition"]
    )


def test_student_launcher_requires_login(client):
    assert client.get("/api/student/kiosk-launcher?os=linux").status_code == 401


def test_agent_file_endpoint_is_an_allowlist(client):
    for name in POSIX_AGENT_FILES:
        r = client.get(f"/api/kiosk/agent/{name}")
        assert r.status_code == 200 and b"def " in r.content
    assert client.get("/api/kiosk/agent/server_ca.crt").status_code == 404
    assert client.get("/api/kiosk/agent/..%2Fbackend%2Fconfig.py").status_code in (
        404,
        400,
    )
    assert client.get("/api/kiosk/agent/uai_proctor_agent.exe").status_code == 404


def test_public_platforms_matrix(client):
    d = client.get("/api/public/platforms").json()
    assert [p["id"] for p in d["platforms"]] == list(KIOSK_TARGETS)
    assert (
        all(p["enforcement"] for p in d["platforms"])
        and "browser" in d["browser_only"].lower()
    )


def test_new_agent_events_have_catalogue_entries():
    from exam_service import EVENT_RULES

    assert EVENT_RULES["AGENT_CAPABILITIES"][1] == 0  # informational, never a strike
    assert EVENT_RULES["KEYBOARD_HOOK_UNAVAILABLE"][0] == "HIGH"


def test_posix_binary_endpoints_and_source_blocking(client):
    from main import _find_posix_agent_binary

    for target, ep, ua in (
        (
            "linux",
            "/api/kiosk/exam_proctor_agent_linux",
            "Mozilla/5.0 (X11; Ubuntu; Linux x86_64)",
        ),
        (
            "macos",
            "/api/kiosk/exam_proctor_agent_macos",
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
        ),
    ):
        has_bin = _find_posix_agent_binary(target) is not None
        r = client.get(ep)
        if has_bin:
            assert r.status_code == 200
            assert r.headers["content-type"] == "application/octet-stream"
            assert len(r.content) > 100_000
            assert client.get(
                "/api/kiosk/proctor_agent.py", headers={"User-Agent": ua}
            ).status_code == 403
            assert client.get(
                "/api/kiosk/agent/proctor_agent.py", headers={"User-Agent": ua}
            ).status_code == 403
        else:
            assert r.status_code == 404


def test_packager_script_outputs_binary_only_zips(tmp_path):
    import hashlib
    import importlib.util

    spec = importlib.util.spec_from_file_location(
        "package_kiosk_releases", ROOT / "scripts" / "package_kiosk_releases.py"
    )
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)

    mod.package_windows(tmp_path)
    mod.package_linux(tmp_path)
    mod.package_macos(tmp_path)
    mod.compute_checksums(tmp_path)

    with zipfile.ZipFile(tmp_path / "UAI_Exam_Kiosk_Windows.zip") as zf:
        if (ROOT / "client_agent" / "dist" / "exam_proctor_agent.exe").is_file():
            assert "exam_proctor_agent.exe" in zf.namelist()
            assert "proctor_agent.py" not in zf.namelist()

    for os_name, arc in (
        ("linux", "UAI_Exam_Kiosk_Linux.zip"),
        ("macos", "UAI_Exam_Kiosk_macOS.zip"),
    ):
        if (ROOT / "client_agent" / "dist" / f"exam_proctor_agent_{os_name}").is_file():
            with zipfile.ZipFile(tmp_path / arc) as zf:
                names = set(zf.namelist())
                assert "exam_proctor_agent" in names
                assert "proctor_agent.py" not in names and "proctor_agent_posix.py" not in names

    sums = (tmp_path / "SHA256SUMS.txt").read_text(encoding="utf-8").strip().splitlines()
    assert len(sums) >= 8
    for line in sums:
        digest, fname = line.split(None, 1)
        assert hashlib.sha256((tmp_path / fname).read_bytes()).hexdigest() == digest


def test_frontend_detect_platform_touchscreen_windows_and_mobile_blocking():
    node = shutil.which("node")
    api_js = ROOT / "frontend" / "src" / "services" / "api.js"
    if not node or not api_js.is_file():
        pytest.skip("Node or frontend api.js not present")
    js = r"""
import fs from 'node:fs';
const src = fs.readFileSync(process.argv[1], 'utf8');
const match = src.match(/export function detectPlatform\(\) \{[\s\S]*?\n\}/);
const fnCode = match[0].replace('export ', '');
const run = (nav, coarse, anyFine) => {
  const win = { matchMedia: (q) => ({ matches: q.includes('coarse') ? coarse : anyFine }) };
  return new Function('navigator', 'window', fnCode + '; return detectPlatform();')(nav, win);
};
const checks = [
  [run({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0', platform: 'Win32', maxTouchPoints: 10, userAgentData: { platform: 'Windows', mobile: false } }, true, false), 'windows'],
  [run({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', platform: 'Win32', maxTouchPoints: 0 }, false, true), 'windows'],
  [run({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/131.0', platform: 'Linux armv8l', maxTouchPoints: 5, userAgentData: { platform: 'Android', mobile: false } }, true, false), 'unsupported'],
  [run({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 5 }, true, false), 'unsupported'],
  [run({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0', platform: 'MacIntel', maxTouchPoints: 5, userAgentData: { platform: 'macOS', mobile: false } }, false, true), 'macos'],
  [run({ userAgent: 'Mozilla/5.0 (X11; CrOS x86_64 14541.0)', platform: 'Linux x86_64', maxTouchPoints: 0 }, false, true), 'unsupported'],
  [run({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 0 }, false, true), 'macos'],
  [run({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64)', platform: 'Linux x86_64', maxTouchPoints: 0 }, false, true), 'linux'],
];
for (const [got, exp] of checks) {
  if (got !== exp) { console.error({ got, exp }); process.exit(1); }
}
"""
    r = subprocess.run(
        [node, "--input-type=module", "-e", js, str(api_js)],
        capture_output=True,
        text=True,
        timeout=10,
    )
    assert r.returncode == 0, r.stderr or r.stdout
