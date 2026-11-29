# UAI Exam - Emergency Workstation Unlock Script
Write-Host "Unlocking workstation and restoring all Windows keys and gestures..." -ForegroundColor Yellow

# 1. Kill blocked processes
Stop-Process -Name msedge,chrome,exam_proctor_agent,uai_proctor_agent -Force -ErrorAction SilentlyContinue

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

# 3. Restore Windows system policies & hotkey policies
$expKeys = @(
    'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer',
    'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer',
    'HKCU:\SOFTWARE\Policies\Microsoft\Windows\Explorer',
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

$sysKeys = @(
    'HKCU:\Software\Microsoft\Windows\CurrentVersion\Policies\System',
    'HKLM:\Software\Microsoft\Windows\CurrentVersion\Policies\System'
)
foreach ($k in $sysKeys) {
    if (Test-Path $k) {
        Remove-ItemProperty -Path $k -Name 'DisableTaskMgr', 'DisableLockWorkstation', 'DisableChangePassword', 'DisableRegistryTools' -Force -ErrorAction SilentlyContinue
    }
}

# Re-enable Clipboard History (Win+V) explicitly
if (-not (Test-Path 'HKCU:\SOFTWARE\Microsoft\Clipboard')) {
    New-Item -Path 'HKCU:\SOFTWARE\Microsoft\Clipboard' -Force -ErrorAction SilentlyContinue | Out-Null
}
Set-ItemProperty -Path 'HKCU:\SOFTWARE\Microsoft\Clipboard' -Name 'EnableClipboardHistory' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
Set-ItemProperty -Path 'HKCU:\SOFTWARE\Microsoft\Clipboard' -Name 'ClipboardHistoryCloudEnabled' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
Remove-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\System' -Name AllowClipboardHistory -Force -ErrorAction SilentlyContinue
Remove-ItemProperty -Path 'HKCU:\SOFTWARE\Policies\Microsoft\Windows\System' -Name AllowClipboardHistory -Force -ErrorAction SilentlyContinue
Remove-Item -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\EdgeUI' -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path 'HKCU:\Software\Policies\Microsoft\Windows\EdgeUI' -Recurse -Force -ErrorAction SilentlyContinue

# Verify WinX shortcut folders exist
$defWinX = 'C:\Users\Default\AppData\Local\Microsoft\Windows\WinX'
$userWinX = Join-Path $env:LOCALAPPDATA 'Microsoft\Windows\WinX'
if ((Test-Path $defWinX) -and (-not (Test-Path (Join-Path $userWinX 'Group1')))) {
    Copy-Item -Path $defWinX -Destination (Split-Path $userWinX -Parent) -Recurse -Force -ErrorAction SilentlyContinue
}

# Start Clipboard user service
try {
    Set-Service cbdhsvc -StartupType Automatic -ErrorAction SilentlyContinue
    Start-Service cbdhsvc -ErrorAction SilentlyContinue
} catch {}

# 4. Turn off FilterKeys / StickyKeys in registry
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

# 5. Call Win32 SystemParametersInfoW to deactivate FilterKeys in Windows Kernel
$code = @"
using System;
using System.Runtime.InteropServices;
public class Win32Unlock {
    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool SystemParametersInfoW(uint uAction, uint uParam, IntPtr lpvParam, uint fuWinIni);
    [StructLayout(LayoutKind.Sequential)]
    public struct FILTERKEYS { public uint cbSize; public uint dwFlags; public uint iWaitMSec; public uint iDelayMSec; public uint iRepeatMSec; public uint iBounceMSec; }
    [StructLayout(LayoutKind.Sequential)]
    public struct STICKYKEYS { public uint cbSize; public uint dwFlags; }
    [StructLayout(LayoutKind.Sequential)]
    public struct TOGGLEKEYS { public uint cbSize; public uint dwFlags; }
    public static void Reset() {
        try {
            FILTERKEYS fk = new FILTERKEYS();
            fk.cbSize = (uint)Marshal.SizeOf(typeof(FILTERKEYS));
            fk.dwFlags = 0; fk.iWaitMSec = 0; fk.iDelayMSec = 0; fk.iRepeatMSec = 0; fk.iBounceMSec = 0;
            IntPtr pFk = Marshal.AllocHGlobal(Marshal.SizeOf(typeof(FILTERKEYS)));
            Marshal.StructureToPtr(fk, pFk, false);
            SystemParametersInfoW(0x0033, (uint)Marshal.SizeOf(typeof(FILTERKEYS)), pFk, 3);
            Marshal.FreeHGlobal(pFk);

            STICKYKEYS sk = new STICKYKEYS();
            sk.cbSize = (uint)Marshal.SizeOf(typeof(STICKYKEYS));
            sk.dwFlags = 506;
            IntPtr pSk = Marshal.AllocHGlobal(Marshal.SizeOf(typeof(STICKYKEYS)));
            Marshal.StructureToPtr(sk, pSk, false);
            SystemParametersInfoW(0x003B, (uint)Marshal.SizeOf(typeof(STICKYKEYS)), pSk, 3);
            Marshal.FreeHGlobal(pSk);

            TOGGLEKEYS tk = new TOGGLEKEYS();
            tk.cbSize = (uint)Marshal.SizeOf(typeof(TOGGLEKEYS));
            tk.dwFlags = 58;
            IntPtr pTk = Marshal.AllocHGlobal(Marshal.SizeOf(typeof(TOGGLEKEYS)));
            Marshal.StructureToPtr(tk, pTk, false);
            SystemParametersInfoW(0x0035, (uint)Marshal.SizeOf(typeof(TOGGLEKEYS)), pTk, 3);
            Marshal.FreeHGlobal(pTk);
        } catch {}
    }
}
"@
try { Add-Type -TypeDefinition $code -Language CSharp -ErrorAction SilentlyContinue; [Win32Unlock]::Reset() } catch {}

# 6. Restore Winlogon AutoRestartShell, crash RunOnce, firewall rules, and audio/Bluetooth services
Set-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon' -Name 'AutoRestartShell' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
Remove-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\RunOnce' -Name 'UAIExamCrashRecovery' -ErrorAction SilentlyContinue
Get-NetFirewallRule -DisplayName '*UAI Exam*' -ErrorAction SilentlyContinue | Remove-NetFirewallRule -ErrorAction SilentlyContinue
netsh advfirewall set allprofiles firewallpolicy blockinbound,allowoutbound 2>$null | Out-Null
sc.exe config cbdhsvc start= auto 2>$null | Out-Null
net start cbdhsvc 2>$null | Out-Null
net start bthserv 2>$null | Out-Null
net start Audiosrv 2>$null | Out-Null
Get-PnpDevice -Class Bluetooth, AudioEndpoint -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Disabled' } | Enable-PnpDevice -Confirm:$false -ErrorAction SilentlyContinue

# 7. Restore Precision Touchpad & Multi-finger gestures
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

# 7. Restore Explorer and notify system
rundll32.exe user32.dll,UpdatePerUserSystemParameters 1, True
Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 500
Start-Process explorer.exe -ErrorAction SilentlyContinue

Write-Host "[OK] Workstation completely restored! Win+D, Win+X, Win+V, and multi-finger gestures are active." -ForegroundColor Green
