@echo off
title UAI Lab Examinations - Server (local / non-docker mode)
color 0b
:: =============================================================================
:: Runs the exam server directly on Windows without Docker (development or
:: emergency fallback). Settings come from ..\.env. SQL labs need MySQL/PostgreSQL
:: reachable at MYSQL_HOST / POSTGRES_HOST; otherwise SQLite still works.
:: Recommended production mode: docker compose up -d --build
:: =============================================================================
cd /d "%~dp0backend"
python --version >nul 2>&1 || (echo [ERROR] Python 3.10+ is not on PATH & pause & exit /b 1)
if not exist "..\frontend-react\dist\index.html" (
    echo [BUILD] Building the React frontend...
    pushd ..\frontend-react && call npm ci && call npm run build & popd
)
echo [SETUP] Installing / verifying Python dependencies...
python -m pip install -q -r requirements.txt
set "MYSQL_HOST=127.0.0.1"
set "POSTGRES_HOST=127.0.0.1"
echo.
echo  Student portal : http://localhost:8000/
echo  Faculty portal : http://localhost:8000/faculty
echo  API docs       : http://localhost:8000/docs
echo.
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --ws-max-size 4194304
pause
