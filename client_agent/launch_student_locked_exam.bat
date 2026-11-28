@echo off
:: =============================================================================
:: UAI Lab Examinations - lab-PC shortcut launcher
:: Asks for the exam server address once, then runs the main kiosk launcher
:: (..\launch_exam_kiosk.bat), which prompts for Lab ID / roll number and
:: registers the security agent with the exam entry password.
:: =============================================================================
title UAI Lab Examinations - Workstation Launcher
set "SERVER_ADDR="
if not "%~1"=="" (
    set "SERVER_ADDR=%~1"
) else (
    set /p "SERVER_ADDR=Exam server URL [http://localhost:8080]: "
)
if "%SERVER_ADDR%"=="" set "SERVER_ADDR=http://localhost:8080"
if "%SERVER_ADDR:~-1%"=="/" set "SERVER_ADDR=%SERVER_ADDR:~0,-1%"
if "%SERVER_ADDR:~-1%"=="\" set "SERVER_ADDR=%SERVER_ADDR:~0,-1%"
if exist "%~dp0..\launch_exam_kiosk.bat" (
    call "%~dp0..\launch_exam_kiosk.bat" "%SERVER_ADDR%"
) else (
    echo Downloading launcher from %SERVER_ADDR% ...
    curl -s -f "%SERVER_ADDR%/api/kiosk/launcher.bat" -o "%TEMP%\UAI_Exam_Kiosk.bat"
    if errorlevel 1 (
        echo [ERROR] Failed to download launcher from %SERVER_ADDR%.
        echo Please ensure the exam server is running and accessible.
        pause
        exit /b 1
    )
    call "%TEMP%\UAI_Exam_Kiosk.bat" "%SERVER_ADDR%"
)
