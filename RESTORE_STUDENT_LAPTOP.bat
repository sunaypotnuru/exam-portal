@echo off
setlocal EnableExtensions EnableDelayedExpansion
title UAI Exam Workstation Restoration Utility
color 0a

:: Elevate to Administrator
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [ELEVATION] Requesting Administrator rights to restore workstation...
    powershell -NoProfile -ExecutionPolicy Bypass -Command ^
        "Start-Process -FilePath cmd.exe -ArgumentList ('/c `\"' + '%~f0' + '`\"') -Verb RunAs"
    exit /b
)

cls
echo ===============================================================================
echo       UAI LAB EXAMINATIONS - FULL WORKSTATION RESTORATION & UNLOCK
echo ===============================================================================
echo.
echo [1/8] Terminating any remaining proctoring processes...
taskkill /F /IM exam_proctor_agent.exe >nul 2>&1
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and ($_.CommandLine -like '*proctor_agent.py*' -or $_.CommandLine -like '*launch_exam_kiosk*') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>&1

echo [2/8] Restoring Windows Taskbar, Start Menu, and Shell Switcher...
powershell -NoProfile -Command ^
    "$code = '[DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow); [DllImport(\"user32.dll\")] public static extern bool EnableWindow(IntPtr hWnd, bool bEnable); [DllImport(\"user32.dll\")] public static extern IntPtr FindWindow(string lpClassName, string lpWindowName);'; " ^
    "try { $w = Add-Type -MemberDefinition $code -Name Win32Tray -PassThru; foreach ($c in @('Shell_TrayWnd', 'Shell_SecondaryTrayWnd', 'StartMenuExperienceHost', 'XamlExplorerHostIslandWindow', 'MultitaskingViewFrame', 'TaskSwitcherWnd', 'Shell_Flyout', 'TopLevelWindowForOverflowXamlIsland')) { $h = $w::FindWindow($c, $null); if ($h -ne [IntPtr]::Zero) { [void]$w::ShowWindow($h, 5); [void]$w::EnableWindow($h, $true) } } } catch {}" >nul 2>&1

echo [3/8] Removing Google Chrome & Microsoft Edge organization block policies...
for %%R in ("HKLM\SOFTWARE\Policies\Google\Chrome" "HKCU\SOFTWARE\Policies\Google\Chrome" "HKLM\SOFTWARE\Policies\Microsoft\Edge" "HKCU\SOFTWARE\Policies\Microsoft\Edge") do (
    reg delete "%%~R\URLBlocklist" /f >nul 2>&1
    reg delete "%%~R\URLAllowlist" /f >nul 2>&1
    reg delete "%%~R\ExtensionInstallBlocklist" /f >nul 2>&1
    for %%V in (DeveloperToolsAvailability PrintingEnabled BrowserGuestModeEnabled IncognitoModeAvailability InPrivateModeAvailability GenAiDefaultSettings GeminiSettings AIModeSettings HelpMeWriteSettings TabOrganizerSettings CreateThemesSettings AutofillPredictionImprovements LensOverlaySettings SearchSuggestEnabled DefaultSearchProviderEnabled TranslateEnabled PasswordManagerEnabled AutofillAddressEnabled AutofillCreditCardEnabled HardwareAccelerationModeEnabled DefaultPopupsSetting DefaultClipboardSetting BookmarkBarEnabled EditBookmarksEnabled PromptForDownloadLocation DefaultWebBluetoothGuardSetting DefaultWebUsbGuardSetting ScreenCaptureAllowed TaskManagerEndProcessEnabled SmartScreenEnabled PreventSmartScreenPrompt HubsSidebarEnabled CopilotPageContext EdgeCopilotEnabled EdgeEntraCopilotPageContext ShowAIPromoBadge SearchContextEnabled WebWidgetAllowed DiscoverPageContextEnabled ComposeInlineEnabled) do (
        reg delete "%%~R" /v %%V /f >nul 2>&1
    )
)

echo [4/8] Re-enabling Task Manager, Windows Key, and Registry Tools...
for %%H in (HKLM HKCU) do (
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f >nul 2>&1
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /f >nul 2>&1
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableChangePassword /f >nul 2>&1
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableRegistryTools /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWinKeys /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\System" /v AllowClipboardHistory /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /f >nul 2>&1
)

echo [5/8] Restoring Trackpad Multi-finger Gestures & Windows Accessibility...
reg add "HKCU\Control Panel\Desktop" /v TouchGestureSetting /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\StickyKeys" /v Flags /t REG_SZ /d 510 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v Flags /t REG_SZ /d 126 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\ToggleKeys" /v Flags /t REG_SZ /d 62 /f >nul 2>&1
for %%R in ("HKCU\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" "HKLM\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad") do (
    reg add %%R /v ThreeFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerSwipeEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSwipeEnabled /t REG_DWORD /d 1 /f >nul 2>&1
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

echo [6/8] Purging HKU user registry overrides...
for /f "tokens=*" %%S in ('reg query HKU 2^>nul') do (
    echo %%S | findstr /i "_Classes" >nul || (
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableChangePassword /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableRegistryTools /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWinKeys /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Google\Chrome" /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Edge" /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /f >nul 2>&1
        reg add "%%S\Control Panel\Desktop" /v TouchGestureSetting /t REG_DWORD /d 1 /f >nul 2>&1
    )
)

echo [7/8] Resetting Windows Firewall & Flushing DNS...
powershell -NoProfile -Command "Get-NetFirewallRule -DisplayName '*UAI Exam*' -ErrorAction SilentlyContinue | Remove-NetFirewallRule -ErrorAction SilentlyContinue" >nul 2>&1
netsh advfirewall set allprofiles firewallpolicy blockinbound,allowoutbound >nul 2>&1
ipconfig /flushdns >nul 2>&1

echo [8/8] Removing temporary exam state directory and restarting Explorer shell...
if exist "%ProgramData%\ExamProctor" rmdir /s /q "%ProgramData%\ExamProctor" >nul 2>&1
taskkill /F /IM explorer.exe >nul 2>&1
start explorer.exe

echo.
echo ===============================================================================
echo [SUCCESS] Workstation restored completely!
echo           - Windows Taskbar and Start button restored
echo           - Chrome & Edge "Page Blocked" policies removed
echo           - Task Manager, Windows key, and Trackpad Gestures re-enabled
echo           - All standard internet access and web browsing restored
echo ===============================================================================
echo.
pause
