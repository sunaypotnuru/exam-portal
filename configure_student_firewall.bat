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

:: Allow outbound HTTPS (443) - Primary exam communication
netsh advfirewall firewall delete rule name="UAI Exam - HTTPS Outbound" >nul 2>&1
netsh advfirewall firewall add rule name="UAI Exam - HTTPS Outbound" dir=out action=allow protocol=TCP remoteport=443 >nul 2>&1
if %errorLevel% equ 0 (
    echo [SUCCESS] HTTPS outbound ^(port 443^) - Allowed
) else (
    echo [WARNING] Failed to configure HTTPS outbound rule
)

:: Allow outbound HTTP (80) - Caddy redirect
netsh advfirewall firewall delete rule name="UAI Exam - HTTP Outbound" >nul 2>&1
netsh advfirewall firewall add rule name="UAI Exam - HTTPS Redirect" dir=out action=allow protocol=TCP remoteport=80 >nul 2>&1
if %errorLevel% equ 0 (
    echo [SUCCESS] HTTP outbound ^(port 80^) - Allowed
) else (
    echo [WARNING] Failed to configure HTTP outbound rule
)

:: Allow outbound to development port (8000) - Fallback
netsh advfirewall firewall delete rule name="UAI Exam - Dev Port Outbound" >nul 2>&1
netsh advfirewall firewall add rule name="UAI Exam - Dev Port" dir=out action=allow protocol=TCP remoteport=8000 >nul 2>&1
if %errorLevel% equ 0 (
    echo [SUCCESS] Development port ^(8000^) - Allowed
) else (
    echo [WARNING] Failed to configure development port rule
)

:: Allow WebSocket connections for real-time monitoring
netsh advfirewall firewall delete rule name="UAI Exam - WebSocket" >nul 2>&1
netsh advfirewall firewall add rule name="UAI Exam - WebSocket" dir=out action=allow protocol=TCP remoteport=443 >nul 2>&1

echo.
echo ===============================================================================
echo [SUCCESS] Student laptop firewall configured successfully!
echo ===============================================================================
echo.
echo This laptop can now connect to the exam server.
echo No further firewall configuration needed.
echo.
echo NEXT STEPS:
echo 1. Download exam agent from: https://SERVER_IP/api/student/download-agent
echo 2. Extract ZIP file to Desktop
echo 3. Run launch_exam_kiosk.bat as Administrator
echo.

pause
