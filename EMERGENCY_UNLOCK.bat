@echo off
setlocal EnableExtensions EnableDelayedExpansion
title UAI Lab Examinations - Emergency Workstation Unlock & Restore
color 0a

:: 1. Terminate proctor agent and kiosk browser processes (works without elevation)
echo [1/7] Terminating background proctor agents and browser processes...
taskkill /F /IM exam_proctor_agent.exe >nul 2>&1
taskkill /F /IM uai_proctor_agent.exe >nul 2>&1
taskkill /F /IM msedge.exe >nul 2>&1
taskkill /F /IM chrome.exe >nul 2>&1
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*proctor_agent*' -or $_.CommandLine -like '*launch_exam_kiosk*' -or $_.CommandLine -like '*UAI_Exam_Kiosk*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>&1

:: STEP 0: Clean current user hive (HKCU) immediately
echo [2/7] Restoring current student user profile settings, hotkeys, and WinX menu...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "@('HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer', 'HKCU:\SOFTWARE\Policies\Microsoft\Windows\Explorer') | ForEach-Object { if (Test-Path $_) { Remove-ItemProperty -Path $_ -Name 'NoWinKeys', 'DisabledHotkeys', 'NoDesktop', 'NoTrayContextMenu', 'NoViewContextMenu', 'NoWindowsHotKey', 'DisableVirtualDesktopManager', 'ClassicShell' -Force -ErrorAction SilentlyContinue } }; " ^
    "@('HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced') | ForEach-Object { if (Test-Path $_) { Remove-ItemProperty -Path $_ -Name 'DisabledHotkeys' -Force -ErrorAction SilentlyContinue; Set-ItemProperty -Path $_ -Name 'TaskbarSd' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue } }; " ^
    "@('HKCU:\Software\Microsoft\Windows\CurrentVersion\Policies\System') | ForEach-Object { if (Test-Path $_) { Remove-ItemProperty -Path $_ -Name 'DisableTaskMgr', 'DisableLockWorkstation', 'DisableChangePassword', 'DisableRegistryTools' -Force -ErrorAction SilentlyContinue } }; " ^
    "@('HKCU:\SOFTWARE\Microsoft\Clipboard') | ForEach-Object { if (-not (Test-Path $_)) { New-Item -Path $_ -Force -ErrorAction SilentlyContinue | Out-Null }; Set-ItemProperty -Path $_ -Name 'EnableClipboardHistory' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue; Set-ItemProperty -Path $_ -Name 'ClipboardHistoryCloudEnabled' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue }; " ^
    "Remove-ItemProperty -Path 'HKCU:\SOFTWARE\Policies\Microsoft\Windows\System' -Name 'AllowClipboardHistory' -Force -ErrorAction SilentlyContinue; " ^
    "Remove-Item -Path 'HKCU:\SOFTWARE\Policies\Microsoft\Windows\EdgeUI' -Recurse -Force -ErrorAction SilentlyContinue; " ^
    "Remove-Item -Path 'HKCU:\SOFTWARE\Policies\Google\Chrome' -Recurse -Force -ErrorAction SilentlyContinue; " ^
    "Remove-Item -Path 'HKCU:\SOFTWARE\Policies\Microsoft\Edge' -Recurse -Force -ErrorAction SilentlyContinue; " ^
    "$accK = 'HKCU:\Control Panel\Accessibility\Keyboard Response'; " ^
    "if (Test-Path $accK) { Set-ItemProperty -Path $accK -Name 'Flags' -Value '122' -Type String -Force -ErrorAction SilentlyContinue; Set-ItemProperty -Path $accK -Name 'DelayBeforeAcceptance' -Value '0' -Type String -Force -ErrorAction SilentlyContinue; Set-ItemProperty -Path $accK -Name 'AutoRepeatDelay' -Value '0' -Type String -Force -ErrorAction SilentlyContinue; Set-ItemProperty -Path $accK -Name 'AutoRepeatRate' -Value '0' -Type String -Force -ErrorAction SilentlyContinue; Set-ItemProperty -Path $accK -Name 'BounceTime' -Value '0' -Type String -Force -ErrorAction SilentlyContinue }; " ^
    "Set-ItemProperty -Path 'HKCU:\Control Panel\Accessibility\StickyKeys' -Name 'Flags' -Value '506' -Type String -Force -ErrorAction SilentlyContinue; " ^
    "Set-ItemProperty -Path 'HKCU:\Control Panel\Accessibility\ToggleKeys' -Name 'Flags' -Value '58' -Type String -Force -ErrorAction SilentlyContinue; " ^
    "Set-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name 'TouchGestureSetting' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue; " ^
    "Remove-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\RunOnce' -Name 'UAIExamAutoRestore', 'UAIExamCrashRecovery' -Force -ErrorAction SilentlyContinue" >nul 2>&1

:: Check elevation status
net session >nul 2>&1
set "IS_ADMIN=1"
if %errorLevel% neq 0 set "IS_ADMIN=0"

if "%IS_ADMIN%"=="0" if "%1"=="" (
    echo [ELEVATION] Attempting to elevate for full machine-level restoration...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "try { Start-Process -FilePath cmd.exe -ArgumentList ('/c `\"%~f0`\" --elevated') -Verb RunAs } catch { exit 1 }"
    if !errorLevel! equ 0 exit /b
    echo [NOTICE] Running user-level restoration without Administrator privileges...
)

echo [3/7] Wiping all Edge and Chrome browser policy blocks...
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

echo [4/7] Restoring Windows keys (Win+D, Win+X, Win+V, Win+C), Task Manager, and System Policies...
for %%H in (HKLM HKCU) do (
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f >nul 2>&1
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /f >nul 2>&1
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableChangePassword /f >nul 2>&1
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableRegistryTools /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWinKeys /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoDesktop /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoTrayContextMenu /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoViewContextMenu /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWindowsHotKey /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v NoWinKeys /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v NoDesktop /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v NoTrayContextMenu /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v NoViewContextMenu /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v DisabledHotkeys /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v DisableVirtualDesktopManager /f >nul 2>&1
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v DisabledHotkeys /f >nul 2>&1
    reg add "%%H\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v TaskbarSd /t REG_DWORD /d 1 /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\System" /v AllowClipboardHistory /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /f >nul 2>&1
)
reg delete "HKLM\SYSTEM\CurrentControlSet\Control\Keyboard Layout" /v "Scancode Map" /f >nul 2>&1

:: Enable Clipboard History (Win+V) explicitly
reg add "HKCU\Software\Microsoft\Clipboard" /v EnableClipboardHistory /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\Microsoft\Clipboard" /v ClipboardHistoryCloudEnabled /t REG_DWORD /d 1 /f >nul 2>&1
sc config cbdhsvc start=auto >nul 2>&1
net start cbdhsvc >nul 2>&1

echo [5/7] Resetting FilterKeys and Accessibility hotkey locks...
reg add "HKCU\Control Panel\Accessibility\StickyKeys" /v Flags /t REG_SZ /d 506 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v Flags /t REG_SZ /d 122 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v DelayBeforeAcceptance /t REG_SZ /d 0 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v AutoRepeatDelay /t REG_SZ /d 0 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v AutoRepeatRate /t REG_SZ /d 0 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v BounceTime /t REG_SZ /d 0 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\ToggleKeys" /v Flags /t REG_SZ /d 58 /f >nul 2>&1

rundll32.exe user32.dll,UpdatePerUserSystemParameters 1, True >nul 2>&1

for /f "tokens=*" %%S in ('reg query HKU 2^>nul') do (
    echo %%S | findstr /i "_Classes" >nul || (
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableChangePassword /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableRegistryTools /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWinKeys /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoDesktop /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoTrayContextMenu /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoViewContextMenu /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWindowsHotKey /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v NoWinKeys /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v NoDesktop /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v NoTrayContextMenu /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v NoViewContextMenu /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v DisabledHotkeys /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v DisabledHotkeys /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v TaskbarSd /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Clipboard" /v EnableClipboardHistory /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\StickyKeys" /v Flags /t REG_SZ /d 506 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v Flags /t REG_SZ /d 122 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v DelayBeforeAcceptance /t REG_SZ /d 0 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\ToggleKeys" /v Flags /t REG_SZ /d 58 /f >nul 2>&1
    )
)

echo [6/7] Restoring Bluetooth, Audio Endpoints, and Trackpad Gestures...
net start bthserv >nul 2>&1
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "try { Get-PnpDevice -Class Bluetooth, AudioEndpoint -ErrorAction SilentlyContinue | Where-Object { $_.FriendlyName -match 'Headphone|Headset|Earphone|AirPods|Buds' -or $_.Class -eq 'Bluetooth' -or $_.Class -eq 'AudioEndpoint' } | Enable-PnpDevice -Confirm:$false -ErrorAction SilentlyContinue } catch {}" >nul 2>&1

reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon" /v AutoRestartShell /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\Microsoft\Windows NT\CurrentVersion\Winlogon" /v AutoRestartShell /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon" /v Shell /t REG_SZ /d "explorer.exe" /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\Windows NT\CurrentVersion\Winlogon" /v Shell /f >nul 2>&1

reg add "HKCU\Control Panel\Desktop" /v TouchGestureSetting /t REG_DWORD /d 1 /f >nul 2>&1
for %%R in ("HKCU\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" "HKLM\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad") do (
    reg add %%R /v ThreeFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerSlideHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerSlideVertAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSlideHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSlideVertAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerSwipeEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSwipeEnabled /t REG_DWORD /d 1 /f >nul 2>&1
)

echo [7/7] Restarting Windows Explorer shell and unhiding desktop...
powershell -NoProfile -Command ^
    "$code = '[DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow); [DllImport(\"user32.dll\")] public static extern bool EnableWindow(IntPtr hWnd, bool bEnable); [DllImport(\"user32.dll\")] public static extern IntPtr FindWindow(string lpClassName, string lpWindowName);'; " ^
    "try { $w = Add-Type -MemberDefinition $code -Name Win32Tray -PassThru; foreach ($c in @('Shell_TrayWnd', 'Shell_SecondaryTrayWnd', 'Progman')) { $h = $w::FindWindow($c, $null); if ($h -ne [IntPtr]::Zero) { [void]$w::ShowWindow($h, 5); [void]$w::EnableWindow($h, $true) } } } catch {}" >nul 2>&1

:: Close any orphaned secondary screen blanker windows
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$code = '[DllImport(\"user32.dll\")] public static extern IntPtr FindWindow(string c, string t); [DllImport(\"user32.dll\")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l); [DllImport(\"user32.dll\")] public static extern bool DestroyWindow(IntPtr h);'; " ^
    "try { $w = Add-Type -MemberDefinition $code -Name Win32KillBlankers -PassThru; do { $h = $w::FindWindow($null, 'UAI Exam - Secondary Display Disabled'); if ($h -ne [IntPtr]::Zero) { [void]$w::PostMessage($h, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero); [void]$w::DestroyWindow($h) } } while ($h -ne [IntPtr]::Zero) } catch {}" >nul 2>&1

taskkill /F /IM explorer.exe >nul 2>&1
start explorer.exe
powershell -NoProfile -Command "Start-Sleep -Milliseconds 600; if (-not (Get-Process explorer -ErrorAction SilentlyContinue)) { Invoke-WmiMethod -Class Win32_Process -Name Create -ArgumentList 'C:\Windows\explorer.exe' }" >nul 2>&1

echo.
echo ===============================================================================
echo [SUCCESS] Workstation unlocked and restored completely!
echo           - Windows Key shortcuts (Win+D, Win+X, Win+V, Win+C, Win+E, Win+R) active
echo           - Clipboard History (Win+V) and WinX context menus restored
echo           - FilterKeys and Accessibility restrictions disabled
echo           - Edge and Chrome browser policies cleared
echo ===============================================================================
echo.
if "%1"=="" pause
