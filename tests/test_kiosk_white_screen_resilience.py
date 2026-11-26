import re
import sys
from pathlib import Path
import pytest

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from fastapi.testclient import TestClient
from backend.main import app

def test_kiosk_launchers_do_not_contain_block_new_web_contents():
    """Ensure Chromium Content-Shell testing flag --block-new-web-contents is never used."""
    bat_file = PROJECT_ROOT / "launch_exam_kiosk.bat"
    sh_file = PROJECT_ROOT / "launch_exam_kiosk.sh"
    
    assert bat_file.exists(), "launch_exam_kiosk.bat missing"
    assert sh_file.exists(), "launch_exam_kiosk.sh missing"
    
    bat_content = bat_file.read_text(encoding="utf-8", errors="ignore")
    sh_content = sh_file.read_text(encoding="utf-8", errors="ignore")
    
    assert "--block-new-web-contents" not in bat_content, "launch_exam_kiosk.bat must not use --block-new-web-contents"
    assert "--block-new-web-contents" not in sh_content, "launch_exam_kiosk.sh must not use --block-new-web-contents"

def test_kiosk_bat_has_resilient_url_allowlist():
    """Ensure URLAllowlist permits blob, data, and all scheme variants for the server."""
    bat_file = PROJECT_ROOT / "launch_exam_kiosk.bat"
    content = bat_file.read_text(encoding="utf-8", errors="ignore")
    
    assert "blob:*" in content, "URLAllowlist must permit blob:*"
    assert "data:*" in content, "URLAllowlist must permit data:*"
    assert "SERVER_HOST_ONLY" in content, "Must extract SERVER_HOST_ONLY to allow all ports and schemes"
    assert "*://!SERVER_HOST_PORT!/*" in content or "*://!SERVER_HOST_ONLY!:*/*" in content

def test_spa_index_html_has_no_store_headers():
    """Ensure index.html is served with strict no-store headers to prevent caching stale bundles."""
    client = TestClient(app)
    res = client.get("/")
    assert res.status_code == 200
    cache_control = res.headers.get("Cache-Control", "")
    assert "no-store" in cache_control
    assert "no-cache" in cache_control

def test_frontend_has_error_boundary_and_lazy_retry():
    """Ensure React frontend mounts ErrorBoundary at root and wraps dynamic imports."""
    main_file = PROJECT_ROOT / "frontend" / "src" / "main.jsx"
    app_file = PROJECT_ROOT / "frontend" / "src" / "App.jsx"
    boundary_file = PROJECT_ROOT / "frontend" / "src" / "components" / "Common" / "ErrorBoundary.jsx"
    retry_file = PROJECT_ROOT / "frontend" / "src" / "utils" / "lazyRetry.js"
    
    assert boundary_file.exists(), "ErrorBoundary.jsx must exist"
    assert retry_file.exists(), "lazyRetry.js must exist"
    
    main_content = main_file.read_text(encoding="utf-8", errors="ignore")
    app_content = app_file.read_text(encoding="utf-8", errors="ignore")
    
    assert "<ErrorBoundary>" in main_content, "main.jsx must wrap root in ErrorBoundary"
    assert "<ErrorBoundary>" in app_content, "App.jsx must wrap routes in ErrorBoundary"
    assert "lazyRetry" in app_content, "App.jsx must use lazyRetry for dynamic imports"
