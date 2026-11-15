#!/usr/bin/env bash
# =============================================================================
# UAI LAB EXAMINATIONS - OPTIONAL single-file agent builder for macOS / Linux
# The launcher works with plain Python 3.8+ (no build needed). Use this only to
# ship a self-contained binary: build ON the target OS and CPU architecture
# (PyInstaller cannot cross-compile). Output: client_agent/dist/exam_proctor_agent_<os>_<arch>
# macOS: sign and notarize the result (codesign + notarytool) before distributing.
# =============================================================================
set -eu
cd "$(dirname "$0")"
PY="$(command -v python3 || command -v python)"
"$PY" -m pip install --upgrade pyinstaller >/dev/null
OUT="client_agent/dist"
NAME="exam_proctor_agent_$(uname -s | tr '[:upper:]' '[:lower:]')_$(uname -m)"
mkdir -p "$OUT"
"$PY" -m PyInstaller --noconfirm --clean --onefile --console --name "$NAME" \
    --distpath "$OUT" --workpath "${TMPDIR:-/tmp}/uai_agent_build" --specpath "${TMPDIR:-/tmp}/uai_agent_spec" \
    --hidden-import proctor_agent_posix --paths client_agent client_agent/proctor_agent.py
echo "[DONE] Built $OUT/$NAME"
