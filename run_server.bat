@echo off
setlocal EnableExtensions
title UAI Lab Examinations - Server (local / non-docker mode)
color 0b

:: =============================================================================
:: Runs the exam server directly on Windows without Docker (development or
:: emergency fallback). Settings come from .env. SQL labs need MySQL/PostgreSQL
:: reachable at MYSQL_HOST / POSTGRES_HOST; otherwise SQLite still works.
:: Recommended production mode: docker compose up -d --build
:: =============================================================================
cd /d "%~dp0"

:: 1. Admin check and firewall configuration for port 8000
net session >nul 2>&1
if %errorlevel% equ 0 (
    netsh advfirewall firewall show rule name="UAI Exam Server (Port 8000)" >nul 2>&1
    if errorlevel 1 (
        echo [FIREWALL] Adding inbound firewall rule for Port 8000 (TCP)...
        netsh advfirewall firewall add rule name="UAI Exam Server (Port 8000)" dir=in action=allow protocol=TCP localport=8000 profile=any >nul 2>&1
    )
)

:: 2. Activate virtual environment if present
if exist ".venv\Scripts\activate.bat" (
    echo [VENV] Activating virtual environment (.venv)...
    call ".venv\Scripts\activate.bat"
) else if exist "venv\Scripts\activate.bat" (
    echo [VENV] Activating virtual environment (venv)...
    call "venv\Scripts\activate.bat"
)

:: 3. Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python 3.10+ was not found on PATH.
    echo         Please install Python and check "Add Python to PATH".
    pause
    exit /b 1
)

:: 4. Verify/build React frontend
set "FRONTEND_DIR=frontend"
if not exist "frontend" if exist "frontend-react" set "FRONTEND_DIR=frontend-react"

if not exist "%FRONTEND_DIR%\dist\index.html" (
    echo [BUILD] Building the React frontend...
    pushd "%FRONTEND_DIR%"
    call npm ci 2>nul || call npm install
    call npm run build
    if errorlevel 1 (
        echo [ERROR] React frontend build failed.
        popd
        pause
        exit /b 1
    )
    popd
)

:: 5. Install backend dependencies
cd /d "%~dp0backend"
python -c "import fastapi, uvicorn, pydantic, openpyxl, sqlalchemy, pymysql" >nul 2>&1
if errorlevel 1 (
    echo [SETUP] Installing / updating Python dependencies...
    python -m pip install -q -r requirements.txt
    if errorlevel 1 (
        echo [ERROR] Failed to install Python dependencies from backend\requirements.txt.
        pause
        exit /b 1
    )
) else (
    echo [SETUP] Python dependencies already verified.
)

:: 6. Detect LAN IP
set "DETECTED_IP="
for /f "usebackq tokens=*" %%i in (`powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch 'Loopback|vEthernet|WSL|Docker' -and $_.IPAddress -notlike '169.254*' } | Select-Object -ExpandProperty IPAddress | Select-Object -First 1)" 2^>nul`) do set "DETECTED_IP=%%i"

echo.
echo ===============================================================================
echo   UAI LAB EXAMINATIONS - SERVER RUNNING (LOCAL HOST MODE)
echo ===============================================================================
if defined DETECTED_IP (
    echo   Students open:  http://%DETECTED_IP%:8000/
    echo   Faculty portal: http://%DETECTED_IP%:8000/faculty
)
echo   On this laptop: http://localhost:8000/
echo   Faculty portal: http://localhost:8000/faculty
echo   API docs:       http://localhost:8000/docs
echo ===============================================================================
echo.
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --ws-max-size 4194304 --timeout-keep-alive 30
pause
