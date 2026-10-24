@echo off
title UAI Lab Examinations - Build and start Docker servers
cd /d "%~dp0"
echo ===============================================================================
echo   UAI LAB EXAMINATIONS - rebuild and start (server + MySQL + PostgreSQL)
echo ===============================================================================
docker info >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker Desktop is not running. Start Docker Desktop, wait for "Engine running", then run this again.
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
        echo [ERROR] Neither 'docker compose' nor 'docker-compose' was found. Please ensure Docker Compose is installed.
        pause
        exit /b 1
    )
)

if not exist ".env" (
    echo [ERROR] .env file missing in %CD%
    pause
    exit /b 1
)

if not exist "client_agent\dist" mkdir "client_agent\dist"

echo [1/4] Stopping old containers...
%COMPOSE_CMD% down
docker rm -f uai-exam-server >nul 2>&1

echo [2/4] Building image (first time takes 10-20 minutes)...
%COMPOSE_CMD% build
if errorlevel 1 (
    echo [ERROR] Build failed - see the messages above.
    pause
    exit /b 1
)

echo [3/4] Starting containers...
%COMPOSE_CMD% up -d
if errorlevel 1 (
    echo [ERROR] Failed to start containers.
    pause
    exit /b 1
)

echo [4/4] Waiting for the server to become healthy...
set /a TRIES=0
:wait
set /a TRIES+=1
timeout /t 5 >nul
curl -s -f http://localhost:8000/api/health >nul 2>&1
if errorlevel 1 (
    if %TRIES% lss 36 goto :wait
    echo [WARNING] Server not responding yet. Check: %COMPOSE_CMD% logs -f uai-exam-server
    pause
    exit /b 1
)

%COMPOSE_CMD% ps
echo.
echo Server is UP.
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address"') do echo   Students open:  http:%%a:8000/   ^|  Faculty: http:%%a:8000/faculty
echo   On this laptop: http://localhost:8000/faculty
start "" http://localhost:8000/faculty
pause
