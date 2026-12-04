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

PY_ARCH_FLAG=()
if [ "$OS_NAME" = "Darwin" ]; then
    _is_universal2_py() {
        local bin="$1"
        local exe archs
        exe="$("$bin" -c 'import sys; print(sys.executable)' 2>/dev/null || echo "$bin")"
        archs="$(lipo -archs "$exe" 2>/dev/null || file "$exe" 2>/dev/null || true)"
        case "$archs" in
            *x86_64*arm64*|*arm64*x86_64*|*"2 architectures"*) return 0 ;;
        esac
        return 1
    }
    if [ -z "${PYTHON_BIN:-}" ] && ! _is_universal2_py "$PY_BIN"; then
        for u_py in \
            /Library/Frameworks/Python.framework/Versions/Current/bin/python3 \
            /Library/Frameworks/Python.framework/Versions/3.*/bin/python3 \
            /usr/local/bin/python3; do
            if [ -x "$u_py" ] && _is_universal2_py "$u_py"; then
                PY_BIN="$u_py"
                break
            fi
        done
    fi
    if _is_universal2_py "$PY_BIN"; then
        PY_ARCH_FLAG=(--target-architecture universal2)
        export MACOSX_DEPLOYMENT_TARGET="${MACOSX_DEPLOYMENT_TARGET:-12.0}"
        echo "[*] Detected universal2 Python ($PY_BIN) - building fat arm64 + x86_64 Mach-O binary..."
    else
        echo "[WARN] Only single-arch Python detected ($PY_BIN) - building host-arch macOS binary."
    fi
fi

echo "[1/3] Checking PyInstaller installation ($TARGET)..."
if ! "$PY_BIN" -m PyInstaller --version >/dev/null 2>&1; then
    echo "[*] Installing PyInstaller and dependencies..."
    "$PY_BIN" -m pip install --no-cache-dir pyinstaller psutil certifi
elif ! "$PY_BIN" -c "import certifi" >/dev/null 2>&1; then
    "$PY_BIN" -m pip install --no-cache-dir certifi >/dev/null 2>&1 || true
fi

if [ "$OS_NAME" = "Darwin" ] && [ "${#PY_ARCH_FLAG[@]}" -gt 0 ]; then
    # PyPI ships single-arch macOS wheels for psutil; compile universal2 from source when non-fat so universal2 PyInstaller succeeds.
    _install_universal2_psutil() {
        ARCHFLAGS="-arch arm64 -arch x86_64" MACOSX_DEPLOYMENT_TARGET="${MACOSX_DEPLOYMENT_TARGET:-12.0}" "$PY_BIN" -m pip install --no-cache-dir --force-reinstall --no-binary psutil psutil \
            || "$PY_BIN" -m pip install --no-cache-dir --force-reinstall --only-binary :all: psutil || true
    }
    if "$PY_BIN" -c 'import psutil' >/dev/null 2>&1; then
        PSUTIL_SO="$("$PY_BIN" -c 'import psutil, pathlib; p=list(pathlib.Path(psutil.__file__).parent.glob("_psutil_osx*.so")); print(p[0] if p else "")' 2>/dev/null || true)"
        if [ -n "$PSUTIL_SO" ]; then
            PS_ARCHS="$(lipo -archs "$PSUTIL_SO" 2>/dev/null || file "$PSUTIL_SO" 2>/dev/null || true)"
            case "$PS_ARCHS" in
                *x86_64*arm64*|*arm64*x86_64*) ;;
                *) _install_universal2_psutil ;;
            esac
        fi
    else
        _install_universal2_psutil
    fi
fi

mkdir -p "$AGENT_DIR/dist"
BUILD_TMP="$(mktemp -d)"
trap 'rm -rf "$BUILD_TMP"' EXIT

CERTIFI_FLAGS=()
if "$PY_BIN" -c "import certifi" >/dev/null 2>&1; then
    CERTIFI_FLAGS+=(--hidden-import=certifi --collect-data=certifi)
fi

_run_pyinstaller() {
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
        "${CERTIFI_FLAGS[@]+"${CERTIFI_FLAGS[@]}"}" \
        --exclude-module=cv2 \
        --exclude-module=numpy \
        --exclude-module=scipy \
        --exclude-module=matplotlib \
        --exclude-module=pandas \
        --exclude-module=tensorflow \
        --exclude-module=PIL \
        --exclude-module=tkinter \
        "$@" \
        "$AGENT_DIR/proctor_agent.py"
}

echo "[2/3] Compiling $OUT_NAME from client_agent/proctor_agent.py..."
if ! _run_pyinstaller "${PY_ARCH_FLAG[@]+"${PY_ARCH_FLAG[@]}"}"; then
    if [ "${#PY_ARCH_FLAG[@]}" -gt 0 ]; then
        echo "[WARN] universal2 PyInstaller build failed; falling back to native host architecture..." >&2
        rm -rf "$BUILD_TMP/work" "$BUILD_TMP/spec"
        _run_pyinstaller
    else
        exit 1
    fi
fi

chmod 755 "$AGENT_DIR/dist/$OUT_NAME"
if [ "$OS_NAME" = "Darwin" ] && command -v lipo >/dev/null 2>&1; then
    echo "[3/3] Built macOS binary: $AGENT_DIR/dist/$OUT_NAME ($(wc -c < "$AGENT_DIR/dist/$OUT_NAME") bytes, archs: $(lipo -archs "$AGENT_DIR/dist/$OUT_NAME" 2>/dev/null || uname -m))"
else
    echo "[3/3] Built native binary: $AGENT_DIR/dist/$OUT_NAME ($(wc -c < "$AGENT_DIR/dist/$OUT_NAME") bytes)"
fi
