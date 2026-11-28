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

:: Clean up any obsolete rules
netsh advfirewall firewall delete rule name="UAI Exam - HTTPS Outbound" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTPS Redirect" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTP Outbound" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - Dev Port Outbound" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - Dev Port" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - WebSocket" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTP (Port 8000)" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTP (Port 8080)" >nul 2>&1

:: Allow outbound HTTP (port 8080) - Primary exam web, API, and WebSocket communication
netsh advfirewall firewall add rule name="UAI Exam - HTTP (Port 8080)" dir=out action=allow protocol=TCP remoteport=8080 >nul 2>&1
if %errorLevel% equ 0 (
    echo [SUCCESS] HTTP outbound ^(port 8080^) - Allowed
) else (
    echo [WARNING] Failed to configure HTTP outbound port 8080 rule
)

echo.
echo ===============================================================================
echo [SUCCESS] Student laptop firewall configured successfully!
echo ===============================================================================
echo.
echo This laptop can now connect to the HTTP exam server on port 8080.
echo No further firewall configuration needed.
echo.
echo NEXT STEPS:
echo 1. Open browser to: http://SERVER_IP:8080/
echo 2. Sign in, download and extract the student kiosk package to Desktop
echo 3. Run launch_exam_kiosk.bat as Administrator
echo.

pause
