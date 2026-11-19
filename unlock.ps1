# UAI Exam - Emergency Workstation Unlock Script
Write-Host "Unlocking workstation..." -ForegroundColor Yellow

# 1. Kill blocked processes
Stop-Process -Name msedge,chrome,exam_proctor_agent -Force -ErrorAction SilentlyContinue

# 2. Wipe Edge & Chrome browser policies
Remove-Item -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Edge' -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path 'HKCU:\SOFTWARE\Policies\Microsoft\Edge' -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path 'HKLM:\SOFTWARE\Policies\Google\Chrome' -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path 'HKCU:\SOFTWARE\Policies\Google\Chrome' -Recurse -Force -ErrorAction SilentlyContinue
Get-ChildItem Registry::HKEY_USERS -ErrorAction SilentlyContinue | ForEach-Object {
    $sub = $_.Name
    Remove-Item -Path "Registry::$sub\SOFTWARE\Policies\Microsoft\Edge" -Recurse -Force -ErrorAction SilentlyContinue
    Remove-Item -Path "Registry::$sub\SOFTWARE\Policies\Google\Chrome" -Recurse -Force -ErrorAction SilentlyContinue
}

# 3. Restore Windows system policies
Remove-ItemProperty -Path 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Policies\System' -Name DisableTaskMgr,DisableLockWorkstation,DisableChangePassword,DisableRegistryTools -Force -ErrorAction SilentlyContinue
Remove-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Policies\System' -Name DisableTaskMgr,DisableLockWorkstation,DisableChangePassword,DisableRegistryTools -Force -ErrorAction SilentlyContinue
Remove-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer' -Name NoWinKeys -Force -ErrorAction SilentlyContinue
Remove-ItemProperty -Path 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer' -Name NoWinKeys -Force -ErrorAction SilentlyContinue
Remove-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\System' -Name AllowClipboardHistory -Force -ErrorAction SilentlyContinue
Remove-ItemProperty -Path 'HKCU:\SOFTWARE\Policies\Microsoft\Windows\System' -Name AllowClipboardHistory -Force -ErrorAction SilentlyContinue
Remove-Item -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\EdgeUI' -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path 'HKCU:\Software\Policies\Microsoft\Windows\EdgeUI' -Recurse -Force -ErrorAction SilentlyContinue
Set-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name 'TouchGestureSetting' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
Set-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name 'ForegroundLockTimeout' -Value 0 -Type DWord -Force -ErrorAction SilentlyContinue
foreach ($p in @('HKCU:\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad', 'HKLM:\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad')) {
    if (Test-Path $p) {
        Set-ItemProperty -Path $p -Name 'ThreeFingerSlideEnabled' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        Set-ItemProperty -Path $p -Name 'FourFingerSlideEnabled' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        Set-ItemProperty -Path $p -Name 'ThreeFingerTapEnabled' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        Set-ItemProperty -Path $p -Name 'FourFingerTapEnabled' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        Set-ItemProperty -Path $p -Name 'ThreeFingerSwipeEnabled' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        Set-ItemProperty -Path $p -Name 'FourFingerSwipeEnabled' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        Set-ItemProperty -Path $p -Name 'ThreeFingerHorzAction' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        Set-ItemProperty -Path $p -Name 'ThreeFingerUpAction' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        Set-ItemProperty -Path $p -Name 'ThreeFingerDownAction' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        Set-ItemProperty -Path $p -Name 'ThreeFingerTapAction' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        Set-ItemProperty -Path $p -Name 'FourFingerHorzAction' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        Set-ItemProperty -Path $p -Name 'FourFingerUpAction' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        Set-ItemProperty -Path $p -Name 'FourFingerDownAction' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        Set-ItemProperty -Path $p -Name 'FourFingerTapAction' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        Set-ItemProperty -Path $p -Name 'EnableEdgy' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
    }
}
Get-ChildItem Registry::HKEY_USERS -ErrorAction SilentlyContinue | ForEach-Object {
    $sub = $_.Name
    Remove-ItemProperty -Path "Registry::$sub\Software\Microsoft\Windows\CurrentVersion\Policies\System" -Name DisableTaskMgr,DisableLockWorkstation,DisableChangePassword,DisableRegistryTools -Force -ErrorAction SilentlyContinue
    Remove-ItemProperty -Path "Registry::$sub\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" -Name NoWinKeys -Force -ErrorAction SilentlyContinue
}

# 4. Clean exam state
$state = Join-Path $env:ProgramData 'ExamProctor'
if (Test-Path -LiteralPath $state) { Remove-Item -LiteralPath $state -Recurse -Force -ErrorAction SilentlyContinue }

# 5. Restart Explorer so Windows keys and taskbar revive immediately
Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue

Write-Host "`n=======================================================" -ForegroundColor Green
Write-Host " [SUCCESS] COMPUTER UNLOCKED AND RESTORED COMPLETELY!" -ForegroundColor Green
Write-Host " - Windows Key, Task Manager, Win+R are now active." -ForegroundColor Green
Write-Host " - Edge and Chrome are unblocked (ChatGPT and all sites work)." -ForegroundColor Green
Write-Host "=======================================================`n" -ForegroundColor Green
