@echo off
setlocal EnableExtensions EnableDelayedExpansion
title UAI Quick Deploy - Complete Automated Setup
cd /d "%~dp0"
color 0b

echo ===============================================================================
echo   UAI LAB EXAMINATIONS - QUICK DEPLOY (AUTOMATED SETUP)
echo ===============================================================================
echo   This script will:
echo   1. Generate secure super admin password
echo   2. Deploy HTTPS server with auto-detected IP
echo   3. Configure Windows Firewall
echo   4. Open faculty portal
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

echo [1/5] Generating secure super admin password...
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

:: Save password to temporary file (will be shown at end)
echo %NEW_PASSWORD% > "%TEMP%\uai_admin_password.txt"

echo [SUCCESS] Password generated and updated in .env
echo.

:: Detect primary LAN IP
echo [2/5] Detecting server IP address...
set "DETECTED_IP="
for /f "usebackq tokens=*" %%i in (`powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch 'Loopback|vEthernet|WSL|Docker' -and $_.IPAddress -notlike '169.254*' } | Select-Object -ExpandProperty IPAddress | Select-Object -First 1)" 2^>nul`) do set "DETECTED_IP=%%i"

if not defined DETECTED_IP (
    echo [WARNING] Could not auto-detect IP. Using localhost.
    set "DETECTED_IP=localhost"
) else (
    echo [SUCCESS] Detected server IP: %DETECTED_IP%
)
echo.

echo [3/5] Deploying HTTPS server (this may take 2-3 minutes)...
echo.

:: Deploy HTTPS automatically
call deploy_server_https.bat "%DETECTED_IP%"

if errorlevel 1 (
    echo.
    echo [ERROR] Deployment failed! Check logs above.
    pause
    exit /b 1
)

echo.
echo [4/5] Verifying deployment...
timeout /t 5 >nul

curl -s -k https://localhost/api/health >nul 2>&1
if errorlevel 1 (
    echo [WARNING] HTTPS health check failed. Trying HTTP...
    curl -s http://localhost:8000/api/health >nul 2>&1
    if errorlevel 1 (
        echo [ERROR] Server is not responding!
        pause
        exit /b 1
    )
)

echo [SUCCESS] Server is responding
echo.

echo [5/5] Opening faculty portal...
timeout /t 2 >nul

if "%DETECTED_IP%"=="localhost" (
    start "" https://localhost/faculty
) else (
    start "" https://%DETECTED_IP%/faculty
)

:: Display completion message with credentials
cls
echo ===============================================================================
echo   QUICK DEPLOY COMPLETE! SYSTEM IS READY FOR EXAMS
echo ===============================================================================
echo.
echo   FACULTY PORTAL ACCESS:
echo.
if "%DETECTED_IP%"=="localhost" (
    echo   URL:      https://localhost/faculty
) else (
    echo   URL:      https://%DETECTED_IP%/faculty
    echo   Students: https://%DETECTED_IP%/
)
echo.
echo   Login Email:    potnuru.sunay@universalai.in
echo   Login Password: %NEW_PASSWORD%
echo.
echo   IMPORTANT: Save this password securely!
echo   Password has been copied to clipboard.
echo ===============================================================================
echo.

:: Copy password to clipboard
echo %NEW_PASSWORD% | clip

echo [SECURITY] Password copied to clipboard. Paste it somewhere secure!
echo.
echo Press any key to continue...
pause >nul

:: Clean up temp password file
del /q "%TEMP%\uai_admin_password.txt" >nul 2>&1

exit /b 0
