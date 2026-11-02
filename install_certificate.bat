@echo off
:: =============================================================================
:: UAI Lab Examinations - Install CA Certificate (Admin + Student)
:: =============================================================================
:: Run this on YOUR laptop AND each student laptop to avoid certificate warnings
:: =============================================================================

title UAI Exam - Install CA Certificate
color 0b

echo ===============================================================================
echo   UAI LAB EXAMINATIONS - INSTALL CA CERTIFICATE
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

:: Check if certificate exists
if not exist "%~dp0server_ca.crt" (
    echo [ERROR] server_ca.crt not found in this folder!
    echo.
    echo Make sure you have the certificate file in the same folder as this script.
    echo.
    pause
    exit /b 1
)

echo [INSTALL] Installing CA certificate to Trusted Root store...
echo.

certutil -addstore -f "ROOT" "%~dp0server_ca.crt"

if %errorLevel% equ 0 (
    echo.
    echo ===============================================================================
    echo [SUCCESS] Certificate installed successfully!
    echo ===============================================================================
    echo.
    echo You can now access https://10.0.22.246/ without certificate warnings.
    echo Close and reopen your browser if already open.
    echo.
) else (
    echo.
    echo [ERROR] Failed to install certificate.
    echo.
)

pause
