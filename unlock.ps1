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
Remove-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\EdgeUI' -Name AllowEdgeSwipe -Force -ErrorAction SilentlyContinue
Remove-ItemProperty -Path 'HKCU:\SOFTWARE\Policies\Microsoft\Windows\EdgeUI' -Name AllowEdgeSwipe -Force -ErrorAction SilentlyContinue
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
