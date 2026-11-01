#!/usr/bin/env bash
# =============================================================================
# UAI LAB EXAMINATIONS - run the server directly on macOS / Linux (no Docker).
# Equivalent of run_server.bat.  Code execution then happens with host toolchains and
# WITHOUT per-student UID isolation unless you run as root on Linux: use Docker for real exams.
#   bash ./run_server.sh
# =============================================================================
set -u
cd "$(dirname "$0")" || exit 1

PY="$(command -v python3 || command -v python)"
[ -n "$PY" ] || { echo "[ERROR] Python 3.10+ is required."; exit 1; }
if [ ! -d .venv ]; then
    echo "[SETUP] Creating virtual environment..."
    "$PY" -m venv .venv || exit 1
fi
# shellcheck disable=SC1091
. .venv/bin/activate
python -m pip install -q -r backend/requirements.txt || { echo "[ERROR] Could not install dependencies."; exit 1; }

FRONTEND_DIR="frontend"
[ -d "frontend-react" ] && [ ! -d "frontend" ] && FRONTEND_DIR="frontend-react"

if [ ! -f "$FRONTEND_DIR/dist/index.html" ]; then
    if command -v npm >/dev/null 2>&1; then
        echo "[SETUP] Building the React frontend..."
        (cd "$FRONTEND_DIR" && npm ci --no-audit --no-fund && npm run build) || echo "[WARN] Frontend build failed."
    else
        echo "[WARN] Node.js not found: the web UI is not built (install Node 20+ and re-run)."
    fi
fi

LAN_IP=""
if [ "$(uname -s)" = "Darwin" ]; then LAN_IP="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || true)"
else LAN_IP="$(hostname -I 2>/dev/null | awk '{print $1}')"; fi
echo "==============================================================================="
echo "  UAI LAB EXAMINATIONS - SERVER RUNNING (LOCAL HOST MODE)"
[ -n "$LAN_IP" ] && echo "  Students open:  http://${LAN_IP}:8000/     Faculty portal: http://${LAN_IP}:8000/faculty"
echo "  On this machine: http://localhost:8000/"
echo "==============================================================================="
cd backend && exec python -m uvicorn main:app --host 0.0.0.0 --port 8000 --ws-max-size 4194304 --timeout-keep-alive 30
