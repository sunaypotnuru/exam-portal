@echo off
setlocal EnableExtensions
title UAI Lab Examinations - Start with HTTPS
cd /d "%~dp0"

echo ===============================================================================
echo   UAI LAB EXAMINATIONS - HTTPS ENTERPRISE DEPLOYMENT (CADDY + SERVER + SQL)
echo ===============================================================================

:: 1. Admin elevation check & Windows Firewall configuration (ports 443, 80, 8000)
net session >nul 2>&1
if %errorlevel% equ 0 (
    echo [FIREWALL] Administrator privileges detected. Checking Windows Firewall...
    for %%P in (443 80 8000) do (
        netsh advfirewall firewall show rule name="UAI Exam Server (Port %%P)" >nul 2>&1
        if errorlevel 1 (
            echo [FIREWALL] Adding Windows Firewall rule for Port %%P (TCP)...
            netsh advfirewall firewall add rule name="UAI Exam Server (Port %%P)" dir=in action=allow protocol=TCP localport=%%P profile=any >nul 2>&1
            if not errorlevel 1 (
                echo [FIREWALL] Port %%P successfully opened for inbound LAN traffic.
            ) else (
                echo [WARNING] Could not add firewall rule for port %%P.
            )
        ) else (
            echo [FIREWALL] Rule for Port %%P is already active.
        )
    )
) else (
    echo [FIREWALL] Notice: Script is running without Administrator privileges.
    echo            If candidate PCs cannot reach https://^<SERVER_IP^>/ over LAN,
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
        pause
        exit /b 1
    )
)

if not exist ".env" (
    echo [ERROR] .env configuration file missing in %CD%
    pause
    exit /b 1
)

:: 3. LAN IP detection & PUBLIC_HOST resolution
set "DETECTED_IP="
for /f "usebackq tokens=*" %%i in (`powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch 'Loopback|vEthernet|WSL|Docker' -and $_.IPAddress -notlike '169.254*' } | Select-Object -ExpandProperty IPAddress | Select-Object -First 1)" 2^>nul`) do set "DETECTED_IP=%%i"

set "PUBLIC_HOST=%~1"
if "%PUBLIC_HOST%"=="" (
    if defined DETECTED_IP echo [NETWORK] Detected primary LAN IP: %DETECTED_IP%
    set /p "PUBLIC_HOST=Server IP or DNS name students will type (press Enter for %DETECTED_IP%): "
)
if "%PUBLIC_HOST%"=="" if defined DETECTED_IP set "PUBLIC_HOST=%DETECTED_IP%"
if "%PUBLIC_HOST%"=="" (
    echo [ERROR] A host name or IP address is required.
    pause
    exit /b 1
)

if not exist "client_agent\dist" mkdir "client_agent\dist"

:: 4. Build and start HTTPS compose stack
echo [1/3] Building and starting stack with HTTPS for %PUBLIC_HOST% ...
%COMPOSE_CMD% -f docker-compose.yml -f docker-compose.https.yml up -d --build
if errorlevel 1 (
    echo [ERROR] Docker Compose start failed. Inspect error logs above.
    pause
    exit /b 1
)

:: 5. Export root CA certificate for administrative distribution
echo [2/3] Waiting for Caddy certificate authority initialization...
set /a CERT_TRIES=0
:cert_wait
set /a CERT_TRIES+=1
timeout /t 3 >nul
%COMPOSE_CMD% -f docker-compose.yml -f docker-compose.https.yml exec -T caddy cat /data/caddy/pki/authorities/local/root.crt > "%~dp0server_ca.crt" 2>nul
if not exist "%~dp0server_ca.crt" (
    docker cp uai-exam-caddy:/data/caddy/pki/authorities/local/root.crt "%~dp0server_ca.crt" >nul 2>&1
)
for %%F in ("%~dp0server_ca.crt") do if %%~zF leq 0 del "%~dp0server_ca.crt" >nul 2>&1
if not exist "%~dp0server_ca.crt" (
    if %CERT_TRIES% lss 20 goto :cert_wait
)

if exist "%~dp0server_ca.crt" (
    echo [3/3] Exported root CA cert to server_ca.crt (also auto-served via backend API).
) else (
    echo [3/3] Note: Root CA cert is managed inside Caddy volume.
    echo       Backend directly mounts caddy_data volume and serves the certificate
    echo       via /api/kiosk/server_ca.crt and student kiosk download packages.
)

echo.
%COMPOSE_CMD% -f docker-compose.yml -f docker-compose.https.yml ps
echo.
echo ===============================================================================
echo   HTTPS SERVER IS RUNNING
echo ===============================================================================
echo   Students open:  https://%PUBLIC_HOST%/
echo   Faculty portal: https://%PUBLIC_HOST%/faculty
echo   Local access:   https://localhost/faculty (or http://localhost:8000/faculty)
echo ===============================================================================
start "" "https://%PUBLIC_HOST%/faculty"
pause
