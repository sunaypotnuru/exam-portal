@echo off
setlocal EnableExtensions
title UAI Lab Examinations - Build and start Docker servers
cd /d "%~dp0"

echo ===============================================================================
echo   UAI LAB EXAMINATIONS - REBUILD AND START (SERVER + MYSQL + POSTGRESQL)
echo ===============================================================================

:: 1. Admin elevation check & Windows Firewall configuration
net session >nul 2>&1
if %errorlevel% equ 0 (
    echo [FIREWALL] Administrator privileges detected. Checking Windows Firewall...
    netsh advfirewall firewall show rule name="UAI Exam Server (Port 8000)" >nul 2>&1
    if errorlevel 1 (
        echo [FIREWALL] Adding Windows Firewall rule for Port 8000 (TCP)...
        netsh advfirewall firewall add rule name="UAI Exam Server (Port 8000)" dir=in action=allow protocol=TCP localport=8000 profile=any >nul 2>&1
        if not errorlevel 1 (
            echo [FIREWALL] Port 8000 successfully opened for inbound LAN traffic.
        ) else (
            echo [WARNING] Could not add firewall rule for port 8000.
        )
    ) else (
        echo [FIREWALL] Rule for Port 8000 is already active.
    )
) else (
    echo [FIREWALL] Notice: Script is running without Administrator privileges.
    echo            If candidate PCs cannot reach http://^<SERVER_IP^>:8000/ over LAN,
    echo            run this script as Administrator to configure Windows Firewall.
)

:: 2. Docker availability & engine readiness checks
where docker >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker CLI was not found on PATH.
    echo         Please install Docker Desktop for Windows: https://www.docker.com/products/docker-desktop/
    pause
    exit /b 1
)

docker info >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker Desktop daemon is not running or still initializing.
    echo         1. Open Docker Desktop from the Start Menu.
    echo         2. Wait until the whale icon shows "Engine running".
    echo         3. Re-run this deployment script.
    pause
    exit /b 1
)

set "COMPOSE_CMD=docker compose"
docker compose version >nul 2>&1
if errorlevel 1 (
    docker-compose version >nul 2>&1
    if not errorlevel 1 (
        set "COMPOSE_CMD=docker-compose"
    ) else (
        echo [ERROR] Neither 'docker compose' nor 'docker-compose' was found.
        echo         Please ensure Docker Compose is enabled in Docker Desktop settings.
        pause
        exit /b 1
    )
)

if not exist ".env" (
    echo [ERROR] .env configuration file missing in %CD%
    echo         Create or copy .env with required passwords before starting.
    pause
    exit /b 1
)

if not exist "client_agent\dist" mkdir "client_agent\dist"

:: 3. Stop stale containers, rebuild, and start stack
if not exist "client_agent\dist\uai_proctor_agent.exe" (
    echo [WARN] Standalone agent executable client_agent\dist\uai_proctor_agent.exe is missing.
    echo        Run build_agent_exe.bat if distributing the single-file binary to student machines.
)

echo [1/4] Stopping stale containers...
%COMPOSE_CMD% down
docker rm -f uai-exam-server >nul 2>&1

echo [2/4] Building production images...
%COMPOSE_CMD% build
if errorlevel 1 (
    echo [ERROR] Docker build failed. Inspect the build error output above.
    pause
    exit /b 1
)

echo [3/4] Starting container services (uai-exam-server, exam-mysql, exam-postgres)...
%COMPOSE_CMD% up -d
if errorlevel 1 (
    echo [ERROR] Failed to start Docker Compose services.
    pause
    exit /b 1
)

:: 4. Healthcheck polling with automatic diagnostic dumping
echo [4/4] Waiting for server healthcheck (http://localhost:8000/api/health)...
set /a TRIES=0
:wait
set /a TRIES+=1
timeout /t 5 >nul
curl -s -f http://localhost:8000/api/health >nul 2>&1
if errorlevel 1 (
    if %TRIES% lss 36 goto :wait
    echo.
    echo [WARNING] Server failed health checks after 180 seconds.
    echo [DIAGNOSTICS] Recent container logs:
    echo -------------------------------------------------------------------------------
    %COMPOSE_CMD% logs --tail=40 uai-exam-server
    echo -------------------------------------------------------------------------------
    echo Run '%COMPOSE_CMD% ps' and '%COMPOSE_CMD% logs uai-exam-server' for details.
    pause
    exit /b 1
)

:: 5. Detect LAN IP and display connection endpoints
set "DETECTED_IP="
for /f "usebackq tokens=*" %%i in (`powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch 'Loopback|vEthernet|WSL|Docker' -and $_.IPAddress -notlike '169.254*' } | Select-Object -ExpandProperty IPAddress | Select-Object -First 1)" 2^>nul`) do set "DETECTED_IP=%%i"

echo.
%COMPOSE_CMD% ps
echo.
echo ===============================================================================
echo   UAI LAB EXAMINATIONS - SERVER IS READY
echo ===============================================================================
if defined DETECTED_IP (
    echo   Students open:  http://%DETECTED_IP%:8000/
    echo   Faculty portal: http://%DETECTED_IP%:8000/faculty
) else (
    for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /r "[0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*"') do (
        for /f "tokens=* delims= " %%b in ("%%a") do (
            echo %%b | findstr /v "127.0.0.1 0.0.0.0" >nul && (
                echo   Students open:  http://%%b:8000/
                echo   Faculty portal: http://%%b:8000/faculty
            )
        )
    )
)
echo   Local access:   http://localhost:8000/faculty
echo ===============================================================================
start "" http://localhost:8000/faculty
pause
