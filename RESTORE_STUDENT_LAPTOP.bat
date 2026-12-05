@echo off
setlocal EnableExtensions DisableDelayedExpansion
title ExamProctor Workstation Restoration Utility
color 0a

:: =============================================================================
:: EXAMPROCTOR - FULL WORKSTATION RESTORATION & UNLOCK
:: -----------------------------------------------------------------------------
:: Restores:
:: 1. Windows Key combinations (Win+D, Win+X, Win+V, Win+C, Win+E, Win+R, Win+L, Alt+Tab)
:: 2. Clipboard History (Win+V) & Clipboard User Service (cbdhsvc)
:: 3. Quick Link / Start Menu Context Menu (Win+X) & WinX shortcut integrity
:: 4. FilterKeys, StickyKeys, and ToggleKeys (Registry + Win32 Kernel SPI reset)
:: 5. Explorer policies (NoWinKeys, DisabledHotkeys, NoDesktop, NoTrayContextMenu)
:: 6. Google Chrome and Microsoft Edge URL and organization blocklists
:: 7. Trackpad multi-finger gestures (PrecisionTouchPad, ELAN, Synaptics, ALPS, ASUS)
:: 8. Taskbar, Start Menu, Task Manager, Workstation Lock, Registry Tools, Winlogon
:: 9. Bluetooth radio/service, audio endpoints/service, headphones, PnP Mouse/HID
:: 10. Windows Firewall rules, Network Adapters, Chrome Remote Desktop, DNS cache
:: =============================================================================

set "SILENT=0"
set "NO_PAUSE=0"
set "RESTART_EXP=1"
set "KILL_AGENT=1"
set "IS_ELEV=0"
set "KEEP_LAB_FILES=0"
if /i "%UAI_KEEP_LAB_FILES%"=="1" set "KEEP_LAB_FILES=1"
if exist "%~dp0KEEP_LAB_FILES.flag" set "KEEP_LAB_FILES=1"
for %%A in (%*) do (
    if /i "%%~A"=="--silent" (set "SILENT=1" & set "NO_PAUSE=1")
    if /i "%%~A"=="/silent" (set "SILENT=1" & set "NO_PAUSE=1")
    if /i "%%~A"=="-s" (set "SILENT=1" & set "NO_PAUSE=1")
    if /i "%%~A"=="--crash-recovery" (set "NO_PAUSE=1" & set "RESTART_EXP=1")
    if /i "%%~A"=="--no-pause" set "NO_PAUSE=1"
    if /i "%%~A"=="--restart-explorer" set "RESTART_EXP=1"
    if /i "%%~A"=="/restart-explorer" set "RESTART_EXP=1"
    if /i "%%~A"=="--no-restart-explorer" set "RESTART_EXP=0"
    if /i "%%~A"=="--no-kill-agent" set "KILL_AGENT=0"
    if /i "%%~A"=="--keep-files" set "KEEP_LAB_FILES=1"
    if /i "%%~A"=="--lab-mode" set "KEEP_LAB_FILES=1"
    if /i "%%~A"=="--elevated" set "IS_ELEV=1"
)
set "ELEV_SELF=%~f0"
set "ELEV_ARGS=%*"
setlocal EnableExtensions EnableDelayedExpansion

if not "%SILENT%"=="1" cls
if not "%SILENT%"=="1" echo ===============================================================================
if not "%SILENT%"=="1" echo       EXAMPROCTOR - FULL WORKSTATION RESTORATION AND UNLOCK
if not "%SILENT%"=="1" echo ===============================================================================
if not "%SILENT%"=="1" echo.

:: STEP 1: ALWAYS RESTORE CURRENT LOGGED-IN USER HIVE (HKCU) FIRST
:: Ensures the student's personal account is 100%% restored directly in current user context
:: without requiring local administrator credentials.
if "%SILENT%"=="0" echo [1/8] Cleaning current user profile policies, hotkeys, and WinX menu...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "@('HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer', 'HKCU:\SOFTWARE\Policies\Microsoft\Windows\Explorer') | ForEach-Object { if (Test-Path $_) { Remove-ItemProperty -Path $_ -Name 'NoWinKeys', 'DisabledHotkeys', 'NoDesktop', 'NoTrayContextMenu', 'NoViewContextMenu', 'NoWindowsHotKey', 'DisableVirtualDesktopManager', 'ClassicShell', 'NoLogoff', 'NoClose' -Force -ErrorAction SilentlyContinue } }; " ^
    "@('HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced') | ForEach-Object { if (Test-Path $_) { Remove-ItemProperty -Path $_ -Name 'DisabledHotkeys' -Force -ErrorAction SilentlyContinue; Set-ItemProperty -Path $_ -Name 'TaskbarSd' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue } }; " ^
    "@('HKCU:\Software\Microsoft\Windows\CurrentVersion\Policies\System', 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System') | ForEach-Object { if (Test-Path $_) { Remove-ItemProperty -Path $_ -Name 'DisableTaskMgr', 'DisableLockWorkstation', 'DisableChangePassword', 'DisableRegistryTools', 'HideFastUserSwitching', 'NoLogoff' -Force -ErrorAction SilentlyContinue } }; " ^
    "@('HKCU:\SOFTWARE\Microsoft\Clipboard') | ForEach-Object { if (-not (Test-Path $_)) { New-Item -Path $_ -Force -ErrorAction SilentlyContinue | Out-Null }; Set-ItemProperty -Path $_ -Name 'EnableClipboardHistory' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue; Set-ItemProperty -Path $_ -Name 'ClipboardHistoryCloudEnabled' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue }; " ^
    "Remove-ItemProperty -Path 'HKCU:\SOFTWARE\Policies\Microsoft\Windows\System' -Name 'AllowClipboardHistory' -Force -ErrorAction SilentlyContinue; " ^
    "Remove-Item -Path 'HKCU:\SOFTWARE\Policies\Microsoft\Windows\EdgeUI' -Recurse -Force -ErrorAction SilentlyContinue; " ^
    "Remove-Item -Path 'HKCU:\SOFTWARE\Policies\Google\Chrome' -Recurse -Force -ErrorAction SilentlyContinue; " ^
    "Remove-Item -Path 'HKCU:\SOFTWARE\Policies\Microsoft\Edge' -Recurse -Force -ErrorAction SilentlyContinue; " ^
    "Set-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Winlogon' -Name 'AutoRestartShell' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue; " ^
    "Remove-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Winlogon' -Name 'Shell' -Force -ErrorAction SilentlyContinue; " ^
    "$accK = 'HKCU:\Control Panel\Accessibility\Keyboard Response'; " ^
    "if (Test-Path $accK) { Set-ItemProperty -Path $accK -Name 'Flags' -Value '122' -Type String -Force -ErrorAction SilentlyContinue; Set-ItemProperty -Path $accK -Name 'DelayBeforeAcceptance' -Value '0' -Type String -Force -ErrorAction SilentlyContinue; Set-ItemProperty -Path $accK -Name 'AutoRepeatDelay' -Value '0' -Type String -Force -ErrorAction SilentlyContinue; Set-ItemProperty -Path $accK -Name 'AutoRepeatRate' -Value '0' -Type String -Force -ErrorAction SilentlyContinue; Set-ItemProperty -Path $accK -Name 'BounceTime' -Value '0' -Type String -Force -ErrorAction SilentlyContinue }; " ^
    "Set-ItemProperty -Path 'HKCU:\Control Panel\Accessibility\StickyKeys' -Name 'Flags' -Value '506' -Type String -Force -ErrorAction SilentlyContinue; " ^
    "Set-ItemProperty -Path 'HKCU:\Control Panel\Accessibility\ToggleKeys' -Name 'Flags' -Value '58' -Type String -Force -ErrorAction SilentlyContinue; " ^
    "Set-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name 'TouchGestureSetting' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue; " ^
    "Set-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name 'ForegroundLockTimeout' -Value 0 -Type DWord -Force -ErrorAction SilentlyContinue; " ^
    "Set-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name 'ScreenSaveActive' -Value '1' -Type String -Force -ErrorAction SilentlyContinue; " ^
    "Remove-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\RunOnce' -Name 'UAIExamAutoRestore', 'UAIExamCrashRecovery', 'ExamProctorAutoRestore', 'ExamProctorCrashRecovery' -Force -ErrorAction SilentlyContinue" >nul 2>&1

:: Verify and restore WinX shortcuts folder if missing or corrupted
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$defWinX = 'C:\Users\Default\AppData\Local\Microsoft\Windows\WinX'; " ^
    "$userWinX = Join-Path $env:LOCALAPPDATA 'Microsoft\Windows\WinX'; " ^
    "if (Test-Path $defWinX) { if (-not (Test-Path (Join-Path $userWinX 'Group1'))) { Copy-Item -Path $defWinX -Destination (Split-Path $userWinX -Parent) -Recurse -Force -ErrorAction SilentlyContinue } }" >nul 2>&1

:: Check elevation status (use labels instead of parenthesized if-blocks so paths with spaces/parens never break cmd.exe)
net session >nul 2>&1
set "IS_ADMIN=1"
if %errorLevel% neq 0 set "IS_ADMIN=0"

if "%IS_ADMIN%"=="1" goto :after_elevation
if "%SILENT%"=="1" goto :after_elevation
if "%IS_ELEV%"=="1" goto :elevation_fallback

echo [ELEVATION] Requesting Administrator rights for full machine-level restoration...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "try { $q = [char]34; $p = $env:ELEV_SELF; $a = ($env:ELEV_ARGS -replace '(^|\s)--elevated(\s|$)', ' ').Trim(); $inner = if ($a) { $q + $p + $q + ' ' + $a + ' --elevated' } else { $q + $p + $q + ' --elevated' }; $c = $q + $inner + $q; Start-Process -FilePath cmd.exe -ArgumentList @('/c', $c) -Verb RunAs } catch { exit 1 }"
if !errorLevel! equ 0 exit /b 0
:elevation_fallback
echo [NOTICE] Running user-level restoration without Administrator privileges...
:after_elevation

if not defined ProgramData set "ProgramData=%SystemDrive%\ProgramData"
set "STATE_DIR=%ProgramData%\ExamProctor"
set "ALT_STATE_DIR=%ProgramData%\UAIExam"
set "PROFILE_DIR=%STATE_DIR%\kiosk_profile"

if "%SILENT%"=="0" echo [2/8] Terminating any remaining proctoring processes and browser instances...
if "%KILL_AGENT%"=="1" (
    taskkill /F /T /IM exam_proctor_agent.exe >nul 2>&1
    taskkill /F /T /IM uai_proctor_agent.exe >nul 2>&1
    powershell -NoProfile -ExecutionPolicy Bypass -Command ^
        "$procs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue; " ^
        "$byId = @{}; foreach ($pr in $procs) { $byId[[int]$pr.ProcessId] = $pr }; " ^
        "$anc = New-Object 'System.Collections.Generic.HashSet[int]'; " ^
        "$cur = [int]$PID; while ($cur -gt 0 -and -not $anc.Contains($cur)) { [void]$anc.Add($cur); if ($byId.ContainsKey($cur)) { $cur = [int]$byId[$cur].ParentProcessId } else { $cur = 0 } }; " ^
        "foreach ($pr in $procs) { " ^
        "    if ($anc.Contains([int]$pr.ProcessId)) { continue }; " ^
        "    $nm = [string]$pr.Name; $cl = [string]$pr.CommandLine; " ^
        "    if ($nm -match '^(exam_proctor_agent|uai_proctor_agent)' -or $cl -match 'proctor_agent(_posix)?\.py' -or $cl -match 'launch_exam_kiosk\.(bat|cmd|ps1)' -or $cl -match 'UAI_Exam_Kiosk[^\\/]*\.(bat|cmd|ps1)') { " ^
        "        Stop-Process -Id $pr.ProcessId -Force -ErrorAction SilentlyContinue " ^
        "    } " ^
        "}" >nul 2>&1
)

:: Close any orphaned browser instances running under the exam kiosk profile (never ancestors)
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$p = [regex]::Escape($env:PROFILE_DIR); " ^
    "Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -and ($_.Name -match '^(chrome|msedge)(\.exe)?$') -and ($_.CommandLine -match $p -or $_.CommandLine -like '*ExamProctor\kiosk_profile*' -or $_.CommandLine -like '*UAIExam\kiosk_profile*' -or $_.CommandLine -like '*--kiosk*') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>&1

if "%SILENT%"=="0" echo [3/8] Restoring Windows Taskbar, Start Menu, and unhiding display elements...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$code = '[DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow); [DllImport(\"user32.dll\")] public static extern bool EnableWindow(IntPtr hWnd, bool bEnable); [DllImport(\"user32.dll\")] public static extern bool IsWindowVisible(IntPtr hWnd); [DllImport(\"user32.dll\")] public static extern IntPtr FindWindow(string lpClassName, string lpWindowName); [DllImport(\"user32.dll\")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags); [DllImport(\"user32.dll\")] public static extern int GetWindowLong(IntPtr hWnd, int nIndex); [DllImport(\"user32.dll\")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam); public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam); [DllImport(\"user32.dll\")] public static extern bool LockSetForegroundWindow(int uLockCode);'; " ^
    "try { $w = Add-Type -MemberDefinition $code -Name Win32Tray -PassThru; foreach ($c in @('Shell_TrayWnd', 'Shell_SecondaryTrayWnd', 'Progman', 'StartMenuExperienceHost', 'MultitaskingViewFrame', 'TaskSwitcherWnd', 'Shell_Flyout', 'TopLevelWindowForOverflowXamlIsland')) { $h = $w::FindWindow($c, $null); if ($h -ne [IntPtr]::Zero) { [void]$w::ShowWindow($h, 5); [void]$w::EnableWindow($h, $true) } }; [void]$w::LockSetForegroundWindow(2); $w::EnumWindows({ param($h, $l) if ($w::IsWindowVisible($h) -and ($w::GetWindowLong($h, -20) -band 0x0008)) { [void]$w::SetWindowPos($h, [IntPtr](-2), 0, 0, 0, 0, 0x0013) }; return $true }, [IntPtr]::Zero) } catch {}" >nul 2>&1

:: Close any orphaned secondary screen blanker windows (ExamProctor & legacy UAI Exam)
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$code = '[DllImport(\"user32.dll\")] public static extern IntPtr FindWindow(string c, string t); [DllImport(\"user32.dll\")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l); [DllImport(\"user32.dll\")] public static extern bool DestroyWindow(IntPtr h);'; " ^
    "try { $w = Add-Type -MemberDefinition $code -Name Win32KillBlankers -PassThru; foreach ($ttl in @('ExamProctor - Secondary Display Disabled', 'UAI Exam - Secondary Display Disabled')) { do { $h = $w::FindWindow($null, $ttl); if ($h -ne [IntPtr]::Zero) { [void]$w::PostMessage($h, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero); [void]$w::DestroyWindow($h) } } while ($h -ne [IntPtr]::Zero) } } catch {}" >nul 2>&1

if "%SILENT%"=="0" echo [4/8] Removing Google Chrome and Microsoft Edge organization block policies...
for %%V in (DeveloperToolsAvailability PrintingEnabled BrowserGuestModeEnabled IncognitoModeAvailability InPrivateModeAvailability GenAiDefaultSettings GeminiSettings AIModeSettings HelpMeWriteSettings TabOrganizerSettings CreateThemesSettings AutofillPredictionImprovements LensOverlaySettings SearchSuggestEnabled DefaultSearchProviderEnabled TranslateEnabled PasswordManagerEnabled AutofillAddressEnabled AutofillCreditCardEnabled HardwareAccelerationModeEnabled DefaultPopupsSetting DefaultClipboardSetting BookmarkBarEnabled EditBookmarksEnabled PromptForDownloadLocation DefaultWebBluetoothGuardSetting DefaultWebUsbGuardSetting VideoCaptureAllowed AudioCaptureAllowed ScreenCaptureAllowed TaskManagerEndProcessEnabled SmartScreenEnabled PreventSmartScreenPrompt HubsSidebarEnabled CopilotPageContext EdgeCopilotEnabled EdgeEntraCopilotPageContext ShowAIPromoBadge SearchContextEnabled WebWidgetAllowed DiscoverPageContextEnabled ComposeInlineEnabled) do (
    reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /v %%V /f >nul 2>&1
    reg delete "HKCU\SOFTWARE\Policies\Google\Chrome" /v %%V /f >nul 2>&1
    reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v %%V /f >nul 2>&1
    reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge" /v %%V /f >nul 2>&1
)
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome\ExtensionInstallBlocklist" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome\URLBlocklist" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome\URLAllowlist" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome\OverrideSecurityRestrictionsOnInsecureOrigin" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Google\Chrome\ExtensionInstallBlocklist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Google\Chrome\URLBlocklist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Google\Chrome\URLAllowlist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Google\Chrome\OverrideSecurityRestrictionsOnInsecureOrigin" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge\ExtensionInstallBlocklist" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge\URLBlocklist" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge\URLAllowlist" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge\OverrideSecurityRestrictionsOnInsecureOrigin" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge\ExtensionInstallBlocklist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge\URLBlocklist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge\URLAllowlist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge\OverrideSecurityRestrictionsOnInsecureOrigin" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Google\Chrome" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\WOW6432Node\Policies\Google\Chrome" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\WOW6432Node\Policies\Microsoft\Edge" /f >nul 2>&1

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
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v HideFastUserSwitching /f >nul 2>&1
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v NoLogoff /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWinKeys /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoDesktop /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoTrayContextMenu /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoViewContextMenu /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWindowsHotKey /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoLogoff /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoClose /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v ClassicShell /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v NoWinKeys /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v NoDesktop /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v NoTrayContextMenu /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v NoViewContextMenu /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v NoWindowsHotKey /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v DisabledHotkeys /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v DisableVirtualDesktopManager /f >nul 2>&1
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v DisabledHotkeys /f >nul 2>&1
    reg add "%%H\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v TaskbarSd /t REG_DWORD /d 1 /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\System" /v AllowClipboardHistory /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v AllowEdgeSwipe /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v TurnOffMultitaskingGestures /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /f >nul 2>&1
)

:: Explicit AllowClipboardHistory deletion across HKLM and HKCU
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Windows\System" /v AllowClipboardHistory /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Windows\System" /v AllowClipboardHistory /f >nul 2>&1

:: Clean up any rogue Intel graphics or HP OMEN utility windows
taskkill /F /IM igcc.exe /IM intelgraphicscommandcenter.exe /IM cptoolhost.exe /IM igfxtray.exe /IM gcctranslator.exe >nul 2>&1
taskkill /F /IM OmenCommandCenter.exe /IM OmenGamingHub.exe /IM OmenCap.exe /IM HPSystemEventUtilityHost.exe /IM HPSystemEventUtility.exe >nul 2>&1

:: Clean WOW6432Node on 64-bit Windows
for %%K in (NoWinKeys NoDesktop NoTrayContextMenu NoViewContextMenu NoWindowsHotKey DisabledHotkeys DisableVirtualDesktopManager ClassicShell) do (
    reg delete "HKLM\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v %%K /f >nul 2>&1
    reg delete "HKLM\SOFTWARE\WOW6432Node\Policies\Microsoft\Windows\Explorer" /v %%K /f >nul 2>&1
)

:: Enable Clipboard History (Win+V) explicitly in Registry and start Clipboard service
reg add "HKCU\Software\Microsoft\Clipboard" /v EnableClipboardHistory /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\Microsoft\Clipboard" /v ClipboardHistoryCloudEnabled /t REG_DWORD /d 1 /f >nul 2>&1
sc config cbdhsvc start= auto >nul 2>&1
net start cbdhsvc >nul 2>&1

:: Restore Chrome Remote Desktop service startup type if present
sc query chromoting >nul 2>&1 && sc config chromoting start= demand >nul 2>&1

reg delete "HKLM\SYSTEM\CurrentControlSet\Control\Keyboard Layout" /v "Scancode Map" /f >nul 2>&1
reg add "HKCU\Control Panel\Desktop" /v ScreenSaveActive /t REG_SZ /d 1 /f >nul 2>&1
reg add "HKCU\Control Panel\Desktop" /v ForegroundLockTimeout /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKLM\Control Panel\Desktop" /v ForegroundLockTimeout /t REG_DWORD /d 0 /f >nul 2>&1

if "%SILENT%"=="0" echo [6/8] Resetting FilterKeys, Accessibility, and Multi-Finger Trackpad Gestures...
reg add "HKCU\Control Panel\Desktop" /v TouchGestureSetting /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\StickyKeys" /v Flags /t REG_SZ /d 506 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v Flags /t REG_SZ /d 122 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v DelayBeforeAcceptance /t REG_SZ /d 0 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v AutoRepeatDelay /t REG_SZ /d 0 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v AutoRepeatRate /t REG_SZ /d 0 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v BounceTime /t REG_SZ /d 0 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\ToggleKeys" /v Flags /t REG_SZ /d 58 /f >nul 2>&1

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
    reg query %%R >nul 2>&1 && (
        reg add %%R /v ThreeFinger_Swipe_Enable /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v ThreeFinger_Tap_Enable /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v ThreeFingerMove_Enable /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v FourFinger_Swipe_Enable /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v FourFinger_Tap_Enable /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v FourFingerMove_Enable /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v Edge_Swipe_Enable /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v Mag_Enable /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v Rotation_Enable /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v 3FingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v 4FingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v 3FingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v 4FingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v SwitchWindow_Enable /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v ShowDesktop_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    )
)
for %%R in ("HKCU\Software\Synaptics\SynTP\Defaults" "HKCU\Software\Synaptics\SynTPEnh" "HKLM\Software\Synaptics\SynTP\Defaults" "HKLM\Software\Synaptics\SynTPEnh") do (
    reg query %%R >nul 2>&1 && (
        reg add %%R /v 3FingerGestures /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v 4FingerGestures /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v 3FingerSwipe /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v 4FingerSwipe /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v 3FingerTap /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v 4FingerTap /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v MultiFingerGestures /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v ThreeFingerAction /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v FourFingerAction /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v ThreeFingerSwipeAction /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v FourFingerSwipeAction /t REG_DWORD /d 1 /f >nul 2>&1
    )
)
for %%R in ("HKCU\Software\Alps\Apoint\Gesture" "HKCU\Software\Alps\Apoint" "HKLM\Software\Alps\Apoint\Gesture" "HKLM\Software\Alps\Apoint") do (
    reg query %%R >nul 2>&1 && (
        reg add %%R /v ThreeFingerGesture /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v FourFingerGesture /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v ThreeFingerSwipe /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v FourFingerSwipe /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v MultiFingerEnable /t REG_DWORD /d 1 /f >nul 2>&1
    )
)
for %%R in ("HKCU\Software\ASUS\ASUS Smart Gesture" "HKLM\Software\ASUS\ASUS Smart Gesture") do (
    reg query %%R >nul 2>&1 && (
        reg add %%R /v ThreeFingerSwipe /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v FourFingerSwipe /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v ThreeFingerTap /t REG_DWORD /d 1 /f >nul 2>&1
        reg add %%R /v FourFingerTap /t REG_DWORD /d 1 /f >nul 2>&1
    )
)

if "%SILENT%"=="0" echo [7/8] Purging HKEY_USERS overrides across all user accounts...
for /f "tokens=*" %%S in ('reg query HKU 2^>nul') do (
    echo %%S | findstr /i "_Classes" >nul || (
        set "SID_SAFE=%%~nxS"
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableChangePassword /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableRegistryTools /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v HideFastUserSwitching /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWinKeys /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoDesktop /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoTrayContextMenu /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoViewContextMenu /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWindowsHotKey /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoLogoff /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoClose /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v ClassicShell /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v NoWinKeys /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v NoDesktop /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v NoTrayContextMenu /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v NoViewContextMenu /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v NoWindowsHotKey /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v DisabledHotkeys /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v DisableVirtualDesktopManager /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v DisabledHotkeys /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v TaskbarSd /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Clipboard" /v EnableClipboardHistory /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Clipboard" /v ClipboardHistoryCloudEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Google\Chrome" /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Edge" /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v AllowEdgeSwipe /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v TurnOffMultitaskingGestures /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Windows\System" /v AllowClipboardHistory /f >nul 2>&1
        reg add "%%S\Control Panel\Desktop" /v TouchGestureSetting /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Control Panel\Desktop" /v ScreenSaveActive /t REG_SZ /d 1 /f >nul 2>&1
        reg add "%%S\Control Panel\Desktop" /v ForegroundLockTimeout /t REG_DWORD /d 0 /f >nul 2>&1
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
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v ThreeFingerSwipeEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v FourFingerSwipeEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v EnableEdgy /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v AllowEdgeSwipe /t REG_DWORD /d 1 /f >nul 2>&1
        if not "!SID_SAFE!"=="" (
            if exist "%ProgramData%\UAIExam\orig_acc_!SID_SAFE!.reg" reg import "%ProgramData%\UAIExam\orig_acc_!SID_SAFE!.reg" >nul 2>&1
            if exist "%ProgramData%\UAIExam\orig_tp_!SID_SAFE!.reg" reg import "%ProgramData%\UAIExam\orig_tp_!SID_SAFE!.reg" >nul 2>&1
            if exist "%ProgramData%\ExamProctor\orig_acc_!SID_SAFE!.reg" reg import "%ProgramData%\ExamProctor\orig_acc_!SID_SAFE!.reg" >nul 2>&1
            if exist "%ProgramData%\ExamProctor\orig_tp_!SID_SAFE!.reg" reg import "%ProgramData%\ExamProctor\orig_tp_!SID_SAFE!.reg" >nul 2>&1
        )
        reg add "%%S\Software\Microsoft\Windows NT\CurrentVersion\Winlogon" /v AutoRestartShell /t REG_DWORD /d 1 /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows NT\CurrentVersion\Winlogon" /v Shell /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v NoLogoff /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\RunOnce" /v UAIExamAutoRestore /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\RunOnce" /v UAIExamCrashRecovery /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\RunOnce" /v ExamProctorAutoRestore /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\RunOnce" /v ExamProctorCrashRecovery /f >nul 2>&1
    )
)

if "%SILENT%"=="0" echo [8/8] Resetting Windows Firewall, Bluetooth, Audio, Accessibility Kernel, and Explorer...
for %%R in (
    "ExamProctor - HTTP (Port 8080)"
    "ExamProctor - HTTP (Port 8000)"
    "ExamProctor - HTTP (Port 80)"
    "ExamProctor - HTTP (Custom)"
    "ExamProctor - HTTP Outbound"
    "ExamProctor - HTTPS Outbound"
    "ExamProctor - HTTPS Redirect"
    "ExamProctor - Dev Port Outbound"
    "ExamProctor - Dev Port"
    "ExamProctor - WebSocket"
    "UAI Exam - HTTP (Port 8080)"
    "UAI Exam - HTTP (Port 8000)"
    "UAI Exam - HTTP (Port 80)"
    "UAI Exam - HTTP (Custom)"
    "UAI Exam - HTTP Outbound"
    "UAI Exam - HTTPS Outbound"
    "UAI Exam - HTTPS Redirect"
    "UAI Exam - Dev Port Outbound"
    "UAI Exam - Dev Port"
    "UAI Exam - WebSocket"
) do netsh advfirewall firewall delete rule name=%%R >nul 2>&1
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "Get-NetFirewallRule -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -match '^(ExamProctor|UAI Exam) - (HTTP|HTTPS|Dev Port|WebSocket)' -or $_.DisplayName -like '*sandbox*block*' } | Remove-NetFirewallRule -ErrorAction SilentlyContinue; " ^
    "try { Get-NetAdapter -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Disabled' } | Enable-NetAdapter -Confirm:$false -ErrorAction SilentlyContinue } catch {}" >nul 2>&1
netsh advfirewall set allprofiles firewallpolicy blockinbound,allowoutbound >nul 2>&1
ipconfig /flushdns >nul 2>&1

:: Re-enable Windows Bluetooth & Audio services BEFORE re-enabling PnP hardware/audio endpoints
sc config bthserv start= auto >nul 2>&1
net start bthserv >nul 2>&1
sc config Audiosrv start= auto >nul 2>&1
net start Audiosrv >nul 2>&1
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "try { Get-PnpDevice -Class Bluetooth -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Disabled' } | Enable-PnpDevice -Confirm:$false -ErrorAction SilentlyContinue; Start-Sleep -Milliseconds 1200; Get-PnpDevice -Class AudioEndpoint, Mouse, HIDClass -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Disabled' -or ($_.Class -eq 'AudioEndpoint' -and $_.FriendlyName -match 'Headphone|Headset|Earphone|AirPods|Buds') } | Enable-PnpDevice -Confirm:$false -ErrorAction SilentlyContinue } catch {}" >nul 2>&1

:: Restore Windows Shell auto-restart policy & verify Shell in Winlogon
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon" /v AutoRestartShell /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\Microsoft\Windows NT\CurrentVersion\Winlogon" /v AutoRestartShell /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon" /v Shell /t REG_SZ /d "explorer.exe" /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\Windows NT\CurrentVersion\Winlogon" /v Shell /f >nul 2>&1
reg delete "HKLM\Software\Microsoft\Windows\CurrentVersion\RunOnce" /v UAIExamCrashRecovery /f >nul 2>&1
reg delete "HKLM\Software\Microsoft\Windows\CurrentVersion\RunOnce" /v ExamProctorCrashRecovery /f >nul 2>&1

:: Import user's exact pre-exam accessibility & touchpad snapshots (HKCU & HKLM) BEFORE broadcasting SPI/WM_SETTINGCHANGE
if exist "%ProgramData%\UAIExam\orig_accessibility.reg" reg import "%ProgramData%\UAIExam\orig_accessibility.reg" >nul 2>&1
if exist "%ProgramData%\ExamProctor\orig_accessibility.reg" reg import "%ProgramData%\ExamProctor\orig_accessibility.reg" >nul 2>&1
if exist "%ProgramData%\UAIExam\orig_touchpad.reg" reg import "%ProgramData%\UAIExam\orig_touchpad.reg" >nul 2>&1
if exist "%ProgramData%\ExamProctor\orig_touchpad.reg" reg import "%ProgramData%\ExamProctor\orig_touchpad.reg" >nul 2>&1
if exist "%ProgramData%\UAIExam\orig_touchpad_hklm.reg" reg import "%ProgramData%\UAIExam\orig_touchpad_hklm.reg" >nul 2>&1
if exist "%ProgramData%\ExamProctor\orig_touchpad_hklm.reg" reg import "%ProgramData%\ExamProctor\orig_touchpad_hklm.reg" >nul 2>&1

set "DEFER_PURGE_STATEDIR=0"
set "DEFER_PURGE_UAIEXAM=0"
if "%KILL_AGENT%"=="1" (
    powershell -NoProfile -Command "Remove-Item -Path (Join-Path $env:USERPROFILE '.uai_exam\finished*.flag') -Force -ErrorAction SilentlyContinue" >nul 2>&1
    if "%IS_ADMIN%"=="1" if exist "%ProgramData%\UAIExam" (
        echo "%~dp0" | findstr /i "UAIExam" >nul
        if errorlevel 1 (
            rmdir /s /q "%ProgramData%\UAIExam" >nul 2>&1
        ) else (
            set "DEFER_PURGE_UAIEXAM=1"
        )
    )
)
if "%KILL_AGENT%"=="1" if "%IS_ADMIN%"=="1" if exist "%ProgramData%\ExamProctor" (
    echo "%~dp0" | findstr /i "ExamProctor" >nul
    if errorlevel 1 (
        rmdir /s /q "%ProgramData%\ExamProctor" >nul 2>&1
    ) else (
        set "DEFER_PURGE_STATEDIR=1"
    )
)

:: Purge student temp files & unpacked agent binaries outside development repository (unless lab mode)
if "%KILL_AGENT%"=="1" if not "%KEEP_LAB_FILES%"=="1" if not exist "%~dp0KEEP_LAB_FILES.flag" if not exist "%~dp0tests" if not exist "%~dp0.git" if not exist "%~dp0backend" if not exist "%~dp0client_agent" (
    del /f /q "%~dp0exam_proctor_agent.exe" >nul 2>&1
    del /f /q "%~dp0uai_proctor_agent.exe" >nul 2>&1
    del /f /q "%~dp0proctor_agent.py" >nul 2>&1
    del /f /q "%~dp0server_ca.crt" >nul 2>&1
    del /f /q "%~dp0README_INSTRUCTIONS.txt" >nul 2>&1
    del /f /q "%~dp0finished*.flag" >nul 2>&1
    if exist "%USERPROFILE%\Downloads\UAI_Exam_Kiosk*.zip" del /f /q "%USERPROFILE%\Downloads\UAI_Exam_Kiosk*.zip" >nul 2>&1
    if exist "%USERPROFILE%\Desktop\UAI_Exam_Kiosk*.zip" del /f /q "%USERPROFILE%\Desktop\UAI_Exam_Kiosk*.zip" >nul 2>&1
    if exist "%USERPROFILE%\Documents\UAI_Exam_Kiosk*.zip" del /f /q "%USERPROFILE%\Documents\UAI_Exam_Kiosk*.zip" >nul 2>&1
    if exist "%USERPROFILE%\Downloads\Exam_Kiosk*.zip" del /f /q "%USERPROFILE%\Downloads\Exam_Kiosk*.zip" >nul 2>&1
    if exist "%USERPROFILE%\Desktop\Exam_Kiosk*.zip" del /f /q "%USERPROFILE%\Desktop\Exam_Kiosk*.zip" >nul 2>&1
)

:: Flush Win32 kernel FilterKeys/StickyKeys/ToggleKeys + Gesture + ForegroundLock + WM_SETTINGCHANGE
rundll32.exe user32.dll,UpdatePerUserSystemParameters 1, True >nul 2>&1
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$cs = 'using System; using System.Runtime.InteropServices; public class ExamKernUnlock { [DllImport(\"user32.dll\", SetLastError=true)] public static extern bool SystemParametersInfoW(uint uAction, uint uParam, IntPtr lpvParam, uint fuWinIni); [DllImport(\"user32.dll\")] public static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint Msg, IntPtr wParam, string lParam, uint fuFlags, uint uTimeout, out IntPtr lpdwResult); [DllImport(\"user32.dll\")] public static extern bool LockSetForegroundWindow(uint uLockCode); [StructLayout(LayoutKind.Sequential)] public struct FILTERKEYS { public uint cbSize; public uint dwFlags; public uint iWaitMSec; public uint iDelayMSec; public uint iRepeatMSec; public uint iBounceMSec; } [StructLayout(LayoutKind.Sequential)] public struct STICKYKEYS { public uint cbSize; public uint dwFlags; } [StructLayout(LayoutKind.Sequential)] public struct TOGGLEKEYS { public uint cbSize; public uint dwFlags; } public static void Apply() { try { var fk = new FILTERKEYS { cbSize = (uint)Marshal.SizeOf(typeof(FILTERKEYS)), dwFlags = 0 }; IntPtr pFk = Marshal.AllocHGlobal(Marshal.SizeOf(fk)); Marshal.StructureToPtr(fk, pFk, false); SystemParametersInfoW(0x0033, (uint)Marshal.SizeOf(fk), pFk, 3); Marshal.FreeHGlobal(pFk); var sk = new STICKYKEYS { cbSize = (uint)Marshal.SizeOf(typeof(STICKYKEYS)), dwFlags = 506 }; IntPtr pSk = Marshal.AllocHGlobal(Marshal.SizeOf(sk)); Marshal.StructureToPtr(sk, pSk, false); SystemParametersInfoW(0x003B, (uint)Marshal.SizeOf(sk), pSk, 3); Marshal.FreeHGlobal(pSk); var tk = new TOGGLEKEYS { cbSize = (uint)Marshal.SizeOf(typeof(TOGGLEKEYS)), dwFlags = 58 }; IntPtr pTk = Marshal.AllocHGlobal(Marshal.SizeOf(tk)); Marshal.StructureToPtr(tk, pTk, false); SystemParametersInfoW(0x0035, (uint)Marshal.SizeOf(tk), pTk, 3); Marshal.FreeHGlobal(pTk); IntPtr pGv = Marshal.AllocHGlobal(4); Marshal.WriteInt32(pGv, 0x1F); SystemParametersInfoW(0x201B, 0, pGv, 3); Marshal.FreeHGlobal(pGv); SystemParametersInfoW(0x2001, 0, IntPtr.Zero, 3); LockSetForegroundWindow(2); IntPtr res = IntPtr.Zero; foreach (var p in new[] { \"Policy\", \"Environment\", \"PrecisionTouchPad\", \"TouchGestureSetting\", \"Keyboard\", \"\" }) { SendMessageTimeout((IntPtr)0xffff, 0x001a, IntPtr.Zero, p, 2, 250, out res); } } catch {} } }'; " ^
    "try { Add-Type -TypeDefinition $cs -Language CSharp -ErrorAction SilentlyContinue; [ExamKernUnlock]::Apply() } catch {}" >nul 2>&1

:: Restart Explorer cleanly if requested (default: enabled)
if "!RESTART_EXP!"=="1" taskkill /F /IM explorer.exe >nul 2>&1
if "!RESTART_EXP!"=="1" start explorer.exe
if "!RESTART_EXP!"=="1" powershell -NoProfile -Command "Start-Sleep -Milliseconds 600; if (-not (Get-Process explorer -ErrorAction SilentlyContinue)) { Invoke-WmiMethod -Class Win32_Process -Name Create -ArgumentList 'C:\Windows\explorer.exe' -ErrorAction SilentlyContinue; Start-Process 'C:\Windows\explorer.exe' -ErrorAction SilentlyContinue }" >nul 2>&1
if "!DEFER_PURGE_STATEDIR!"=="1" start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Remove-Item -LiteralPath (Join-Path $env:ProgramData 'ExamProctor') -Recurse -Force -ErrorAction SilentlyContinue"
if "!DEFER_PURGE_UAIEXAM!"=="1" start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Remove-Item -LiteralPath (Join-Path $env:ProgramData 'UAIExam') -Recurse -Force -ErrorAction SilentlyContinue"

if "%NO_PAUSE%"=="1" exit /b 0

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
