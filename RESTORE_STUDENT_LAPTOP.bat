@echo off
setlocal EnableExtensions EnableDelayedExpansion
title UAI Exam Workstation Restoration Utility
color 0a

:: =============================================================================
:: UAI LAB EXAMINATIONS - FULL WORKSTATION RESTORATION & UNLOCK
:: -----------------------------------------------------------------------------
:: Restores:
:: 1. Windows Key combinations (Win+D, Win+X, Win+V, Win+C, Win+E, Win+R, Win+L, Alt+Tab)
:: 2. Clipboard History (Win+V) & Clipboard User Service (cbdhsvc)
:: 3. Quick Link / Start Menu Context Menu (Win+X) & WinX shortcut integrity
:: 4. Turns OFF FilterKeys, StickyKeys, and ToggleKeys that delay/block chords
:: 5. Removes all Explorer policies (NoWinKeys, DisabledHotkeys, NoDesktop, NoTrayContextMenu)
:: 6. Removes Google Chrome and Microsoft Edge URL and organization blocklists
:: 7. Restores Trackpad multi-finger gestures (3-finger & 4-finger swipes & taps)
:: 8. Restores Taskbar, Task Manager, Workstation Lock, and Registry Tools
:: 9. Re-enables Bluetooth audio devices, headphones, and PnP trackpad/mouse devices
:: 10. Flushes Windows Firewall rules and resets standard network connectivity
:: =============================================================================

set "SILENT=0"
set "RESTART_EXP=1"
set "KILL_AGENT=1"
for %%A in (%*) do (
    if /i "%%A"=="--silent" set "SILENT=1"
    if /i "%%A"=="/silent" set "SILENT=1"
    if /i "%%A"=="-s" set "SILENT=1"
    if /i "%%A"=="--restart-explorer" set "RESTART_EXP=1"
    if /i "%%A"=="/restart-explorer" set "RESTART_EXP=1"
    if /i "%%A"=="--no-restart-explorer" set "RESTART_EXP=0"
    if /i "%%A"=="--no-kill-agent" set "KILL_AGENT=0"
)

if not "%SILENT%"=="1" cls
if not "%SILENT%"=="1" echo ===============================================================================
if not "%SILENT%"=="1" echo       UAI LAB EXAMINATIONS - FULL WORKSTATION RESTORATION AND UNLOCK
if not "%SILENT%"=="1" echo ===============================================================================
if not "%SILENT%"=="1" echo.

:: STEP 1: ALWAYS RESTORE CURRENT LOGGED-IN USER HIVE (HKCU) FIRST
:: Ensures the student's personal account is 100%% restored directly in current user context
:: without requiring local administrator credentials.
if "%SILENT%"=="0" echo [1/8] Cleaning current user profile policies, hotkeys, and WinX menu...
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
    "Set-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name 'ForegroundLockTimeout' -Value 0 -Type DWord -Force -ErrorAction SilentlyContinue; " ^
    "Remove-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\RunOnce' -Name 'UAIExamAutoRestore', 'UAIExamCrashRecovery' -Force -ErrorAction SilentlyContinue" >nul 2>&1

:: Verify and restore WinX shortcuts folder if missing or corrupted
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$defWinX = 'C:\Users\Default\AppData\Local\Microsoft\Windows\WinX'; " ^
    "$userWinX = Join-Path $env:LOCALAPPDATA 'Microsoft\Windows\WinX'; " ^
    "if (Test-Path $defWinX) { if (-not (Test-Path (Join-Path $userWinX 'Group1'))) { Copy-Item -Path $defWinX -Destination (Split-Path $userWinX -Parent) -Recurse -Force -ErrorAction SilentlyContinue } }" >nul 2>&1

:: Check elevation status
net session >nul 2>&1
set "IS_ADMIN=1"
if %errorLevel% neq 0 set "IS_ADMIN=0"

if "%IS_ADMIN%"=="0" if "%SILENT%"=="0" (
    echo [ELEVATION] Requesting Administrator rights for full machine-level restoration...
    set "ELEV_SELF=%~f0"
    set "ELEV_ARGS=%*"
    powershell -NoProfile -ExecutionPolicy Bypass -Command ^
        "try { $p = $env:ELEV_SELF; $a = $env:ELEV_ARGS; Start-Process -FilePath cmd.exe -ArgumentList ('/c \"\"' + $p + '\" ' + $a + ' --elevated\"') -Verb RunAs } catch { exit 1 }"
    if !errorLevel! equ 0 exit /b
    echo [NOTICE] Running user-level restoration without Administrator privileges...
)

if not defined ProgramData set "ProgramData=%SystemDrive%\ProgramData"
set "STATE_DIR=%ProgramData%\ExamProctor"
set "PROFILE_DIR=%STATE_DIR%\kiosk_profile"

if "%SILENT%"=="0" echo [2/8] Terminating any remaining proctoring processes and browser instances...
if "%KILL_AGENT%"=="1" (
    taskkill /F /T /IM exam_proctor_agent.exe >nul 2>&1
    taskkill /F /T /IM uai_proctor_agent.exe >nul 2>&1
    powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and ($_.CommandLine -like '*proctor_agent*' -or $_.CommandLine -like '*launch_exam_kiosk*' -or $_.CommandLine -like '*UAI_Exam_Kiosk*' -or $_.Name -match 'exam_proctor' -or $_.MainWindowTitle -like '*UAI Lab Examinations*') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>&1
)

:: Close any orphaned browser instances running under the exam kiosk profile
powershell -NoProfile -Command ^
    "$p = [regex]::Escape($env:PROFILE_DIR); " ^
    "Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and ($_.CommandLine -match $p -or $_.CommandLine -like '*ExamProctor\kiosk_profile*') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>&1

if "%SILENT%"=="0" echo [3/8] Restoring Windows Taskbar and unhiding display elements...
powershell -NoProfile -Command ^
    "$code = '[DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow); [DllImport(\"user32.dll\")] public static extern bool EnableWindow(IntPtr hWnd, bool bEnable); [DllImport(\"user32.dll\")] public static extern IntPtr FindWindow(string lpClassName, string lpWindowName);'; " ^
    "try { $w = Add-Type -MemberDefinition $code -Name Win32Tray -PassThru; foreach ($c in @('Shell_TrayWnd', 'Shell_SecondaryTrayWnd', 'Progman')) { $h = $w::FindWindow($c, $null); if ($h -ne [IntPtr]::Zero) { [void]$w::ShowWindow($h, 5); [void]$w::EnableWindow($h, $true) } } } catch {}" >nul 2>&1

:: Close any orphaned secondary screen blanker windows
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$code = '[DllImport(\"user32.dll\")] public static extern IntPtr FindWindow(string c, string t); [DllImport(\"user32.dll\")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l); [DllImport(\"user32.dll\")] public static extern bool DestroyWindow(IntPtr h);'; " ^
    "try { $w = Add-Type -MemberDefinition $code -Name Win32KillBlankers -PassThru; do { $h = $w::FindWindow($null, 'UAI Exam - Secondary Display Disabled'); if ($h -ne [IntPtr]::Zero) { [void]$w::PostMessage($h, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero); [void]$w::DestroyWindow($h) } } while ($h -ne [IntPtr]::Zero) } catch {}" >nul 2>&1

if "%SILENT%"=="0" echo [4/8] Removing Google Chrome and Microsoft Edge organization block policies...
for %%V in (DeveloperToolsAvailability PrintingEnabled BrowserGuestModeEnabled IncognitoModeAvailability InPrivateModeAvailability GenAiDefaultSettings GeminiSettings AIModeSettings HelpMeWriteSettings TabOrganizerSettings CreateThemesSettings AutofillPredictionImprovements LensOverlaySettings SearchSuggestEnabled DefaultSearchProviderEnabled TranslateEnabled PasswordManagerEnabled AutofillAddressEnabled AutofillCreditCardEnabled HardwareAccelerationModeEnabled DefaultPopupsSetting DefaultClipboardSetting BookmarkBarEnabled EditBookmarksEnabled PromptForDownloadLocation DefaultWebBluetoothGuardSetting DefaultWebUsbGuardSetting ScreenCaptureAllowed TaskManagerEndProcessEnabled SmartScreenEnabled PreventSmartScreenPrompt HubsSidebarEnabled CopilotPageContext EdgeCopilotEnabled EdgeEntraCopilotPageContext ShowAIPromoBadge SearchContextEnabled WebWidgetAllowed DiscoverPageContextEnabled ComposeInlineEnabled) do (
    reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /v %%V /f >nul 2>&1
    reg delete "HKCU\SOFTWARE\Policies\Google\Chrome" /v %%V /f >nul 2>&1
    reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v %%V /f >nul 2>&1
    reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge" /v %%V /f >nul 2>&1
)
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome\ExtensionInstallBlocklist" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome\URLBlocklist" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome\URLAllowlist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Google\Chrome\ExtensionInstallBlocklist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Google\Chrome\URLBlocklist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Google\Chrome\URLAllowlist" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge\ExtensionInstallBlocklist" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge\URLBlocklist" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge\URLAllowlist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge\ExtensionInstallBlocklist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge\URLBlocklist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge\URLAllowlist" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Google\Chrome" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge" /f >nul 2>&1

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "Get-ChildItem Registry::HKEY_USERS -ErrorAction SilentlyContinue | ForEach-Object { " ^
    "    $sub = $_.Name; " ^
    "    Remove-Item -Path \"Registry::$sub\SOFTWARE\Policies\Microsoft\Edge\" -Recurse -Force -ErrorAction SilentlyContinue; " ^
    "    Remove-Item -Path \"Registry::$sub\SOFTWARE\Policies\Google\Chrome\" -Recurse -Force -ErrorAction SilentlyContinue; " ^
    "}" >nul 2>&1

if "%SILENT%"=="0" echo [5/8] Re-enabling Win+D, Win+X, Win+V, Win+C, Task Manager, and Registry Tools...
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

:: Explicit AllowClipboardHistory deletion across HKLM and HKCU
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Windows\System" /v AllowClipboardHistory /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Windows\System" /v AllowClipboardHistory /f >nul 2>&1

:: Clean up any rogue Intel graphics or HP OMEN utility windows
taskkill /F /IM igcc.exe /IM intelgraphicscommandcenter.exe /IM cptoolhost.exe /IM igfxtray.exe /IM gcctranslator.exe >nul 2>&1
taskkill /F /IM OmenCommandCenter.exe /IM OmenGamingHub.exe /IM OmenCap.exe /IM HPSystemEventUtilityHost.exe /IM HPSystemEventUtility.exe >nul 2>&1

:: Clean WOW6432Node on 64-bit Windows
reg delete "HKLM\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWinKeys /f >nul 2>&1
reg delete "HKLM\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoDesktop /f >nul 2>&1
reg delete "HKLM\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoTrayContextMenu /f >nul 2>&1
reg delete "HKLM\SOFTWARE\WOW6432Node\Policies\Microsoft\Windows\Explorer" /v NoWinKeys /f >nul 2>&1
reg delete "HKLM\SOFTWARE\WOW6432Node\Policies\Microsoft\Windows\Explorer" /v NoDesktop /f >nul 2>&1
reg delete "HKLM\SOFTWARE\WOW6432Node\Policies\Microsoft\Windows\Explorer" /v DisabledHotkeys /f >nul 2>&1

:: Enable Clipboard History (Win+V) explicitly in Registry and start Clipboard service
reg add "HKCU\Software\Microsoft\Clipboard" /v EnableClipboardHistory /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\Microsoft\Clipboard" /v ClipboardHistoryCloudEnabled /t REG_DWORD /d 1 /f >nul 2>&1
sc config cbdhsvc start= auto >nul 2>&1
net start cbdhsvc >nul 2>&1

reg delete "HKLM\SYSTEM\CurrentControlSet\Control\Keyboard Layout" /v "Scancode Map" /f >nul 2>&1

if "%SILENT%"=="0" echo [6/8] Resetting FilterKeys, Accessibility, and Multi-Finger Trackpad Gestures...
reg add "HKCU\Control Panel\Desktop" /v TouchGestureSetting /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\StickyKeys" /v Flags /t REG_SZ /d 506 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v Flags /t REG_SZ /d 122 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v DelayBeforeAcceptance /t REG_SZ /d 0 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v AutoRepeatDelay /t REG_SZ /d 0 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v AutoRepeatRate /t REG_SZ /d 0 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v BounceTime /t REG_SZ /d 0 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\ToggleKeys" /v Flags /t REG_SZ /d 58 /f >nul 2>&1

rundll32.exe user32.dll,UpdatePerUserSystemParameters 1, True >nul 2>&1

:: Multi-finger Trackpad Gestures (PrecisionTouchPad, ELAN, Synaptics, ALPS, ASUS)
for %%R in ("HKCU\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" "HKLM\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad") do (
    reg add %%R /v ThreeFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerSwipeEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSwipeEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerSlideHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerSlideVertAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerUpAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerDownAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerTapAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSlideHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSlideVertAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerUpAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerDownAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerTapAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v EnableEdgy /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v AllowEdgeSwipe /t REG_DWORD /d 1 /f >nul 2>&1
)
for %%R in ("HKCU\Software\Elantech\SmartPad" "HKCU\Software\Elantech\Gesture" "HKLM\Software\Elantech\SmartPad" "HKLM\Software\Elantech\Gesture") do (
    reg add %%R /v ThreeFinger_Swipe_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFinger_Tap_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerMove_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFinger_Swipe_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFinger_Tap_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerMove_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v Edge_Swipe_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v Mag_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v SwitchWindow_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ShowDesktop_Enable /t REG_DWORD /d 1 /f >nul 2>&1
)
for %%R in ("HKCU\Software\Synaptics\SynTP\Defaults" "HKCU\Software\Synaptics\SynTPEnh" "HKLM\Software\Synaptics\SynTP\Defaults" "HKLM\Software\Synaptics\SynTPEnh") do (
    reg add %%R /v 3FingerGestures /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v 4FingerGestures /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v 3FingerSwipe /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v 4FingerSwipe /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v MultiFingerGestures /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerAction /t REG_DWORD /d 1 /f >nul 2>&1
)

:: Re-enable any disabled PnP trackpad, mouse, audio endpoint or Bluetooth device
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "try { Get-PnpDevice -Class Mouse, HIDClass -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Disabled' } | Enable-PnpDevice -Confirm:$false -ErrorAction SilentlyContinue; Get-PnpDevice -Class Bluetooth, AudioEndpoint -ErrorAction SilentlyContinue | Where-Object { $_.FriendlyName -match 'Headphone|Headset|Earphone|AirPods|Buds' -or $_.Class -eq 'Bluetooth' -or $_.Class -eq 'AudioEndpoint' } | Enable-PnpDevice -Confirm:$false -ErrorAction SilentlyContinue } catch {}" >nul 2>&1

if "%SILENT%"=="0" echo [7/8] Purging HKEY_USERS overrides across all user accounts...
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
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v DisableVirtualDesktopManager /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v DisabledHotkeys /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v TaskbarSd /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Clipboard" /v EnableClipboardHistory /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Clipboard" /v ClipboardHistoryCloudEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Google\Chrome" /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Edge" /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Windows\System" /v AllowClipboardHistory /f >nul 2>&1
        reg add "%%S\Control Panel\Desktop" /v TouchGestureSetting /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\StickyKeys" /v Flags /t REG_SZ /d 506 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v Flags /t REG_SZ /d 122 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v DelayBeforeAcceptance /t REG_SZ /d 0 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v AutoRepeatDelay /t REG_SZ /d 0 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v AutoRepeatRate /t REG_SZ /d 0 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v BounceTime /t REG_SZ /d 0 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\ToggleKeys" /v Flags /t REG_SZ /d 58 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v ThreeFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v FourFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v ThreeFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v FourFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v ThreeFingerSlideHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v ThreeFingerSlideVertAction /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v FourFingerSlideHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v FourFingerSlideVertAction /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v AllowEdgeSwipe /t REG_DWORD /d 1 /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\RunOnce" /v UAIExamAutoRestore /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\RunOnce" /v UAIExamCrashRecovery /f >nul 2>&1
    )
)

if "%SILENT%"=="0" echo [8/8] Resetting Windows Firewall, Bluetooth, and Restarting Explorer...
netsh advfirewall firewall delete rule name="UAI Exam - HTTP (Port 8080)" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTP (Port 8000)" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTP (Port 80)" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTP (Custom)" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTP Outbound" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTPS Outbound" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTPS Redirect" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - Dev Port Outbound" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - Dev Port" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - WebSocket" >nul 2>&1
powershell -NoProfile -Command ^
    "Get-NetFirewallRule -DisplayName '*UAI Exam*' -ErrorAction SilentlyContinue | Remove-NetFirewallRule -ErrorAction SilentlyContinue; " ^
    "Get-NetFirewallRule -DisplayName '*sandbox*block*' -ErrorAction SilentlyContinue | Remove-NetFirewallRule -ErrorAction SilentlyContinue; " ^
    "try { Get-NetAdapter -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Disabled' } | Enable-NetAdapter -Confirm:$false -ErrorAction SilentlyContinue } catch {}" >nul 2>&1
netsh advfirewall set allprofiles firewallpolicy blockinbound,allowoutbound >nul 2>&1
ipconfig /flushdns >nul 2>&1

net start bthserv >nul 2>&1

:: Restore Windows Shell auto-restart policy & verify Shell in Winlogon
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon" /v AutoRestartShell /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\Microsoft\Windows NT\CurrentVersion\Winlogon" /v AutoRestartShell /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon" /v Shell /t REG_SZ /d "explorer.exe" /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\Windows NT\CurrentVersion\Winlogon" /v Shell /f >nul 2>&1

if exist "%ProgramData%\ExamProctor\orig_accessibility.reg" reg import "%ProgramData%\ExamProctor\orig_accessibility.reg" >nul 2>&1
if exist "%ProgramData%\ExamProctor\orig_touchpad.reg" reg import "%ProgramData%\ExamProctor\orig_touchpad.reg" >nul 2>&1
set "DEFER_PURGE_STATEDIR=0"
if "%KILL_AGENT%"=="1" if exist "%ProgramData%\ExamProctor" (
    echo "%~dp0" | findstr /i "ExamProctor" >nul
    if errorlevel 1 (
        rmdir /s /q "%ProgramData%\ExamProctor" >nul 2>&1
    ) else (
        set "DEFER_PURGE_STATEDIR=1"
    )
)

:: Purge student temp files & self-destruct unpacked agent files outside development repository
if "%KILL_AGENT%"=="1" if not exist "%~dp0tests" if not exist "%~dp0.git" if not exist "%~dp0backend" if not exist "%~dp0client_agent" (
    del /f /q "%~dp0exam_proctor_agent.exe" >nul 2>&1
    del /f /q "%~dp0proctor_agent.py" >nul 2>&1
    del /f /q "%~dp0server_ca.crt" >nul 2>&1
    del /f /q "%~dp0README_INSTRUCTIONS.txt" >nul 2>&1
    if exist "%USERPROFILE%\Downloads\UAI_Exam_Kiosk*.zip" del /f /q "%USERPROFILE%\Downloads\UAI_Exam_Kiosk*.zip" >nul 2>&1
    if exist "%USERPROFILE%\Desktop\UAI_Exam_Kiosk*.zip" del /f /q "%USERPROFILE%\Desktop\UAI_Exam_Kiosk*.zip" >nul 2>&1
)

:: Refresh per-user shell parameters and broadcast WM_SETTINGCHANGE
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$code = '[DllImport(\"user32.dll\")] public static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint Msg, IntPtr wParam, string lParam, uint fuFlags, uint uTimeout, out IntPtr lpdwResult); [DllImport(\"user32.dll\")] public static extern bool SystemParametersInfoW(int uAction, int uParam, IntPtr lpvParam, int fuWinIni);'; " ^
    "try { $w = Add-Type -MemberDefinition $code -Name Win32Refresh -PassThru; [void]$w::SystemParametersInfoW(0x0057, 0, [IntPtr]::Zero, 3); $res = [IntPtr]::Zero; foreach ($p in @('Policy', 'Environment', 'PrecisionTouchPad', 'TouchGestureSetting', 'Keyboard', '')) { [void]$w::SendMessageTimeout([IntPtr]0xffff, 0x001a, [IntPtr]::Zero, $p, 2, 500, [ref]$res) } } catch {}" >nul 2>&1

:: Restart Explorer cleanly if requested (default: enabled)
if "!RESTART_EXP!"=="1" taskkill /F /IM explorer.exe >nul 2>&1
if "!RESTART_EXP!"=="1" start explorer.exe
if "!RESTART_EXP!"=="1" powershell -NoProfile -Command "Start-Sleep -Milliseconds 600; if (-not (Get-Process explorer -ErrorAction SilentlyContinue)) { Invoke-WmiMethod -Class Win32_Process -Name Create -ArgumentList 'C:\Windows\explorer.exe' }" >nul 2>&1
if "!DEFER_PURGE_STATEDIR!"=="1" start "" /b cmd.exe /c "ping -n 2 127.0.0.1 >nul & rmdir /s /q "%ProgramData%\ExamProctor" >nul 2>&1"

if "%SILENT%"=="1" exit /b 0

echo.
echo ===============================================================================
echo [SUCCESS] Workstation restored completely!
echo           - Windows Key shortcuts: Win+D, Win+X, Win+V, Win+C, Win+E, Win+R restored
echo           - Clipboard History: Win+V and Quick Link menu: Win+X re-enabled
echo           - FilterKeys and Accessibility hotkey locks disabled
echo           - Chrome and Edge organization policies removed
echo           - Multi-finger trackpad gestures and Bluetooth audio restored
echo.
echo NOTE: If your physical Windows key still does not respond:
echo       1. Press Fn + Win or Fn + F6 or Fn + F12 to toggle off hardware Win-Lock.
echo       2. Or sign out: Log off and sign back in to reload your personal desktop.
echo ===============================================================================
echo.
pause
exit /b 0
