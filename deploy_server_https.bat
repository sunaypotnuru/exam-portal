@echo off
title UAI Lab Examinations - Start with HTTPS
cd /d "%~dp0"

docker info >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker Desktop is not running. Please start Docker Desktop and try again.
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
    echo [ERROR] .env file missing in %CD%
    pause
    exit /b 1
)

set "PUBLIC_HOST=%~1"
if "%PUBLIC_HOST%"=="" set /p "PUBLIC_HOST=Server IP or DNS name students will type (e.g. 192.168.1.25): "
if "%PUBLIC_HOST%"=="" (
    echo [ERROR] A host name or IP is required.
    pause
    exit /b 1
)

if not exist "client_agent\dist" mkdir "client_agent\dist"

echo [1/3] Building and starting the stack with HTTPS for %PUBLIC_HOST% ...
%COMPOSE_CMD% -f docker-compose.yml -f docker-compose.https.yml up -d --build
if errorlevel 1 (
    echo [ERROR] Start failed - see messages above.
    pause
    exit /b 1
)

echo [2/3] Waiting for the certificate authority to be created...
set /a CERT_TRIES=0
:cert_wait
set /a CERT_TRIES+=1
timeout /t 3 >nul
docker cp uai-exam-caddy:/data/caddy/pki/authorities/local/root.crt "%~dp0server_ca.crt" >nul 2>&1
if not exist "%~dp0server_ca.crt" (
    if %CERT_TRIES% lss 10 goto :cert_wait
)

if exist "%~dp0server_ca.crt" (
    echo [3/3] Saved server_ca.crt. Put it NEXT TO UAI_Exam_Kiosk.bat on every lab PC; the launcher trusts it automatically.
) else (
    echo [WARNING] Could not export server_ca.crt yet. Wait a minute and run:
    echo   docker cp uai-exam-caddy:/data/caddy/pki/authorities/local/root.crt server_ca.crt
)

echo.
echo Students open:  https://%PUBLIC_HOST%/      Faculty:  https://%PUBLIC_HOST%/faculty
pause
