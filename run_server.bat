@echo off
title UAI Lab Examinations - Server (local / non-docker mode)
color 0b
:: =============================================================================
:: Runs the exam server directly on Windows without Docker (development or
:: emergency fallback). Settings come from ..\.env. SQL labs need MySQL/PostgreSQL
:: reachable at MYSQL_HOST / POSTGRES_HOST; otherwise SQLite still works.
:: Recommended production mode: docker compose up -d --build
:: =============================================================================
cd /d "%~dp0"
if exist ".venv\Scripts\activate.bat" (
    echo [VENV] Activating virtual environment (.venv)...
    call ".venv\Scripts\activate.bat"
) else if exist "venv\Scripts\activate.bat" (
    echo [VENV] Activating virtual environment (venv)...
    call "venv\Scripts\activate.bat"
)

python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python 3.10+ is not on PATH. Please install Python and add it to PATH.
    pause
    exit /b 1
)

if not exist "frontend-react\dist\index.html" (
    echo [BUILD] Building the React frontend...
    pushd frontend-react
    call npm ci 2>nul || call npm install
    call npm run build
    popd
)

cd /d "%~dp0backend"
echo [SETUP] Installing / verifying Python dependencies...
python -m pip install -q -r requirements.txt
if "%MYSQL_HOST%"=="" set "MYSQL_HOST=127.0.0.1"
if "%POSTGRES_HOST%"=="" set "POSTGRES_HOST=127.0.0.1"
echo.
echo  Student portal : http://localhost:8000/
echo  Faculty portal : http://localhost:8000/faculty
echo  API docs       : http://localhost:8000/docs
echo.
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --ws-max-size 4194304 --timeout-keep-alive 30
pause
