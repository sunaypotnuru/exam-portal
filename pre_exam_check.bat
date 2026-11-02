@echo off
setlocal EnableExtensions EnableDelayedExpansion
title UAI Pre-Exam Readiness Check
cd /d "%~dp0"
color 0b

:: Create logs directory if it doesn't exist
if not exist "logs" mkdir "logs"
set "LOG_FILE=logs\pre_exam_check_%DATE:~-4%%DATE:~-10,2%%DATE:~-7,2%_%TIME:~0,2%%TIME:~3,2%%TIME:~6,2%.log"
set "LOG_FILE=%LOG_FILE: =0%"

echo ===============================================================================
echo   UAI LAB EXAMINATIONS - PRE-EXAM READINESS CHECK
echo ===============================================================================
echo   Running comprehensive system checks before exam starts...
echo   Log file: %LOG_FILE%
echo ===============================================================================
echo.

:: Log header
echo =============================================================================== > "%LOG_FILE%"
echo   UAI LAB EXAMINATIONS - PRE-EXAM READINESS CHECK >> "%LOG_FILE%"
echo   Date: %DATE% %TIME% >> "%LOG_FILE%"
echo =============================================================================== >> "%LOG_FILE%"
echo. >> "%LOG_FILE%"

set "ERRORS=0"
set "WARNINGS=0"
set "CHECKS_PASSED=0"
set "TOTAL_CHECKS=10"

:: Check 1: Docker containers running
echo [CHECK 1/%TOTAL_CHECKS%] Docker containers status...
echo [CHECK 1/%TOTAL_CHECKS%] Docker containers status... >> "%LOG_FILE%"
docker ps --format "{{.Names}}" | findstr "uai-exam-server" >nul 2>&1
if errorlevel 1 (
    echo   [FAIL] ❌ uai-exam-server container is not running!
    echo   [FAIL] uai-exam-server container is not running! >> "%LOG_FILE%"
    set /a ERRORS+=1
) else (
    docker ps --format "{{.Names}} {{.Status}}" | findstr "uai-exam-server.*healthy" >nul 2>&1
    if errorlevel 1 (
        echo   [WARN] ⚠️  Container running but not healthy
        echo   [WARN] Container running but not healthy >> "%LOG_FILE%"
        set /a WARNINGS+=1
    ) else (
        echo   [PASS] ✅ Container healthy
        echo   [PASS] Container healthy >> "%LOG_FILE%"
        set /a CHECKS_PASSED+=1
    )
)

:: Check 2: Database containers
echo [CHECK 2/%TOTAL_CHECKS%] Database containers...
echo [CHECK 2/%TOTAL_CHECKS%] Database containers... >> "%LOG_FILE%"
docker ps --format "{{.Names}}" | findstr "uai-exam-postgres" >nul 2>&1
if errorlevel 1 (
    echo   [FAIL] ❌ PostgreSQL container not running!
    echo   [FAIL] PostgreSQL container not running! >> "%LOG_FILE%"
    set /a ERRORS+=1
) else (
    docker ps --format "{{.Names}}" | findstr "uai-exam-mysql" >nul 2>&1
    if errorlevel 1 (
        echo   [WARN] ⚠️  MySQL container not running
        echo   [WARN] MySQL container not running >> "%LOG_FILE%"
        set /a WARNINGS+=1
    ) else (
        echo   [PASS] ✅ Both databases running
        echo   [PASS] Both databases running >> "%LOG_FILE%"
        set /a CHECKS_PASSED+=1
    )
)

:: Check 3: API health endpoint
echo [CHECK 3/%TOTAL_CHECKS%] API health endpoint...
echo [CHECK 3/%TOTAL_CHECKS%] API health endpoint... >> "%LOG_FILE%"
curl -s http://localhost:8000/api/health 2>nul | findstr "ok" >nul
if errorlevel 1 (
    curl -s -k https://localhost/api/health 2>nul | findstr "ok" >nul
    if errorlevel 1 (
        echo   [FAIL] ❌ Health endpoint not responding!
        echo   [FAIL] Health endpoint not responding! >> "%LOG_FILE%"
        set /a ERRORS+=1
    ) else (
        echo   [PASS] ✅ HTTPS health endpoint OK
        echo   [PASS] HTTPS health endpoint OK >> "%LOG_FILE%"
        set /a CHECKS_PASSED+=1
    )
) else (
    echo   [PASS] ✅ HTTP health endpoint OK
    echo   [PASS] HTTP health endpoint OK >> "%LOG_FILE%"
    set /a CHECKS_PASSED+=1
)

:: Check 4: Windows Firewall rules
echo [CHECK 4/%TOTAL_CHECKS%] Windows Firewall configuration...
echo [CHECK 4/%TOTAL_CHECKS%] Windows Firewall configuration... >> "%LOG_FILE%"
netsh advfirewall firewall show rule name="UAI Exam HTTPS" >nul 2>&1
if errorlevel 1 (
    netsh advfirewall firewall show rule name="UAI Exam Server (Port 8000)" >nul 2>&1
    if errorlevel 1 (
        echo   [FAIL] ❌ No firewall rules configured!
        echo   [FAIL] No firewall rules configured! >> "%LOG_FILE%"
        echo         Run deploy script as Administrator to configure firewall.
        set /a ERRORS+=1
    ) else (
        echo   [PASS] ✅ HTTP firewall rule configured
        echo   [PASS] HTTP firewall rule configured >> "%LOG_FILE%"
        set /a CHECKS_PASSED+=1
    )
) else (
    echo   [PASS] ✅ HTTPS firewall rules configured
    echo   [PASS] HTTPS firewall rules configured >> "%LOG_FILE%"
    set /a CHECKS_PASSED+=1
)

:: Check 5: HTTPS certificate (if using HTTPS)
echo [CHECK 5/%TOTAL_CHECKS%] HTTPS certificate...
echo [CHECK 5/%TOTAL_CHECKS%] HTTPS certificate... >> "%LOG_FILE%"
if exist "server_ca.crt" (
    echo   [PASS] ✅ Certificate file present
    echo   [PASS] Certificate file present >> "%LOG_FILE%"
    set /a CHECKS_PASSED+=1
) else (
    echo   [INFO] ℹ️  No certificate (HTTP mode or not exported)
    echo   [INFO] No certificate (HTTP mode or not exported) >> "%LOG_FILE%"
    set /a CHECKS_PASSED+=1
)

:: Check 6: Faculty portal accessibility
echo [CHECK 6/%TOTAL_CHECKS%] Faculty portal...
echo [CHECK 6/%TOTAL_CHECKS%] Faculty portal... >> "%LOG_FILE%"
curl -s http://localhost:8000/faculty 2>nul | findstr "UAI" >nul
if errorlevel 1 (
    curl -s -k https://localhost/faculty 2>nul | findstr "UAI" >nul
    if errorlevel 1 (
        echo   [FAIL] ❌ Faculty portal not accessible!
        echo   [FAIL] Faculty portal not accessible! >> "%LOG_FILE%"
        set /a ERRORS+=1
    ) else (
        echo   [PASS] ✅ Faculty portal accessible (HTTPS)
        echo   [PASS] Faculty portal accessible (HTTPS) >> "%LOG_FILE%"
        set /a CHECKS_PASSED+=1
    )
) else (
    echo   [PASS] ✅ Faculty portal accessible (HTTP)
    echo   [PASS] Faculty portal accessible (HTTP) >> "%LOG_FILE%"
    set /a CHECKS_PASSED+=1
)

:: Check 7: Disk space
echo [CHECK 7/%TOTAL_CHECKS%] Disk space...
echo [CHECK 7/%TOTAL_CHECKS%] Disk space... >> "%LOG_FILE%"
for /f "tokens=3" %%a in ('dir /-c %SystemDrive%\ ^| findstr /C:"bytes free"') do set "FREE_SPACE=%%a"
set "FREE_SPACE=%FREE_SPACE:,=%"
if %FREE_SPACE% lss 5000000000 (
    echo   [WARN] ⚠️  Low disk space: %FREE_SPACE% bytes free (need 5GB+)
    echo   [WARN] Low disk space: %FREE_SPACE% bytes free (need 5GB+) >> "%LOG_FILE%"
    set /a WARNINGS+=1
) else (
    echo   [PASS] ✅ Sufficient disk space
    echo   [PASS] Sufficient disk space >> "%LOG_FILE%"
    set /a CHECKS_PASSED+=1
)

:: Check 8: Server IP detection
echo [CHECK 8/%TOTAL_CHECKS%] Network connectivity...
echo [CHECK 8/%TOTAL_CHECKS%] Network connectivity... >> "%LOG_FILE%"
set "SERVER_IP="
for /f "usebackq tokens=*" %%i in (`powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch 'Loopback|vEthernet|WSL|Docker' -and $_.IPAddress -notlike '169.254*' } | Select-Object -ExpandProperty IPAddress | Select-Object -First 1)" 2^>nul`) do set "SERVER_IP=%%i"
if defined SERVER_IP (
    echo   [PASS] ✅ Server IP detected: %SERVER_IP%
    echo   [PASS] Server IP detected: %SERVER_IP% >> "%LOG_FILE%"
    echo         Students should connect to: https://%SERVER_IP%/
    echo         Students should connect to: https://%SERVER_IP%/ >> "%LOG_FILE%"
    set /a CHECKS_PASSED+=1
) else (
    echo   [WARN] ⚠️  Could not detect server IP
    echo   [WARN] Could not detect server IP >> "%LOG_FILE%"
    echo         Manually verify students can reach server
    set /a WARNINGS+=1
)

:: Check 9: Agent executable
echo [CHECK 9/%TOTAL_CHECKS%] Student agent binary...
echo [CHECK 9/%TOTAL_CHECKS%] Student agent binary... >> "%LOG_FILE%"
if exist "client_agent\dist\uai_proctor_agent.exe" (
    for %%F in ("client_agent\dist\uai_proctor_agent.exe") do (
        if %%~zF gtr 1000000 (
            echo   [PASS] ✅ Agent binary present (%%~zF bytes)
            echo   [PASS] Agent binary present (%%~zF bytes) >> "%LOG_FILE%"
            set /a CHECKS_PASSED+=1
        ) else (
            echo   [WARN] ⚠️  Agent binary too small (%%~zF bytes)
            echo   [WARN] Agent binary too small (%%~zF bytes) >> "%LOG_FILE%"
            set /a WARNINGS+=1
        )
    )
) else (
    echo   [WARN] ⚠️  Agent binary not found
    echo   [WARN] Agent binary not found >> "%LOG_FILE%"
    echo         Run build_agent_exe.bat to create Windows agent
    set /a WARNINGS+=1
)

:: Check 10: Recent Docker logs for errors
echo [CHECK 10/%TOTAL_CHECKS%] Recent system logs...
echo [CHECK 10/%TOTAL_CHECKS%] Recent system logs... >> "%LOG_FILE%"
docker logs uai-exam-server --tail 20 2>&1 | findstr /i "error exception critical" >nul 2>&1
if not errorlevel 1 (
    echo   [WARN] ⚠️  Recent errors found in logs
    echo   [WARN] Recent errors found in logs >> "%LOG_FILE%"
    echo         Review logs: docker logs uai-exam-server
    set /a WARNINGS+=1
) else (
    docker ps --format "{{.Names}}" | findstr "uai-exam-server" >nul 2>&1
    if errorlevel 1 (
        echo   [INFO] ℹ️  Server not running (no logs to check)
        echo   [INFO] Server not running (no logs to check) >> "%LOG_FILE%"
        set /a CHECKS_PASSED+=1
    ) else (
        echo   [PASS] ✅ No recent errors in logs
        echo   [PASS] No recent errors in logs >> "%LOG_FILE%"
        set /a CHECKS_PASSED+=1
    )
)

:: Summary
echo.
echo ===============================================================================
echo   READINESS CHECK SUMMARY
echo ===============================================================================
echo   Total Checks:  %TOTAL_CHECKS%
echo   Passed:        %CHECKS_PASSED%
echo   Warnings:      %WARNINGS%
echo   Failures:      %ERRORS%
echo ===============================================================================

:: Log summary
echo. >> "%LOG_FILE%"
echo =============================================================================== >> "%LOG_FILE%"
echo   READINESS CHECK SUMMARY >> "%LOG_FILE%"
echo =============================================================================== >> "%LOG_FILE%"
echo   Total Checks:  %TOTAL_CHECKS% >> "%LOG_FILE%"
echo   Passed:        %CHECKS_PASSED% >> "%LOG_FILE%"
echo   Warnings:      %WARNINGS% >> "%LOG_FILE%"
echo   Failures:      %ERRORS% >> "%LOG_FILE%"
echo =============================================================================== >> "%LOG_FILE%"

if %ERRORS% equ 0 (
    if %WARNINGS% equ 0 (
        color 0a
        echo.
        echo   STATUS: ✅ READY - System is ready for exam!
        echo   STATUS: ✅ READY - System is ready for exam! >> "%LOG_FILE%"
        echo.
        echo   All checks passed. You can proceed with the exam.
    ) else (
        color 0e
        echo.
        echo   STATUS: ⚠️  READY WITH WARNINGS
        echo   STATUS: ⚠️  READY WITH WARNINGS >> "%LOG_FILE%"
        echo.
        echo   System is functional but has %WARNINGS% warnings.
        echo   Review warnings above and proceed with caution.
    )
) else (
    color 0c
    echo.
    echo   STATUS: ❌ NOT READY - %ERRORS% CRITICAL ISSUES FOUND!
    echo   STATUS: ❌ NOT READY - %ERRORS% CRITICAL ISSUES FOUND! >> "%LOG_FILE%"
    echo.
    echo   Fix critical issues above before starting exam.
    echo   Run this check again after fixing issues.
)

echo ===============================================================================
if defined SERVER_IP (
    echo.
    echo   QUICK REFERENCE:
    echo   - Students URL:  https://%SERVER_IP%/
    echo   - Faculty Portal: https://%SERVER_IP%/faculty
    echo   - Local Access:   http://localhost:8000/faculty
    echo.
    echo   QUICK REFERENCE: >> "%LOG_FILE%"
    echo   - Students URL:  https://%SERVER_IP%/ >> "%LOG_FILE%"
    echo   - Faculty Portal: https://%SERVER_IP%/faculty >> "%LOG_FILE%"
    echo   - Local Access:   http://localhost:8000/faculty >> "%LOG_FILE%"
)

echo.
echo   Log saved to: %LOG_FILE%
echo.
echo ===============================================================================
echo.
echo Press any key to exit...
pause >nul
