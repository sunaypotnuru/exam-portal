#!/usr/bin/env bash
# ===============================================================================
# UAI LAB EXAMINATIONS - POSIX SECURITY AGENT EXECUTABLE BUILDER (Linux / macOS)
# ===============================================================================
# Compiles client_agent/proctor_agent.py + proctor_agent_posix.py into a
# standalone single-file binary so students never receive readable .py source:
#   - Linux : client_agent/dist/exam_proctor_agent_linux  (ELF binary)
#   - macOS : client_agent/dist/exam_proctor_agent_macos  (Mach-O binary)
# ===============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
AGENT_DIR="$ROOT_DIR/client_agent"
OS_NAME="$(uname -s)"
PY_BIN="${PYTHON_BIN:-python3}"

case "$OS_NAME" in
    Linux)
        TARGET="linux"
        OUT_NAME="exam_proctor_agent_linux"
        ;;
    Darwin)
        TARGET="macos"
        OUT_NAME="exam_proctor_agent_macos"
        ;;
    *)
        echo "[ERROR] Unsupported POSIX OS for build_agent_posix.sh: $OS_NAME" >&2
        exit 1
        ;;
esac

echo "[1/3] Checking PyInstaller installation ($TARGET)..."
if ! "$PY_BIN" -m PyInstaller --version >/dev/null 2>&1; then
    echo "[*] Installing PyInstaller..."
    "$PY_BIN" -m pip install --no-cache-dir pyinstaller psutil
fi

mkdir -p "$AGENT_DIR/dist"
BUILD_TMP="$(mktemp -d)"
trap 'rm -rf "$BUILD_TMP"' EXIT

echo "[2/3] Compiling $OUT_NAME from client_agent/proctor_agent.py..."
"$PY_BIN" -m PyInstaller \
    --onefile \
    --clean \
    --noconfirm \
    --name "$OUT_NAME" \
    --paths "$AGENT_DIR" \
    --distpath "$AGENT_DIR/dist" \
    --workpath "$BUILD_TMP/work" \
    --specpath "$BUILD_TMP/spec" \
    --hidden-import=proctor_agent_posix \
    --hidden-import=psutil \
    --hidden-import=secrets \
    --exclude-module=cv2 \
    --exclude-module=numpy \
    --exclude-module=scipy \
    --exclude-module=matplotlib \
    --exclude-module=pandas \
    --exclude-module=tensorflow \
    --exclude-module=PIL \
    --exclude-module=tkinter \
    "$AGENT_DIR/proctor_agent.py"

chmod 755 "$AGENT_DIR/dist/$OUT_NAME"
echo "[3/3] Built native binary: $AGENT_DIR/dist/$OUT_NAME ($(wc -c < "$AGENT_DIR/dist/$OUT_NAME") bytes)"
