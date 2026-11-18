@echo off
setlocal EnableExtensions EnableDelayedExpansion
title UAI Lab Examinations - Emergency Workstation Unlock & Restore
color 0a

:: 1. Administrator elevation check
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [ELEVATION] Administrator rights are required to unlock this computer...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath cmd.exe -ArgumentList ('/c `\"%~f0`\"') -Verb RunAs"
    exit /b
)

echo ===============================================================================
echo     EMERGENCY WORKSTATION RESTORATION & UNLOCK
echo ===============================================================================
echo.
echo [1/5] Terminating background proctor agents and browser processes...
taskkill /F /IM exam_proctor_agent.exe >nul 2>&1
taskkill /F /IM msedge.exe >nul 2>&1
taskkill /F /IM chrome.exe >nul 2>&1
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*proctor_agent*' -or $_.CommandLine -like '*launch_exam_kiosk*' -or $_.CommandLine -like '*UAI_Exam_Kiosk*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>&1

echo [2/5] Wiping all Edge and Chrome browser policy blocks...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "Remove-Item -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Edge' -Recurse -Force -ErrorAction SilentlyContinue; " ^
    "Remove-Item -Path 'HKCU:\SOFTWARE\Policies\Microsoft\Edge' -Recurse -Force -ErrorAction SilentlyContinue; " ^
    "Remove-Item -Path 'HKLM:\SOFTWARE\Policies\Google\Chrome' -Recurse -Force -ErrorAction SilentlyContinue; " ^
    "Remove-Item -Path 'HKCU:\SOFTWARE\Policies\Google\Chrome' -Recurse -Force -ErrorAction SilentlyContinue; " ^
    "Get-ChildItem Registry::HKEY_USERS -ErrorAction SilentlyContinue | ForEach-Object { " ^
    "    $sub = $_.Name; " ^
    "    Remove-Item -Path \"Registry::$sub\SOFTWARE\Policies\Microsoft\Edge\" -Recurse -Force -ErrorAction SilentlyContinue; " ^
    "    Remove-Item -Path \"Registry::$sub\SOFTWARE\Policies\Google\Chrome\" -Recurse -Force -ErrorAction SilentlyContinue; " ^
    "}" >nul 2>&1

reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Google\Chrome" /f >nul 2>&1

echo [3/5] Restoring Windows keys, Task Manager, Lock, and System Policies...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "Remove-ItemProperty -Path 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Policies\System' -Name DisableTaskMgr,DisableLockWorkstation,DisableChangePassword,DisableRegistryTools -Force -ErrorAction SilentlyContinue; " ^
    "Remove-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Policies\System' -Name DisableTaskMgr,DisableLockWorkstation,DisableChangePassword,DisableRegistryTools -Force -ErrorAction SilentlyContinue; " ^
    "Remove-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer' -Name NoWinKeys -Force -ErrorAction SilentlyContinue; " ^
    "Remove-ItemProperty -Path 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer' -Name NoWinKeys -Force -ErrorAction SilentlyContinue; " ^
    "Remove-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\System' -Name AllowClipboardHistory -Force -ErrorAction SilentlyContinue; " ^
    "Remove-ItemProperty -Path 'HKCU:\SOFTWARE\Policies\Microsoft\Windows\System' -Name AllowClipboardHistory -Force -ErrorAction SilentlyContinue; " ^
    "Remove-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\EdgeUI' -Name AllowEdgeSwipe -Force -ErrorAction SilentlyContinue; " ^
    "Remove-ItemProperty -Path 'HKCU:\SOFTWARE\Policies\Microsoft\Windows\EdgeUI' -Name AllowEdgeSwipe -Force -ErrorAction SilentlyContinue; " ^
    "Get-ChildItem Registry::HKEY_USERS -ErrorAction SilentlyContinue | ForEach-Object { " ^
    "    $sub = $_.Name; " ^
    "    Remove-ItemProperty -Path \"Registry::$sub\Software\Microsoft\Windows\CurrentVersion\Policies\System\" -Name DisableTaskMgr,DisableLockWorkstation,DisableChangePassword,DisableRegistryTools -Force -ErrorAction SilentlyContinue; " ^
    "    Remove-ItemProperty -Path \"Registry::$sub\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer\" -Name NoWinKeys -Force -ErrorAction SilentlyContinue; " ^
    "}" >nul 2>&1

reg delete "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f >nul 2>&1
reg delete "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /f >nul 2>&1
reg delete "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableChangePassword /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableChangePassword /f >nul 2>&1
reg delete "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableRegistryTools /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableRegistryTools /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWinKeys /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWinKeys /f >nul 2>&1

echo [4/5] Restoring firewall rules, accessibility, gestures, and cleaning state...
netsh advfirewall set allprofiles firewallpolicy blockinbound,allowoutbound >nul 2>&1
ipconfig /flushdns >nul 2>&1
if not defined ProgramData set "ProgramData=%SystemDrive%\ProgramData"
rmdir /s /q "%ProgramData%\ExamProctor" >nul 2>&1

echo [5/5] Restarting Windows Explorer shell to restore all keys immediately...
taskkill /F /IM explorer.exe >nul 2>&1
start explorer.exe

echo.
echo ===============================================================================
echo [SUCCESS] COMPUTER UNLOCKED AND RESTORED COMPLETELY!
echo - Windows Key, Task Manager, Win+R, Ctrl+Alt+Del are now active.
echo - Microsoft Edge and Chrome are unblocked (ChatGPT and all sites work).
echo ===============================================================================
echo.
pause
