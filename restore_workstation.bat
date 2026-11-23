@echo off
setlocal EnableExtensions EnableDelayedExpansion
title UAI Lab Examinations - Restore Workstation
color 0e

:: =============================================================================
:: UAI LAB EXAMINATIONS - WORKSTATION RESTORE (Manual Rollback & Recovery)
:: -----------------------------------------------------------------------------
:: Enterprise Workstation Emergency Recovery Utility
:: Reverses all registry, policy, and process restrictions applied by the kiosk.
:: =============================================================================

net session >nul 2>&1
set "IS_ADMIN=1"
if %errorLevel% neq 0 set "IS_ADMIN=0"

if "%IS_ADMIN%"=="0" if "%1"=="" (
    echo [ELEVATION] Attempting to elevate for full machine-level restoration...
    echo (If you do not have the Windows local Admin password, click 'No' to continue with user recovery.)
    set "ELEV_BATCH=%~f0"
    set "ELEV_ARGS=%*"
    powershell -NoProfile -ExecutionPolicy Bypass -Command ^
        "try { $p = $env:ELEV_BATCH; $a = $env:ELEV_ARGS; if ($a) { Start-Process -FilePath cmd.exe -ArgumentList ('/c `\"' + $p + '`\" ' + $a + ' --elevated') -Verb RunAs } else { Start-Process -FilePath cmd.exe -ArgumentList ('/c `\"' + $p + '`\" --elevated') -Verb RunAs } } catch { exit 1 }"
    if !errorLevel! equ 0 exit /b
    echo [NOTICE] Running user-level restoration without Administrator privileges...
)
cd /d "%~dp0"

echo ===============================================================================
echo     UAI LAB EXAMINATIONS - WORKSTATION RESTORATION & UNLOCK
echo ===============================================================================
echo.

if not defined ProgramData set "ProgramData=%SystemDrive%\ProgramData"
set "STATE_DIR=%ProgramData%\ExamProctor"
set "PROFILE_DIR=%STATE_DIR%\kiosk_profile"

echo [1/7] Stopping security agent and orphaned kiosk launchers...
taskkill /F /IM exam_proctor_agent.exe >nul 2>&1
powershell -NoProfile -Command ^
    "Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and ($_.CommandLine -like '*proctor_agent.py*' -or $_.CommandLine -like '*launch_exam_kiosk*' -or $_.CommandLine -like '*UAI_Exam_Kiosk*' -or $_.MainWindowTitle -like '*UAI Lab Examinations*') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>&1

echo [2/7] Closing all browser sessions and kiosk displays...
powershell -NoProfile -Command ^
    "$p = [regex]::Escape($env:PROFILE_DIR); " ^
    "Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and ($_.CommandLine -match $p -or $_.CommandLine -like '*ExamProctor\kiosk_profile*') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>&1
taskkill /F /IM msedge.exe >nul 2>&1
taskkill /F /IM chrome.exe >nul 2>&1

echo [3/7] Removing Chrome and Microsoft Edge exam policies...
for %%V in (DeveloperToolsAvailability PrintingEnabled BrowserGuestModeEnabled IncognitoModeAvailability GenAiDefaultSettings GeminiSettings AIModeSettings HelpMeWriteSettings TabOrganizerSettings CreateThemesSettings AutofillPredictionImprovements LensOverlaySettings SearchSuggestEnabled DefaultSearchProviderEnabled TranslateEnabled PasswordManagerEnabled AutofillAddressEnabled AutofillCreditCardEnabled HardwareAccelerationModeEnabled DefaultPopupsSetting DefaultClipboardSetting BookmarkBarEnabled EditBookmarksEnabled PromptForDownloadLocation DefaultWebBluetoothGuardSetting DefaultWebUsbGuardSetting ScreenCaptureAllowed TaskManagerEndProcessEnabled) do (
    reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /v %%V /f >nul 2>&1
    reg delete "HKCU\SOFTWARE\Policies\Google\Chrome" /v %%V /f >nul 2>&1
)
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome\ExtensionInstallBlocklist" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome\URLBlocklist" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome\URLAllowlist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Google\Chrome\ExtensionInstallBlocklist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Google\Chrome\URLBlocklist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Google\Chrome\URLAllowlist" /f >nul 2>&1

for %%V in (DeveloperToolsAvailability PrintingEnabled BrowserGuestModeEnabled InPrivateModeAvailability HubsSidebarEnabled CopilotPageContext EdgeCopilotEnabled EdgeEntraCopilotPageContext ShowAIPromoBadge SearchContextEnabled WebWidgetAllowed DiscoverPageContextEnabled ComposeInlineEnabled SearchSuggestEnabled DefaultSearchProviderEnabled TranslateEnabled PasswordManagerEnabled AutofillAddressEnabled AutofillCreditCardEnabled HardwareAccelerationModeEnabled DefaultPopupsSetting DefaultClipboardSetting BookmarkBarEnabled EditBookmarksEnabled PromptForDownloadLocation DefaultWebBluetoothGuardSetting DefaultWebUsbGuardSetting ScreenCaptureAllowed TaskManagerEndProcessEnabled SmartScreenEnabled PreventSmartScreenPrompt) do (
    reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v %%V /f >nul 2>&1
    reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge" /v %%V /f >nul 2>&1
)
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge\ExtensionInstallBlocklist" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge\URLBlocklist" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge\URLAllowlist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge\ExtensionInstallBlocklist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge\URLBlocklist" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge\URLAllowlist" /f >nul 2>&1

:: Remove any stray outbound firewall block rules, UAI Exam rules, ensure normal outbound access, and flush DNS
netsh advfirewall firewall delete rule name="UAI Exam - HTTP (Port 8000)" >nul 2>&1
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

echo [4/7] Re-enabling Taskbar, Task Manager, Workstation Lock, and Registry Tools...
powershell -NoProfile -Command ^
    "$code = '[DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow); [DllImport(\"user32.dll\")] public static extern bool EnableWindow(IntPtr hWnd, bool bEnable); [DllImport(\"user32.dll\")] public static extern IntPtr FindWindow(string lpClassName, string lpWindowName);'; " ^
    "try { $w = Add-Type -MemberDefinition $code -Name Win32Tray -PassThru; foreach ($c in @('Shell_TrayWnd', 'Shell_SecondaryTrayWnd', 'Progman')) { $h = $w::FindWindow($c, $null); if ($h -ne [IntPtr]::Zero) { [void]$w::ShowWindow($h, 5); [void]$w::EnableWindow($h, $true) } } } catch {}" >nul 2>&1

:: Close any orphaned secondary screen blanker windows
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$code = '[DllImport(\"user32.dll\")] public static extern IntPtr FindWindow(string c, string t); [DllImport(\"user32.dll\")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l); [DllImport(\"user32.dll\")] public static extern bool DestroyWindow(IntPtr h);'; " ^
    "try { $w = Add-Type -MemberDefinition $code -Name Win32KillBlankers -PassThru; do { $h = $w::FindWindow($null, 'UAI Exam - Secondary Display Disabled'); if ($h -ne [IntPtr]::Zero) { [void]$w::PostMessage($h, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero); [void]$w::DestroyWindow($h) } } while ($h -ne [IntPtr]::Zero) } catch {}" >nul 2>&1
reg delete "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f >nul 2>&1
reg delete "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /f >nul 2>&1
reg delete "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableChangePassword /f >nul 2>&1
reg delete "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableRegistryTools /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWinKeys /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Windows\System" /v AllowClipboardHistory /f >nul 2>&1

reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableChangePassword /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableRegistryTools /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWinKeys /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Windows\System" /v AllowClipboardHistory /f >nul 2>&1
reg add "HKCU\Control Panel\Desktop" /v ForegroundLockTimeout /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKLM\Control Panel\Desktop" /v ForegroundLockTimeout /t REG_DWORD /d 0 /f >nul 2>&1
powershell -NoProfile -Command ^
    "$code = '[DllImport(\"user32.dll\")] public static extern bool SystemParametersInfoW(int uAction, int uParam, IntPtr lpvParam, int fuWinIni); [DllImport(\"user32.dll\")] public static extern bool LockSetForegroundWindow(int uLockCode); [DllImport(\"user32.dll\")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags); [DllImport(\"user32.dll\")] public static extern int GetWindowLong(IntPtr hWnd, int nIndex); [DllImport(\"user32.dll\")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam); public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);'; " ^
    "try { $w = Add-Type -MemberDefinition $code -Name Win32Focus -PassThru; [void]$w::SystemParametersInfoW(0x2001, 0, [IntPtr]::Zero, 3); [void]$w::LockSetForegroundWindow(2); $w::EnumWindows({ param($h, $l) if ($w::GetWindowLong($h, -20) -band 0x0008) { [void]$w::SetWindowPos($h, [IntPtr](-2), 0, 0, 0, 0, 0x0003) }; return $true }, [IntPtr]::Zero) } catch {}" >nul 2>&1
reg add "HKCU\Control Panel\Desktop" /v ScreenSaveActive /t REG_SZ /d 1 /f >nul 2>&1

echo [5/7] Restoring Windows Accessibility and Touchpad configurations...
if exist "%STATE_DIR%\orig_accessibility.reg" (
    reg import "%STATE_DIR%\orig_accessibility.reg" >nul 2>&1
) else (
    reg add "HKCU\Control Panel\Accessibility\StickyKeys" /v Flags /t REG_SZ /d 506 /f >nul 2>&1
    reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v Flags /t REG_SZ /d 122 /f >nul 2>&1
    reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v DelayBeforeAcceptance /t REG_SZ /d 0 /f >nul 2>&1
    reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v AutoRepeatDelay /t REG_SZ /d 0 /f >nul 2>&1
    reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v AutoRepeatRate /t REG_SZ /d 0 /f >nul 2>&1
    reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v BounceTime /t REG_SZ /d 0 /f >nul 2>&1
    reg add "HKCU\Control Panel\Accessibility\ToggleKeys" /v Flags /t REG_SZ /d 58 /f >nul 2>&1
)

:: Restore Trackpad Gestures and Edge Swipes
reg add "HKCU\Control Panel\Desktop" /v TouchGestureSetting /t REG_DWORD /d 1 /f >nul 2>&1
for %%R in ("HKCU\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" "HKLM\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad") do (
    reg add %%R /v ThreeFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerSwipeEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSwipeEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerSlideHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerSlideVertAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSlideHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSlideVertAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerUpAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerDownAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerTapAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerUpAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerDownAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerTapAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v EnableEdgy /t REG_DWORD /d 1 /f >nul 2>&1
)
:: Restore ELAN SmartPad (ETDCtrl.exe) Multi-Finger Gestures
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
:: Restore Synaptics Touchpad Gestures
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

for /f "tokens=*" %%S in ('reg query HKU 2^>nul') do (
    echo %%S | findstr /i "_Classes" >nul || (
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableChangePassword /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableRegistryTools /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWinKeys /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Google\Chrome" /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Edge" /f >nul 2>&1
        if not exist "%STATE_DIR%\orig_accessibility.reg" (
            reg add "%%S\Control Panel\Accessibility\StickyKeys" /v Flags /t REG_SZ /d 506 /f >nul 2>&1
            reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v Flags /t REG_SZ /d 122 /f >nul 2>&1
            reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v DelayBeforeAcceptance /t REG_SZ /d 0 /f >nul 2>&1
            reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v AutoRepeatDelay /t REG_SZ /d 0 /f >nul 2>&1
            reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v AutoRepeatRate /t REG_SZ /d 0 /f >nul 2>&1
            reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v BounceTime /t REG_SZ /d 0 /f >nul 2>&1
            reg add "%%S\Control Panel\Accessibility\ToggleKeys" /v Flags /t REG_SZ /d 58 /f >nul 2>&1
        )
        reg add "%%S\Control Panel\Desktop" /v TouchGestureSetting /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v ThreeFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v FourFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v ThreeFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v FourFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v ThreeFingerSlideHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v ThreeFingerSlideVertAction /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v FourFingerSlideHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v FourFingerSlideVertAction /t REG_DWORD /d 1 /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v AllowEdgeSwipe /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Windows\System" /v AllowClipboardHistory /f >nul 2>&1
    )
)

:: Re-enable Clipboard History (Win+V) explicitly
reg add "HKCU\Software\Microsoft\Clipboard" /v EnableClipboardHistory /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\Microsoft\Clipboard" /v ClipboardHistoryCloudEnabled /t REG_DWORD /d 1 /f >nul 2>&1
sc config cbdhsvc start=auto >nul 2>&1
net start cbdhsvc >nul 2>&1

:: Restore Bluetooth and AudioEndpoint audio devices (Headphones, AirPods, Earphones)
net start bthserv >nul 2>&1
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "try { Get-PnpDevice -Class Bluetooth, AudioEndpoint -ErrorAction SilentlyContinue | Where-Object { $_.FriendlyName -match 'Headphone|Headset|Earphone|AirPods|Buds' -or $_.Class -eq 'Bluetooth' -or $_.Class -eq 'AudioEndpoint' } | Enable-PnpDevice -Confirm:$false -ErrorAction SilentlyContinue } catch {}" >nul 2>&1

sc config chromoting start=demand >nul 2>&1
sc start chromoting >nul 2>&1

echo [6/7] Purging temporary exam cache and state files...
powershell -NoProfile -Command "Start-Sleep -Milliseconds 1200"
powershell -NoProfile -Command "Remove-Item -LiteralPath '$env:STATE_DIR' -Recurse -Force -ErrorAction SilentlyContinue" >nul 2>&1
if exist "%STATE_DIR%" rmdir /s /q "%STATE_DIR%" >nul 2>&1
if not exist "%~dp0.git" if not exist "%~dp0backend" if not exist "%~dp0client_agent" if not exist "%~dp0tests" (
    del /f /q "%~dp0exam_proctor_agent.exe" >nul 2>&1
    del /f /q "%~dp0proctor_agent.py" >nul 2>&1
    del /f /q "%~dp0server_ca.crt" >nul 2>&1
    del /f /q "%~dp0README_INSTRUCTIONS.txt" >nul 2>&1
    if exist "%USERPROFILE%\Downloads\UAI_Exam_Kiosk*.zip" del /f /q "%USERPROFILE%\Downloads\UAI_Exam_Kiosk*.zip" >nul 2>&1
    if exist "%USERPROFILE%\Desktop\UAI_Exam_Kiosk*.zip" del /f /q "%USERPROFILE%\Desktop\UAI_Exam_Kiosk*.zip" >nul 2>&1
)

echo [7/7] Refreshing Windows Explorer shell and policy settings...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$code = '[DllImport(\"user32.dll\")] public static extern int SendMessageTimeout(int hWnd, int msg, int wParam, string lParam, int fuFlags, int uTimeout, out int lpdwResult);'; try { $t = Add-Type -MemberDefinition $code -Name Win32SendMessage -PassThru; $res = 0; $t::SendMessageTimeout(0xffff, 0x001A, 0, 'Policy', 2, 1000, [ref]$res) } catch {}" >nul 2>&1

set "RESTART_EXP=1"
for %%A in (%*) do (
    if /i "%%~A"=="--restart-explorer" set "RESTART_EXP=1"
    if /i "%%~A"=="-f" set "RESTART_EXP=1"
)
if "!RESTART_EXP!"=="1" (
    echo Restarting Windows Explorer to immediately restore Windows keys and shell shortcuts...
    taskkill /F /IM explorer.exe >nul 2>&1
    start explorer.exe
)

echo.
echo ===============================================================================
echo [SUCCESS] Workstation restored completely.
echo           Task Manager, Lock Workstation, Change Password, Registry Editor,
echo           DevTools, Printing, Incognito/InPrivate, and Windows shortcuts
echo           have been re-enabled across all user profiles.
echo ===============================================================================
echo.
if /i "%~1"=="--no-pause" goto :skip_pause
if /i "%~2"=="--no-pause" goto :skip_pause
pause
:skip_pause
endlocal
