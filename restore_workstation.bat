@echo off
setlocal EnableExtensions
title UAI Lab Examinations - Restore Workstation
color 0e

:: =============================================================================
:: UAI LAB EXAMINATIONS - WORKSTATION RESTORE (Manual Rollback & Recovery)
:: -----------------------------------------------------------------------------
:: Enterprise Workstation Emergency Recovery Utility
:: Reverses all registry, policy, and process restrictions applied by the kiosk.
:: =============================================================================

net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [ELEVATION] Administrator rights are required to restore this workstation...
    set "ELEV_BATCH=%~f0"
    set "ELEV_ARGS=%*"
    powershell -NoProfile -ExecutionPolicy Bypass -Command ^
        "try { $p = $env:ELEV_BATCH; $a = $env:ELEV_ARGS; if ($a) { Start-Process -FilePath cmd.exe -ArgumentList ('/c `\"' + $p + '`\" ' + $a) -Verb RunAs } else { Start-Process -FilePath cmd.exe -ArgumentList ('/c `\"' + $p + '`\"') -Verb RunAs } } catch { exit 1 }"
    exit /b
)
cd /d "%~dp0"

echo ===============================================================================
echo     UAI LAB EXAMINATIONS - WORKSTATION RESTORATION & UNLOCK
echo ===============================================================================
echo.

if not defined ProgramData set "ProgramData=%SystemDrive%\ProgramData"
set "STATE_DIR=%ProgramData%\UAIExam"
set "PROFILE_DIR=%STATE_DIR%\kiosk_profile"

echo [1/6] Stopping security agent and orphaned kiosk launchers...
taskkill /F /IM uai_proctor_agent.exe >nul 2>&1
powershell -NoProfile -Command ^
    "Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and ($_.CommandLine -like '*proctor_agent.py*' -or $_.CommandLine -like '*launch_exam_kiosk*' -or $_.CommandLine -like '*UAI_Exam_Kiosk*' -or $_.MainWindowTitle -like '*UAI Lab Examinations*') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>&1

echo [2/6] Closing active kiosk browser sessions...
powershell -NoProfile -Command ^
    "$p = [regex]::Escape($env:PROFILE_DIR); " ^
    "Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and ($_.CommandLine -match $p -or $_.CommandLine -like '*UAIExam\kiosk_profile*') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>&1

echo [3/6] Removing Chrome and Microsoft Edge exam policies...
for %%V in (DeveloperToolsAvailability PrintingEnabled BrowserGuestModeEnabled IncognitoModeAvailability GenAiDefaultSettings GeminiSettings AIModeSettings SearchSuggestEnabled) do (
    reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /v %%V /f >nul 2>&1
    reg delete "HKCU\SOFTWARE\Policies\Google\Chrome" /v %%V /f >nul 2>&1
)
for %%V in (DeveloperToolsAvailability PrintingEnabled BrowserGuestModeEnabled InPrivateModeAvailability HubsSidebarEnabled CopilotPageContext SearchSuggestEnabled) do (
    reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v %%V /f >nul 2>&1
    reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge" /v %%V /f >nul 2>&1
)

echo [4/6] Re-enabling Task Manager, Workstation Lock, and Windows Keys...
reg delete "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f >nul 2>&1
reg delete "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWinKeys /f >nul 2>&1

reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWinKeys /f >nul 2>&1
reg add "HKCU\Control Panel\Desktop" /v ScreenSaveActive /t REG_SZ /d 1 /f >nul 2>&1

echo [5/6] Restoring Windows Accessibility shortcut configurations...
reg add "HKCU\Control Panel\Accessibility\StickyKeys" /v Flags /t REG_SZ /d 510 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v Flags /t REG_SZ /d 126 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\ToggleKeys" /v Flags /t REG_SZ /d 62 /f >nul 2>&1

for /f "tokens=*" %%S in ('reg query HKU 2^>nul') do (
    echo %%S | findstr /i "_Classes" >nul || (
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWinKeys /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\StickyKeys" /v Flags /t REG_SZ /d 510 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v Flags /t REG_SZ /d 126 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\ToggleKeys" /v Flags /t REG_SZ /d 62 /f >nul 2>&1
    )
)

echo [6/6] Purging temporary exam cache and state files...
powershell -NoProfile -Command "Start-Sleep -Milliseconds 1200"
if exist "%PROFILE_DIR%" rmdir /s /q "%PROFILE_DIR%" >nul 2>&1
del /q "%STATE_DIR%\finished_*.flag" >nul 2>&1
del /q "%STATE_DIR%\session.txt" >nul 2>&1

echo.
echo ===============================================================================
echo [SUCCESS] Workstation restored completely.
echo           Task Manager, DevTools, Printing, Incognito/InPrivate, Lock Workstation,
echo           and Windows shortcuts have been re-enabled across all user profiles.
echo ===============================================================================
echo.
pause
endlocal
