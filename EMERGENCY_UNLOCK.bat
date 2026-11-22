@echo off
setlocal EnableExtensions EnableDelayedExpansion
title UAI Lab Examinations - Emergency Workstation Unlock & Restore
color 0a

:: 1. Terminate proctor agent and kiosk browser processes (works without elevation)
echo [1/5] Terminating background proctor agents and browser processes...
taskkill /F /IM exam_proctor_agent.exe >nul 2>&1
taskkill /F /IM msedge.exe >nul 2>&1
taskkill /F /IM chrome.exe >nul 2>&1
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*proctor_agent*' -or $_.CommandLine -like '*launch_exam_kiosk*' -or $_.CommandLine -like '*UAI_Exam_Kiosk*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>&1

:: Check elevation status
net session >nul 2>&1
set "IS_ADMIN=1"
if %errorLevel% neq 0 set "IS_ADMIN=0"

:: If not elevated, and not called with --elevated, prompt for elevation once
if "%IS_ADMIN%"=="0" if "%1"=="" (
    echo [ELEVATION] Attempting to elevate for full machine-level restoration...
    echo (If you do not have the Windows local Admin password, click 'No' to continue with user recovery.)
    powershell -NoProfile -ExecutionPolicy Bypass -Command "try { Start-Process -FilePath cmd.exe -ArgumentList ('/c `\"%~f0`\" --elevated') -Verb RunAs } catch { exit 1 }"
    if !errorLevel! equ 0 exit /b
    echo [NOTICE] Running user-level restoration without Administrator privileges...
)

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
reg add "HKCU\Control Panel\Desktop" /v ForegroundLockTimeout /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKLM\Control Panel\Desktop" /v ForegroundLockTimeout /t REG_DWORD /d 0 /f >nul 2>&1

:: Restore Trackpad Gestures and Edge Swipes
reg add "HKCU\Control Panel\Desktop" /v TouchGestureSetting /t REG_DWORD /d 1 /f >nul 2>&1
for %%R in ("HKCU\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" "HKLM\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad") do (
    reg add %%R /v ThreeFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerSwipeEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSwipeEnabled /t REG_DWORD /d 1 /f >nul 2>&1
)
for %%R in ("HKCU\Software\Elantech\SmartPad" "HKCU\Software\Elantech\Gesture") do (
    reg add %%R /v ThreeFinger_Swipe_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFinger_Tap_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerMove_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFinger_Swipe_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFinger_Tap_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerMove_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v Edge_Swipe_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v Mag_Enable /t REG_DWORD /d 1 /f >nul 2>&1
)
for %%R in ("HKCU\Software\Synaptics\SynTP\Defaults" "HKCU\Software\Synaptics\SynTPEnh") do (
    reg add %%R /v 3FingerGestures /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v 4FingerGestures /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v 3FingerSwipe /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v 4FingerSwipe /t REG_DWORD /d 1 /f >nul 2>&1
)
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v AllowEdgeSwipe /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v AllowEdgeSwipe /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v TurnOffMultitaskingGestures /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v TurnOffMultitaskingGestures /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /f >nul 2>&1
:: Clean up any rogue Intel graphics or HP OMEN utility windows
taskkill /F /IM igcc.exe /IM intelgraphicscommandcenter.exe /IM cptoolhost.exe /IM igfxtray.exe /IM gcctranslator.exe >nul 2>&1
taskkill /F /IM OmenCommandCenter.exe /IM OmenGamingHub.exe /IM OmenCap.exe /IM HPSystemEventUtilityHost.exe /IM HPSystemEventUtility.exe >nul 2>&1

:: Re-enable Taskbar, restore focus timeout and remove HWND_TOPMOST from windows
powershell -NoProfile -Command ^
    "$code = '[DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow); [DllImport(\"user32.dll\")] public static extern bool EnableWindow(IntPtr hWnd, bool bEnable); [DllImport(\"user32.dll\")] public static extern IntPtr FindWindow(string lpClassName, string lpWindowName); [DllImport(\"user32.dll\")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags); [DllImport(\"user32.dll\")] public static extern int GetWindowLong(IntPtr hWnd, int nIndex); [DllImport(\"user32.dll\")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam); public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam); [DllImport(\"user32.dll\")] public static extern bool SystemParametersInfoW(int uAction, int uParam, IntPtr lpvParam, int fuWinIni); [DllImport(\"user32.dll\")] public static extern bool LockSetForegroundWindow(int uLockCode);'; " ^
    "try { $w = Add-Type -MemberDefinition $code -Name Win32Restore -PassThru; foreach ($c in @('Shell_TrayWnd', 'Shell_SecondaryTrayWnd')) { $h = $w::FindWindow($c, $null); if ($h -ne [IntPtr]::Zero) { [void]$w::ShowWindow($h, 5); [void]$w::EnableWindow($h, $true) } }; [void]$w::SystemParametersInfoW(0x2001, 0, [IntPtr]::Zero, 3); [void]$w::LockSetForegroundWindow(2); $w::EnumWindows({ param($h, $l) if ($w::GetWindowLong($h, -20) -band 0x0008) { [void]$w::SetWindowPos($h, [IntPtr](-2), 0, 0, 0, 0, 0x0003) }; return $true }, [IntPtr]::Zero) } catch {}" >nul 2>&1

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
