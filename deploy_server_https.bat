@echo off
title UAI Lab Examinations - Start with HTTPS
cd /d "%~dp0"
docker info >nul 2>&1 || (echo [ERROR] Docker Desktop is not running. & pause & exit /b 1)
set "PUBLIC_HOST=%~1"
if "%PUBLIC_HOST%"=="" set /p "PUBLIC_HOST=Server IP or DNS name students will type (e.g. 192.168.1.25): "
if "%PUBLIC_HOST%"=="" (echo [ERROR] A host name or IP is required. & pause & exit /b 1)
if not exist "client_agent\dist" mkdir "client_agent\dist"
echo [1/3] Building and starting the stack with HTTPS for %PUBLIC_HOST% ...
docker compose -f docker-compose.yml -f docker-compose.https.yml up -d --build
if errorlevel 1 (echo [ERROR] Start failed - see messages above. & pause & exit /b 1)
echo [2/3] Waiting for the certificate authority to be created...
timeout /t 15 >nul
docker cp uai-exam-caddy:/data/caddy/pki/authorities/local/root.crt "%~dp0server_ca.crt" >nul 2>&1
if exist "%~dp0server_ca.crt" (
    echo [3/3] Saved server_ca.crt. Put it NEXT TO UAI_Exam_Kiosk.bat on every lab PC; the launcher trusts it automatically.
) else (
    echo [WARNING] Could not export server_ca.crt yet. Wait a minute and run:
    echo   docker cp uai-exam-caddy:/data/caddy/pki/authorities/local/root.crt server_ca.crt
)
echo.
echo Students open:  https://%PUBLIC_HOST%/      Faculty:  https://%PUBLIC_HOST%/faculty
pause
