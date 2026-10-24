@echo off
setlocal EnableExtensions EnableDelayedExpansion
title UAI Lab Examinations - Secure Kiosk Launcher
color 0b

:: =============================================================================
:: UAI LAB EXAMINATIONS - SECURE STUDENT KIOSK LAUNCHER (v7)
:: -----------------------------------------------------------------------------
:: Downloaded from the exam server (values below are filled in automatically),
:: or run the generic copy and answer the prompts.
::   1. requests Administrator rights
::   2. closes prohibited applications
::   3. disables browser DevTools via policy for the duration of the exam
::   4. starts the OS security agent (keyboard hook, process watchdog, heartbeats)
::   5. opens Chrome/Edge in an isolated, full-screen kiosk profile and
::      re-opens it automatically if it is closed before the exam is submitted
::   6. restores every setting when the exam is finished
:: =============================================================================

set "SERVER_URL=__SERVER_URL__"
set "LAB_ID=__LAB_ID__"
set "ROLL=__ROLL__"
set "SLOT_ID=__SLOT_ID__"
set "AGENT_KEY=__AGENT_KEY__"

if "%SERVER_URL:~0,2%"=="__" set "SERVER_URL=http://localhost:8000/"
if "%LAB_ID:~0,2%"=="__" set "LAB_ID="
if "%ROLL:~0,2%"=="__" set "ROLL="
if "%SLOT_ID:~0,2%"=="__" set "SLOT_ID="
if "%AGENT_KEY:~0,2%"=="__" set "AGENT_KEY="
if not "%~1"=="" set "SERVER_URL=%~1"
if not "%SERVER_URL:~-1%"=="/" set "SERVER_URL=%SERVER_URL%/"

:: ---- 1. Administrator elevation ------------------------------------------------
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [ELEVATION] Administrator rights are required to lock this workstation...
    set "BATCH_PATH=%~f0"
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath $env:BATCH_PATH -ArgumentList $env:SERVER_URL -Verb RunAs"
    exit /b
)
cd /d "%~dp0"
cls
echo ===============================================================================
echo     UNIVERSAL AI UNIVERSITY - UAI LAB EXAMINATIONS - SECURE KIOSK
echo ===============================================================================
echo   Server : %SERVER_URL%
if defined ROLL echo   Candidate : %ROLL%   Exam : %LAB_ID%
echo.

set "STATE_DIR=%ProgramData%\UAIExam"
set "PROFILE_DIR=%STATE_DIR%\kiosk_profile"
if not exist "%STATE_DIR%" mkdir "%STATE_DIR%" >nul 2>&1

:: ---- 2. Security agent: single .exe if the server has one, otherwise Python + script --------
set "AGENT_CMD="
rem Trust the exam server's HTTPS certificate if the administrator supplied server_ca.crt next to this file.
if exist "%~dp0server_ca.crt" certutil -addstore -f Root "%~dp0server_ca.crt" >nul 2>&1
echo [SETUP] Downloading the latest security agent from the exam server...
del /q "%STATE_DIR%\uai_proctor_agent.exe" >nul 2>&1
curl -s -f "%SERVER_URL%api/kiosk/uai_proctor_agent.exe" -o "%STATE_DIR%\uai_proctor_agent.exe"
if exist "%STATE_DIR%\uai_proctor_agent.exe" for %%F in ("%STATE_DIR%\uai_proctor_agent.exe") do if %%~zF gtr 1000000 set "AGENT_CMD="%STATE_DIR%\uai_proctor_agent.exe""
if defined AGENT_CMD goto :agent_ready

set "PY="
where python >nul 2>&1 && set "PY=python"
if not defined PY ( where py >nul 2>&1 && set "PY=py -3" )
if not defined PY (
    echo [ERROR] The agent .exe is not on the server and Python 3 is not installed. Ask the lab administrator.
    pause
    exit /b 1
)
curl -s -f "%SERVER_URL%api/kiosk/proctor_agent.py" -o "%STATE_DIR%\proctor_agent.py"
if not exist "%STATE_DIR%\proctor_agent.py" (
    if exist "%~dp0client_agent\proctor_agent.py" copy /y "%~dp0client_agent\proctor_agent.py" "%STATE_DIR%\proctor_agent.py" >nul
)
if not exist "%STATE_DIR%\proctor_agent.py" (
    echo [ERROR] Could not obtain proctor_agent.py. Check the server URL / network.
    pause
    exit /b 1
)
set "AGENT_CMD=%PY% "%STATE_DIR%\proctor_agent.py""
:agent_ready

if not defined ROLL (
    set /p "LAB_ID=Exam Lab ID (e.g. UAIEXAM-2026-CS101): "
    set /p "ROLL=Your Roll Number: "
)
del /q "%STATE_DIR%\finished_%ROLL%.flag" >nul 2>&1

:: ---- 3. Close prohibited applications --------------------------------------------------
echo [SECURITY] Closing prohibited applications and other browser windows...
for %%P in (chrome.exe msedge.exe firefox.exe brave.exe opera.exe vivaldi.exe discord.exe telegram.exe whatsapp.exe slack.exe teams.exe ms-teams.exe zoom.exe anydesk.exe teamviewer.exe rustdesk.exe obs64.exe code.exe cursor.exe windsurf.exe chatgpt.exe claude.exe notepad++.exe pycharm64.exe idea64.exe taskmgr.exe cluely.exe ollama.exe lmstudio.exe copilot.exe gemini.exe perplexity.exe comet.exe snippingtool.exe obs64.exe sharex.exe mstsc.exe todesk.exe wsl.exe vmware.exe virtualbox.exe) do (
    taskkill /F /IM %%P >nul 2>&1
)

:: ---- 4. Browser lockdown policies (removed again at the end) --------------------------
reg add "HKLM\SOFTWARE\Policies\Google\Chrome" /v DeveloperToolsAvailability /t REG_DWORD /d 2 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Policies\Google\Chrome" /v PrintingEnabled /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Policies\Google\Chrome" /v BrowserGuestModeEnabled /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v DeveloperToolsAvailability /t REG_DWORD /d 2 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v PrintingEnabled /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Policies\Google\Chrome" /v IncognitoModeAvailability /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Policies\Google\Chrome" /v GenAiDefaultSettings /t REG_DWORD /d 2 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Policies\Google\Chrome" /v GeminiSettings /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Policies\Google\Chrome" /v AIModeSettings /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Policies\Google\Chrome" /v SearchSuggestEnabled /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v InPrivateModeAvailability /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v HubsSidebarEnabled /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v CopilotPageContext /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v SearchSuggestEnabled /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /t REG_DWORD /d 1 /f >nul 2>&1

:: ---- 5. Start agent ------------------------------------------------------------------------
echo [AGENT] Starting the OS security agent...
if defined AGENT_KEY (
    start "UAI Exam Security Agent" /min %AGENT_CMD% --server "%SERVER_URL%" --roll "%ROLL%" --slot "%SLOT_ID%" --key "%AGENT_KEY%" --state-dir "%STATE_DIR%"
) else (
    start "UAI Exam Security Agent" %AGENT_CMD% --server "%SERVER_URL%" --roll "%ROLL%" --lab "%LAB_ID%" --state-dir "%STATE_DIR%"
    echo [AGENT] Complete the registration in the agent window, then press any key here.
    pause >nul
)
timeout /t 2 >nul

:: ---- 6. Locate browser -------------------------------------------------------------------
set "BROWSER="
for %%B in ("%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" "%LocalAppData%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe") do (
    if not defined BROWSER if exist %%B set "BROWSER=%%~B"
)
if not defined BROWSER (
    echo [ERROR] Google Chrome or Microsoft Edge is required.
    goto :cleanup
)
set "KIOSK_URL=%SERVER_URL%?kiosk=1&lab=%LAB_ID%&roll=%ROLL%"
set /a LAUNCHES=0

:launch
set /a LAUNCHES+=1
rem Wipe the isolated profile only before the FIRST launch; relaunches keep the draft backup and session.
if !LAUNCHES! equ 1 if exist "%PROFILE_DIR%" rmdir /s /q "%PROFILE_DIR%" >nul 2>&1
echo [KIOSK] Opening the exam in locked full-screen mode (launch !LAUNCHES!)...
start "" /wait "%BROWSER%" --kiosk --user-data-dir="%PROFILE_DIR%" --no-first-run --no-default-browser-check --disable-extensions --disable-sync --disable-translate --disable-features=Translate,OverscrollHistoryNavigation,TouchpadOverscrollHistoryNavigation --overscroll-history-navigation=0 --disable-pinch --disable-session-crashed-bubble --disable-background-networking "%KIOSK_URL%"
if exist "%STATE_DIR%\finished_%ROLL%.flag" goto :cleanup
echo [KIOSK] The exam window was closed before submission - reopening (this is logged).
timeout /t 2 >nul
goto :launch

:cleanup
echo.
echo [RESTORE] Exam finished - restoring workstation settings...
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /v DeveloperToolsAvailability /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /v PrintingEnabled /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /v BrowserGuestModeEnabled /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v DeveloperToolsAvailability /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v PrintingEnabled /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /v IncognitoModeAvailability /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /v GenAiDefaultSettings /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /v GeminiSettings /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /v AIModeSettings /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /v SearchSuggestEnabled /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v InPrivateModeAvailability /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v HubsSidebarEnabled /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v CopilotPageContext /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v SearchSuggestEnabled /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f >nul 2>&1
taskkill /F /FI "WINDOWTITLE eq UAI Exam Security Agent*" >nul 2>&1
if exist "%PROFILE_DIR%" rmdir /s /q "%PROFILE_DIR%" >nul 2>&1
del /q "%STATE_DIR%\finished_%ROLL%.flag" >nul 2>&1
echo [DONE] Workstation released. You may leave the examination hall.
timeout /t 8
endlocal
