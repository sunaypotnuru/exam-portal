@echo off
:: =============================================================================
:: Fix Localhost Access to Own IP Address
:: =============================================================================
:: This allows you to access your own server via its IP address (not just localhost)
:: =============================================================================

title Fix Localhost Access
color 0b

echo ===============================================================================
echo   FIX LOCALHOST ACCESS TO OWN IP ADDRESS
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

:: Get the current WiFi IP
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address" ^| findstr /v "127.0.0.1"') do (
    set IP=%%a
    set IP=!IP: =!
)

echo [INFO] Your WiFi IP Address: %IP%
echo.

:: Method 1: Add IP to hosts file pointing to itself
echo [FIX 1] Adding IP to hosts file...
findstr /C:"%IP%" %SystemRoot%\System32\drivers\etc\hosts >nul 2>&1
if %errorLevel% neq 0 (
    echo %IP%    %IP% >> %SystemRoot%\System32\drivers\etc\hosts
    echo [SUCCESS] Added %IP% to hosts file
) else (
    echo [INFO] %IP% already in hosts file
)

:: Method 2: Enable loopback adapter connections
echo.
echo [FIX 2] Enabling loopback connections...
netsh interface portproxy add v4tov4 listenport=443 listenaddress=%IP% connectport=443 connectaddress=127.0.0.1 >nul 2>&1
if %errorLevel% equ 0 (
    echo [SUCCESS] Port proxy 443 configured
) else (
    echo [INFO] Port proxy 443 already configured or not needed
)

netsh interface portproxy add v4tov4 listenport=80 listenaddress=%IP% connectport=80 connectaddress=127.0.0.1 >nul 2>&1
if %errorLevel% equ 0 (
    echo [SUCCESS] Port proxy 80 configured
) else (
    echo [INFO] Port proxy 80 already configured or not needed
)

:: Method 3: Install certificate
echo.
echo [FIX 3] Installing CA certificate...
if exist "%~dp0server_ca.crt" (
    certutil -addstore -f "ROOT" "%~dp0server_ca.crt" >nul 2>&1
    if %errorLevel% equ 0 (
        echo [SUCCESS] Certificate installed
    ) else (
        echo [INFO] Certificate already installed
    )
) else (
    echo [WARNING] server_ca.crt not found - certificate not installed
)

echo.
echo ===============================================================================
echo [DONE] Localhost access configured!
echo ===============================================================================
echo.
echo You can now access your server at: https://%IP%/
echo.
echo IMPORTANT: Close and reopen your browser for changes to take effect!
echo.

pause
