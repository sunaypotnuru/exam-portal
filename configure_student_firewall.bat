@echo off
:: =============================================================================
:: UAI Lab Examinations - Student Laptop Firewall Configuration
:: =============================================================================
:: This script configures Windows Firewall on student laptops to allow
:: communication with the exam server. Run this ONCE on each student laptop
:: before the exam begins.
:: =============================================================================

title UAI Exam - Student Firewall Setup
color 0b

echo ===============================================================================
echo   UAI LAB EXAMINATIONS - STUDENT LAPTOP FIREWALL CONFIGURATION
echo ===============================================================================
echo.

:: Check for Administrator privileges
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [ERROR] Administrator privileges required!
    echo.
    echo Right-click this file and select "Run as Administrator"
    echo.
    pause
    exit /b 1
)

echo [SETUP] Configuring Windows Firewall for exam connectivity...
echo.

set "TARGET_PORT=%~1"
if not defined TARGET_PORT if exist "%~dp0.env" (
    for /f "usebackq tokens=1* delims==" %%a in (`findstr /b "HOST_PORT=" "%~dp0.env"`) do (
        for /f "tokens=1 delims=# " %%p in ("%%~b") do set "TARGET_PORT=%%p"
    )
)
if not defined TARGET_PORT set "TARGET_PORT=8080"
powershell -NoProfile -Command "if ($env:TARGET_PORT -match '^\d+$' -and [int]$env:TARGET_PORT -ge 1 -and [int]$env:TARGET_PORT -le 65535) { exit 0 } else { exit 1 }" >nul 2>&1
if %errorLevel% neq 0 (
    echo [ERROR] Invalid target port specified. Expected integer 1-65535.
    pause
    exit /b 1
)

:: Clean up any obsolete rules
netsh advfirewall firewall delete rule name="UAI Exam - HTTPS Outbound" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTPS Redirect" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTP Outbound" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - Dev Port Outbound" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - Dev Port" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - WebSocket" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTP (Port 8000)" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTP (Port 8080)" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTP (Port %TARGET_PORT%)" >nul 2>&1

:: Allow outbound HTTP/HTTPS on configured exam port
netsh advfirewall firewall add rule name="UAI Exam - HTTP (Port %TARGET_PORT%)" dir=out action=allow protocol=TCP remoteport=%TARGET_PORT% >nul 2>&1
if %errorLevel% equ 0 (
    echo [SUCCESS] Outbound port %TARGET_PORT% - Allowed
) else (
    echo [WARNING] Failed to configure outbound port %TARGET_PORT% rule
)

echo.
echo ===============================================================================
echo [SUCCESS] Student laptop firewall configured successfully!
echo ===============================================================================
echo.
echo This laptop can now connect to the exam server on port %TARGET_PORT%.
echo No further firewall configuration needed.
echo.
echo NEXT STEPS:
echo 1. Open browser to: http://SERVER_IP:%TARGET_PORT%/
echo 2. Sign in, download and extract the student kiosk package to Desktop
echo 3. Run launch_exam_kiosk.bat as Administrator
echo.

pause
