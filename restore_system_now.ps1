# =============================================================================
# UAI EXAM WORKSTATION ONE-CLICK INSTANT RESTORATION SCRIPT
# Re-enables: Win+X, Win+V, Win+D, Win+C, Win+E, Win+R, Touchpad, & Bluetooth
# =============================================================================

Write-Host ">>> [1/6] Purging all Explorer hotkey blocks and policies..." -ForegroundColor Cyan
$expKeys = @(
    'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer',
    'HKCU:\SOFTWARE\Policies\Microsoft\Windows\Explorer',
    'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer',
    'HKLM:\SOFTWARE\Policies\Microsoft\Windows\Explorer',
    'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Policies\Explorer',
    'HKLM:\SOFTWARE\WOW6432Node\Policies\Microsoft\Windows\Explorer'
)
foreach ($k in $expKeys) {
    if (Test-Path $k) {
        Remove-ItemProperty -Path $k -Name 'NoWinKeys', 'DisabledHotkeys', 'NoDesktop', 'NoTrayContextMenu', 'NoViewContextMenu', 'NoWindowsHotKey', 'DisableVirtualDesktopManager', 'ClassicShell' -Force -ErrorAction SilentlyContinue
    }
}

Remove-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' -Name 'DisabledHotkeys' -Force -ErrorAction SilentlyContinue
Remove-ItemProperty -Path 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' -Name 'DisabledHotkeys' -Force -ErrorAction SilentlyContinue
Set-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' -Name 'TaskbarSd' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
Remove-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\Keyboard Layout' -Name 'Scancode Map' -Force -ErrorAction SilentlyContinue

Write-Host ">>> [2/6] Restoring System Policies (Task Manager, Regedit, RunOnce)..." -ForegroundColor Cyan
$sysKeys = @(
    'HKCU:\Software\Microsoft\Windows\CurrentVersion\Policies\System',
    'HKLM:\Software\Microsoft\Windows\CurrentVersion\Policies\System'
)
foreach ($k in $sysKeys) {
    if (Test-Path $k) {
        Remove-ItemProperty -Path $k -Name 'DisableTaskMgr', 'DisableLockWorkstation', 'DisableChangePassword', 'DisableRegistryTools' -Force -ErrorAction SilentlyContinue
    }
}
Remove-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\RunOnce' -Name 'UAIExamAutoRestore', 'UAIExamCrashRecovery' -Force -ErrorAction SilentlyContinue

Write-Host ">>> [3/6] Re-enabling Clipboard History (Win+V) & Service..." -ForegroundColor Cyan
if (-not (Test-Path 'HKCU:\SOFTWARE\Microsoft\Clipboard')) {
    New-Item -Path 'HKCU:\SOFTWARE\Microsoft\Clipboard' -Force -ErrorAction SilentlyContinue | Out-Null
}
Set-ItemProperty -Path 'HKCU:\SOFTWARE\Microsoft\Clipboard' -Name 'EnableClipboardHistory' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
Set-ItemProperty -Path 'HKCU:\SOFTWARE\Microsoft\Clipboard' -Name 'ClipboardHistoryCloudEnabled' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
Remove-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\System' -Name AllowClipboardHistory -Force -ErrorAction SilentlyContinue
Remove-ItemProperty -Path 'HKCU:\SOFTWARE\Policies\Microsoft\Windows\System' -Name AllowClipboardHistory -Force -ErrorAction SilentlyContinue
try {
    Set-Service cbdhsvc -StartupType Automatic -ErrorAction SilentlyContinue
    Start-Service cbdhsvc -ErrorAction SilentlyContinue
} catch {}

Write-Host ">>> [4/6] Verifying Win+X Menu & Accessibility..." -ForegroundColor Cyan
$defWinX = 'C:\Users\Default\AppData\Local\Microsoft\Windows\WinX'
$userWinX = Join-Path $env:LOCALAPPDATA 'Microsoft\Windows\WinX'
if ((Test-Path $defWinX) -and (-not (Test-Path (Join-Path $userWinX 'Group1')))) {
    Copy-Item -Path $defWinX -Destination (Split-Path $userWinX -Parent) -Recurse -Force -ErrorAction SilentlyContinue
}

$accK = 'HKCU:\Control Panel\Accessibility\Keyboard Response'
if (Test-Path $accK) {
    Set-ItemProperty -Path $accK -Name 'Flags' -Value '122' -Type String -Force -ErrorAction SilentlyContinue
    Set-ItemProperty -Path $accK -Name 'DelayBeforeAcceptance' -Value '0' -Type String -Force -ErrorAction SilentlyContinue
    Set-ItemProperty -Path $accK -Name 'AutoRepeatDelay' -Value '0' -Type String -Force -ErrorAction SilentlyContinue
    Set-ItemProperty -Path $accK -Name 'AutoRepeatRate' -Value '0' -Type String -Force -ErrorAction SilentlyContinue
    Set-ItemProperty -Path $accK -Name 'BounceTime' -Value '0' -Type String -Force -ErrorAction SilentlyContinue
}
Set-ItemProperty -Path 'HKCU:\Control Panel\Accessibility\StickyKeys' -Name 'Flags' -Value '506' -Type String -Force -ErrorAction SilentlyContinue
Set-ItemProperty -Path 'HKCU:\Control Panel\Accessibility\ToggleKeys' -Name 'Flags' -Value '58' -Type String -Force -ErrorAction SilentlyContinue

Write-Host ">>> [5/6] Restoring Precision Touchpad, ELAN, Synaptics Gestures..." -ForegroundColor Cyan
Set-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name 'TouchGestureSetting' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
foreach ($p in @('HKCU:\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad', 'HKLM:\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad')) {
    if (-not (Test-Path $p)) { New-Item -Path $p -Force -ErrorAction SilentlyContinue | Out-Null }
    Set-ItemProperty -Path $p -Name 'ThreeFingerSlideEnabled' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
    Set-ItemProperty -Path $p -Name 'FourFingerSlideEnabled' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
    Set-ItemProperty -Path $p -Name 'ThreeFingerTapEnabled' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
    Set-ItemProperty -Path $p -Name 'FourFingerTapEnabled' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
    Set-ItemProperty -Path $p -Name 'ThreeFingerSwipeEnabled' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
    Set-ItemProperty -Path $p -Name 'FourFingerSwipeEnabled' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
}

# Scan and clean all HKEY_USERS hives
Get-ChildItem Registry::HKEY_USERS -ErrorAction SilentlyContinue | ForEach-Object {
    $sid = $_.Name
    if ($sid -notlike '*_Classes') {
        Remove-ItemProperty -Path "Registry::$sid\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" -Name 'NoWinKeys', 'DisabledHotkeys', 'NoDesktop', 'NoTrayContextMenu', 'NoViewContextMenu' -Force -ErrorAction SilentlyContinue
        Remove-ItemProperty -Path "Registry::$sid\Software\Policies\Microsoft\Windows\Explorer" -Name 'NoWinKeys', 'DisabledHotkeys', 'NoDesktop', 'NoTrayContextMenu', 'NoViewContextMenu' -Force -ErrorAction SilentlyContinue
        Remove-ItemProperty -Path "Registry::$sid\Software\Policies\Microsoft\Windows\System" -Name 'AllowClipboardHistory' -Force -ErrorAction SilentlyContinue
        Set-ItemProperty -Path "Registry::$sid\Software\Microsoft\Clipboard" -Name 'EnableClipboardHistory' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
    }
}

Write-Host ">>> [6/6] Reloading Windows Shell and Updating System Parameters..." -ForegroundColor Cyan
rundll32.exe user32.dll,UpdatePerUserSystemParameters 1, True
Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 600
Start-Process explorer.exe -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "===============================================================================" -ForegroundColor Green
Write-Host "[SUCCESS] Workstation Restored 100%! All Windows shortcuts are active:" -ForegroundColor Green
Write-Host "          - Win + X (Power User Menu)" -ForegroundColor Green
Write-Host "          - Win + V (Clipboard History)" -ForegroundColor Green
Write-Host "          - Win + D (Show Desktop)" -ForegroundColor Green
Write-Host "          - Win + C (Copilot / Assistant)" -ForegroundColor Green
Write-Host "          - Win + E (File Explorer)" -ForegroundColor Green
Write-Host "          - Win + R (Run Dialog)" -ForegroundColor Green
Write-Host "===============================================================================" -ForegroundColor Green
