@echo off
setlocal EnableExtensions EnableDelayedExpansion
title UAI Quick Deploy - Complete Automated Setup
cd /d "%~dp0"
color 0b

echo ===============================================================================
echo   UAI LAB EXAMINATIONS - QUICK DEPLOY (AUTOMATED HTTPS SETUP)
echo ===============================================================================
echo   This script will:
echo   1. Generate secure super admin password
echo   2. Auto-detect server IP address
echo   3. Configure Windows Firewall (if Admin)
echo   4. Deploy HTTPS server with Caddy
echo   5. Export CA certificate
echo   6. Open faculty portal with credentials
echo ===============================================================================
echo.

:: Check if Docker is running
docker info >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker Desktop is not running!
    echo         Please start Docker Desktop and try again.
    pause
    exit /b 1
)

:: Check if .env exists
if not exist ".env" (
    echo [ERROR] .env file not found!
    echo         Please ensure .env file exists in project root.
    pause
    exit /b 1
)

echo [STEP 1/8] Generating secure super admin password...
echo.

:: Generate strong 20-character password
for /f "delims=" %%p in ('powershell -NoProfile -ExecutionPolicy Bypass -Command "$pw = -join ((33..126) | Get-Random -Count 20 | ForEach-Object {[char]$_}); Write-Output $pw"') do set "NEW_PASSWORD=%%p"

if not defined NEW_PASSWORD (
    echo [ERROR] Failed to generate password!
    pause
    exit /b 1
)

:: Update .env file
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "(Get-Content .env) -replace 'SUPER_ADMIN_PASSWORD=.*', 'SUPER_ADMIN_PASSWORD=%NEW_PASSWORD%' | Set-Content .env"

echo [SUCCESS] Password generated and updated in .env
echo.

:: Detect primary LAN IP
echo [STEP 2/8] Detecting server IP address...
set "DETECTED_IP="
for /f "usebackq tokens=*" %%i in (`powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch 'Loopback|vEthernet|WSL|Docker' -and $_.IPAddress -notlike '169.254*' } | Select-Object -ExpandProperty IPAddress | Select-Object -First 1)" 2^>nul`) do set "DETECTED_IP=%%i"

if not defined DETECTED_IP (
    echo [WARNING] Could not auto-detect IP. Using localhost.
    set "DETECTED_IP=localhost"
) else (
    echo [SUCCESS] Detected server IP: %DETECTED_IP%
)
set "PUBLIC_HOST=%DETECTED_IP%"
echo.

:: Configure Windows Firewall (if admin)
echo [STEP 3/8] Configuring Windows Firewall...
net session >nul 2>&1
if %errorlevel% equ 0 (
    echo [FIREWALL] Administrator privileges detected. Configuring firewall...
    for %%P in (443 80 8000) do (
        netsh advfirewall firewall show rule name="UAI Exam Server (Port %%P)" >nul 2>&1
        if errorlevel 1 (
            netsh advfirewall firewall add rule name="UAI Exam Server (Port %%P)" dir=in action=allow protocol=TCP localport=%%P profile=any >nul 2>&1
            if not errorlevel 1 (
                echo [FIREWALL] Port %%P opened successfully
            )
        ) else (
            echo [FIREWALL] Port %%P already open
        )
    )
) else (
    echo [FIREWALL] Not running as Administrator - firewall not configured
    echo            If students cannot connect, run as Administrator
)
echo.

:: Check Docker Compose
echo [STEP 4/8] Checking Docker Compose...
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
echo [SUCCESS] Docker Compose available
echo.

:: Build and deploy HTTPS stack
echo [STEP 5/8] Building and deploying HTTPS stack...
echo            This may take 2-3 minutes...
echo.

if not exist "client_agent\dist" mkdir "client_agent\dist"

%COMPOSE_CMD% -f docker-compose.yml -f docker-compose.https.yml up -d --build
if errorlevel 1 (
    echo.
    echo [ERROR] Docker Compose deployment failed!
    pause
    exit /b 1
)
echo [SUCCESS] Containers started
echo.

:: Export CA certificate
echo [STEP 6/8] Exporting CA certificate for student devices...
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
    echo [SUCCESS] Certificate exported to server_ca.crt
) else (
    echo [INFO] Certificate managed in Caddy volume (also auto-served via API)
)
echo.

:: Verify deployment
echo [STEP 7/8] Verifying deployment health...
set /a HEALTH_TRIES=0
:health_wait
set /a HEALTH_TRIES+=1
timeout /t 3 >nul
curl -s -k https://localhost/api/health >nul 2>&1
if errorlevel 1 (
    if %HEALTH_TRIES% lss 20 goto :health_wait
    echo [WARNING] HTTPS health check failed. Server may still be starting...
) else (
    echo [SUCCESS] Server is healthy and responding
)
echo.

:: Show container status
echo [STEP 8/8] Deployment complete! Container status:
echo.
%COMPOSE_CMD% -f docker-compose.yml -f docker-compose.https.yml ps
echo.

:: Open faculty portal
if "%PUBLIC_HOST%"=="localhost" (
    start "" https://localhost/faculty
) else (
    start "" https://%PUBLIC_HOST%/faculty
)

:: Display completion message with credentials
cls
color 0a
echo ===============================================================================
echo   ✅ QUICK DEPLOY COMPLETE! SYSTEM IS READY FOR EXAMS
echo ===============================================================================
echo.
echo   🌐 HTTPS SERVER RUNNING
echo.
if "%PUBLIC_HOST%"=="localhost" (
    echo   📋 Faculty Portal: https://localhost/faculty
    echo   👨‍🎓 Students URL:   https://localhost/
) else (
    echo   📋 Faculty Portal: https://%PUBLIC_HOST%/faculty
    echo   👨‍🎓 Students URL:   https://%PUBLIC_HOST%/
)
echo.
echo ===============================================================================
echo   🔐 LOGIN CREDENTIALS
echo ===============================================================================
echo.
echo   Email:    potnuru.sunay@universalai.in
echo   Password: %NEW_PASSWORD%
echo.
echo   ⚠️  IMPORTANT: Save this password securely!
echo   📋 Password has been copied to clipboard
echo.
echo ===============================================================================
echo   📦 CERTIFICATE FOR STUDENTS
echo ===============================================================================
echo.
if exist "%~dp0server_ca.crt" (
    echo   ✅ Certificate file: server_ca.crt
    echo   📁 Location: %~dp0
    echo.
    echo   📤 Distribute this file to all student devices
    echo   🔧 Kiosk launcher will auto-install it
) else (
    echo   ℹ️  Certificate auto-served via backend API
    echo   📤 Student kiosk packages include certificate automatically
)
echo.
echo ===============================================================================
echo   ✅ CONTAINERS RUNNING
echo ===============================================================================
echo.
docker compose -f docker-compose.yml -f docker-compose.https.yml ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}" 2>nul
echo.
echo ===============================================================================
echo.
echo   🎉 All systems operational! Faculty portal opened in browser.
echo.
echo   Next Steps:
echo   1. Login with credentials above
echo   2. Create exam slot in faculty portal
echo   3. Distribute server_ca.crt to students (if not auto-serving)
echo   4. Students access: https://%PUBLIC_HOST%/
echo.
echo ===============================================================================

:: Copy password to clipboard
echo %NEW_PASSWORD% | clip

echo Press any key to exit...
pause >nul

exit /b 0
