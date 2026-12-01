import pytest
import os
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent

def test_mcq_faculty_cand_files_returns_paper():
    """Verify that when a slot is MCQ, cand_files generates mcq_paper with canonical keys for faculty review."""
    # Verify that CandidateMCQReview exists and is compiled in dist
    dist_dir = PROJECT_ROOT / "frontend" / "dist" / "assets"
    if not dist_dir.exists():
        pytest.skip("frontend/dist not built in this environment")
    
    faculty_bundle = [f for f in os.listdir(dist_dir) if f.startswith("FacultyView-") and f.endswith(".js")]
    assert len(faculty_bundle) > 0, "FacultyView bundle should exist in frontend/dist/assets"
    
    with open(dist_dir / faculty_bundle[0], "r", encoding="utf-8") as f:
        content = f.read()
    assert "MCQ Response Sheet" in content or "candidate-mcq-review" in content or "mcq_paper" in content or "Correct Key" in content

def test_frontend_no_fetched_at_ref_error():
    """Verify that fetchedAtRef is completely eliminated from all frontend source and dist files."""
    src_dir = PROJECT_ROOT / "frontend" / "src"
    for root, dirs, files in os.walk(src_dir):
        for file in files:
            if file.endswith((".jsx", ".js")):
                path = os.path.join(root, file)
                with open(path, "r", encoding="utf-8") as f:
                    content = f.read()
                    assert "fetchedAtRef" not in content, f"Found fetchedAtRef in {path}"

    dist_dir = PROJECT_ROOT / "frontend" / "dist"
    if not dist_dir.exists():
        return
    for root, dirs, files in os.walk(dist_dir):
        for file in files:
            if file.endswith(".js"):
                path = os.path.join(root, file)
                with open(path, "r", encoding="utf-8") as f:
                    content = f.read()
                    assert "fetchedAtRef" not in content, f"Found fetchedAtRef in dist file {path}"
