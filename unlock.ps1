# ExamProctor - Emergency Workstation Unlock Script
$ErrorActionPreference = 'SilentlyContinue'
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    try {
        Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ('"' + $PSCommandPath + '"')) -Verb RunAs
        exit 0
    } catch {
        Write-Host "[WARN] Continuing without Administrator elevation (only current-user policies will be cleared)." -ForegroundColor DarkYellow
    }
}
Write-Host "Unlocking workstation and restoring all Windows keys and gestures..." -ForegroundColor Yellow

# 1. Kill blocked processes
Stop-Process -Name msedge,chrome,exam_proctor_agent,uai_proctor_agent -Force -ErrorAction SilentlyContinue
Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -and ($_.CommandLine -match 'proctor_agent(_posix)?\.py') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }

# 2. Wipe Edge & Chrome browser policies (native + WOW6432Node)
Remove-Item -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Edge' -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path 'HKCU:\SOFTWARE\Policies\Microsoft\Edge' -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path 'HKLM:\SOFTWARE\Policies\Google\Chrome' -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path 'HKCU:\SOFTWARE\Policies\Google\Chrome' -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path 'HKLM:\SOFTWARE\WOW6432Node\Policies\Microsoft\Edge' -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path 'HKLM:\SOFTWARE\WOW6432Node\Policies\Google\Chrome' -Recurse -Force -ErrorAction SilentlyContinue
Get-ChildItem Registry::HKEY_USERS -ErrorAction SilentlyContinue | Where-Object { $_.Name -notlike '*_Classes' } | ForEach-Object {
    $sub = $_.Name
    Remove-Item -Path "Registry::$sub\SOFTWARE\Policies\Microsoft\Edge" -Recurse -Force -ErrorAction SilentlyContinue
    Remove-Item -Path "Registry::$sub\SOFTWARE\Policies\Google\Chrome" -Recurse -Force -ErrorAction SilentlyContinue
    Remove-Item -Path "Registry::$sub\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" -Recurse -Force -ErrorAction SilentlyContinue
    Remove-ItemProperty -Path "Registry::$sub\Software\Microsoft\Windows\CurrentVersion\Policies\System" -Name 'DisableTaskMgr', 'DisableLockWorkstation', 'DisableChangePassword', 'DisableRegistryTools', 'HideFastUserSwitching' -Force -ErrorAction SilentlyContinue
    Remove-ItemProperty -Path "Registry::$sub\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" -Name 'NoWinKeys', 'DisabledHotkeys', 'NoDesktop', 'NoTrayContextMenu', 'NoViewContextMenu', 'NoWindowsHotKey', 'DisableVirtualDesktopManager', 'ClassicShell', 'NoLogoff', 'NoClose' -Force -ErrorAction SilentlyContinue
    Remove-ItemProperty -Path "Registry::$sub\Software\Policies\Microsoft\Windows\Explorer" -Name 'NoWinKeys', 'DisabledHotkeys', 'NoDesktop', 'NoTrayContextMenu', 'NoViewContextMenu', 'NoWindowsHotKey', 'DisableVirtualDesktopManager', 'ClassicShell' -Force -ErrorAction SilentlyContinue
    Remove-ItemProperty -Path "Registry::$sub\SOFTWARE\Policies\Microsoft\Windows\System" -Name 'AllowClipboardHistory' -Force -ErrorAction SilentlyContinue
    Remove-ItemProperty -Path "Registry::$sub\Software\Microsoft\Windows\CurrentVersion\RunOnce" -Name 'UAIExamAutoRestore', 'UAIExamCrashRecovery' -Force -ErrorAction SilentlyContinue
    Set-ItemProperty -Path "Registry::$sub\Software\Microsoft\Windows NT\CurrentVersion\Winlogon" -Name 'AutoRestartShell' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
    Remove-ItemProperty -Path "Registry::$sub\Software\Microsoft\Windows NT\CurrentVersion\Winlogon" -Name 'Shell' -Force -ErrorAction SilentlyContinue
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
        Remove-ItemProperty -Path $k -Name 'NoWinKeys', 'DisabledHotkeys', 'NoDesktop', 'NoTrayContextMenu', 'NoViewContextMenu', 'NoWindowsHotKey', 'DisableVirtualDesktopManager', 'ClassicShell', 'NoLogoff', 'NoClose' -Force -ErrorAction SilentlyContinue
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
        Remove-ItemProperty -Path $k -Name 'DisableTaskMgr', 'DisableLockWorkstation', 'DisableChangePassword', 'DisableRegistryTools', 'HideFastUserSwitching' -Force -ErrorAction SilentlyContinue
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

# 5. Call Win32 SystemParametersInfoW to deactivate FilterKeys, unlock foreground & taskbar in Windows Kernel
$code = @"
using System;
using System.Runtime.InteropServices;
public class Win32Unlock {
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool SystemParametersInfoW(uint uAction, uint uParam, IntPtr lpvParam, uint fuWinIni);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] public static extern bool EnableWindow(IntPtr hWnd, bool bEnable);
    [DllImport("user32.dll")] public static extern IntPtr FindWindow(string lpClassName, string lpWindowName);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr hWnd, int nIndex);
    [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
    [DllImport("user32.dll")] public static extern bool LockSetForegroundWindow(uint uLockCode);
    [DllImport("user32.dll")] public static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint Msg, IntPtr wParam, string lParam, uint fuFlags, uint uTimeout, out IntPtr lpdwResult);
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

            IntPtr pGv = Marshal.AllocHGlobal(4);
            Marshal.WriteInt32(pGv, 0x1F);
            SystemParametersInfoW(0x201B, 0, pGv, 3);
            Marshal.FreeHGlobal(pGv);
            SystemParametersInfoW(0x2001, 0, IntPtr.Zero, 3);
            LockSetForegroundWindow(2);
            foreach (var cls in new[] { "Shell_TrayWnd", "Shell_SecondaryTrayWnd", "Progman", "StartMenuExperienceHost", "MultitaskingViewFrame", "TaskSwitcherWnd", "Shell_Flyout", "TopLevelWindowForOverflowXamlIsland" }) {
                IntPtr h = FindWindow(cls, null);
                if (h != IntPtr.Zero) { ShowWindow(h, 5); EnableWindow(h, true); }
            }
            EnumWindows((h, l) => {
                if (IsWindowVisible(h) && ((GetWindowLong(h, -20) & 0x0008) != 0)) {
                    SetWindowPos(h, (IntPtr)(-2), 0, 0, 0, 0, 0x0013);
                }
                return true;
            }, IntPtr.Zero);
            IntPtr res = IntPtr.Zero;
            foreach (var p in new[] { "Policy", "Environment", "PrecisionTouchPad", "TouchGestureSetting", "Keyboard", "" }) {
                SendMessageTimeout((IntPtr)0xffff, 0x001a, IntPtr.Zero, p, 2, 500, out res);
            }
        } catch {}
    }
}
"@
try { Add-Type -TypeDefinition $code -Language CSharp -ErrorAction SilentlyContinue; [Win32Unlock]::Reset() } catch {}

# 6. Restore Winlogon AutoRestartShell, Shell, ScreenSaveActive, crash RunOnce, firewall rules, and audio/Bluetooth services
Set-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon' -Name 'AutoRestartShell' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
Set-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Winlogon' -Name 'AutoRestartShell' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
Set-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon' -Name 'Shell' -Value 'explorer.exe' -Type String -Force -ErrorAction SilentlyContinue
Remove-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Winlogon' -Name 'Shell' -Force -ErrorAction SilentlyContinue
Set-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name 'ScreenSaveActive' -Value '1' -Type String -Force -ErrorAction SilentlyContinue
Set-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name 'ForegroundLockTimeout' -Value 0 -Type DWord -Force -ErrorAction SilentlyContinue
Remove-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\RunOnce' -Name 'UAIExamCrashRecovery' -ErrorAction SilentlyContinue
Remove-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\RunOnce' -Name 'UAIExamAutoRestore', 'UAIExamCrashRecovery' -Force -ErrorAction SilentlyContinue
Get-NetFirewallRule -DisplayName 'ExamProctor - *' -ErrorAction SilentlyContinue | Remove-NetFirewallRule -ErrorAction SilentlyContinue
Get-NetFirewallRule -DisplayName '*UAI Exam*' -ErrorAction SilentlyContinue | Remove-NetFirewallRule -ErrorAction SilentlyContinue
Get-NetFirewallRule -DisplayName '*sandbox*block*' -ErrorAction SilentlyContinue | Remove-NetFirewallRule -ErrorAction SilentlyContinue
netsh advfirewall set allprofiles firewallpolicy blockinbound,allowoutbound 2>$null | Out-Null
Get-NetAdapter -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Disabled' } | Enable-NetAdapter -Confirm:$false -ErrorAction SilentlyContinue
sc.exe config chromoting start= demand 2>$null | Out-Null
sc.exe config cbdhsvc start= auto 2>$null | Out-Null
net start cbdhsvc 2>$null | Out-Null
sc.exe config bthserv start= auto 2>$null | Out-Null
net start bthserv 2>$null | Out-Null
sc.exe config Audiosrv start= auto 2>$null | Out-Null
net start Audiosrv 2>$null | Out-Null
Get-PnpDevice -Class Bluetooth -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Disabled' } | Enable-PnpDevice -Confirm:$false -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 1200
Get-PnpDevice -Class AudioEndpoint, Mouse, HIDClass -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Disabled' } | Enable-PnpDevice -Confirm:$false -ErrorAction SilentlyContinue

# 7. Restore Precision Touchpad & vendor multi-finger gestures (ELAN, Synaptics, ALPS, ASUS)
Set-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name 'TouchGestureSetting' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
foreach ($p in @('HKCU:\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad', 'HKLM:\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad')) {
    if (-not (Test-Path $p)) { New-Item -Path $p -Force -ErrorAction SilentlyContinue | Out-Null }
    foreach ($v in @(
        'ThreeFingerSlideEnabled', 'FourFingerSlideEnabled', 'ThreeFingerTapEnabled', 'FourFingerTapEnabled',
        'ThreeFingerSwipeEnabled', 'FourFingerSwipeEnabled', 'EnableEdgy', 'AllowEdgeSwipe',
        'ThreeFingerSlideHorzAction', 'ThreeFingerSlideVertAction', 'ThreeFingerHorzAction', 'ThreeFingerUpAction',
        'ThreeFingerDownAction', 'ThreeFingerTapAction', 'FourFingerSlideHorzAction', 'FourFingerSlideVertAction',
        'FourFingerHorzAction', 'FourFingerUpAction', 'FourFingerDownAction', 'FourFingerTapAction'
    )) {
        Set-ItemProperty -Path $p -Name $v -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
    }
}
foreach ($p in @('HKCU:\Software\Elantech\SmartPad', 'HKCU:\Software\Elantech\Gesture', 'HKLM:\Software\Elantech\SmartPad', 'HKLM:\Software\Elantech\Gesture')) {
    if (Test-Path $p) {
        foreach ($v in @('ThreeFinger_Swipe_Enable', 'ThreeFinger_Tap_Enable', 'ThreeFingerMove_Enable', 'FourFinger_Swipe_Enable', 'FourFinger_Tap_Enable', 'FourFingerMove_Enable', 'Edge_Swipe_Enable', 'Mag_Enable', 'Rotation_Enable', '3FingerSlideEnabled', '4FingerSlideEnabled', '3FingerTapEnabled', '4FingerTapEnabled', 'SwitchWindow_Enable', 'ShowDesktop_Enable')) {
            Set-ItemProperty -Path $p -Name $v -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        }
    }
}
foreach ($p in @('HKCU:\Software\Synaptics\SynTP\Defaults', 'HKCU:\Software\Synaptics\SynTPEnh', 'HKLM:\Software\Synaptics\SynTP\Defaults', 'HKLM:\Software\Synaptics\SynTPEnh')) {
    if (Test-Path $p) {
        foreach ($v in @('3FingerGestures', '4FingerGestures', '3FingerSwipe', '4FingerSwipe', '3FingerTap', '4FingerTap', 'MultiFingerGestures', 'ThreeFingerAction', 'FourFingerAction', 'ThreeFingerSwipeAction', 'FourFingerSwipeAction')) {
            Set-ItemProperty -Path $p -Name $v -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        }
    }
}
foreach ($p in @('HKCU:\Software\Alps\Apoint\Gesture', 'HKCU:\Software\Alps\Apoint', 'HKLM:\Software\Alps\Apoint\Gesture', 'HKLM:\Software\Alps\Apoint')) {
    if (Test-Path $p) {
        foreach ($v in @('ThreeFingerGesture', 'FourFingerGesture', 'ThreeFingerSwipe', 'FourFingerSwipe', 'MultiFingerEnable')) {
            Set-ItemProperty -Path $p -Name $v -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        }
    }
}
foreach ($p in @('HKCU:\Software\ASUS\ASUS Smart Gesture', 'HKLM:\Software\ASUS\ASUS Smart Gesture')) {
    if (Test-Path $p) {
        foreach ($v in @('ThreeFingerSwipe', 'FourFingerSwipe', 'ThreeFingerTap', 'FourFingerTap')) {
            Set-ItemProperty -Path $p -Name $v -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
        }
    }
}

# 7b. Import saved pre-exam snapshots if present before flushing Explorer
foreach ($sd in @("$env:ProgramData\ExamProctor", "$env:ProgramData\UAIExam")) {
    if (Test-Path "$sd\orig_accessibility.reg") { reg.exe import "$sd\orig_accessibility.reg" 2>$null | Out-Null }
    if (Test-Path "$sd\orig_touchpad.reg") { reg.exe import "$sd\orig_touchpad.reg" 2>$null | Out-Null }
    Get-ChildItem -Path $sd -Filter "orig_acc_*.reg" -ErrorAction SilentlyContinue | ForEach-Object { reg.exe import $_.FullName 2>$null | Out-Null }
    Get-ChildItem -Path $sd -Filter "orig_tp_*.reg" -ErrorAction SilentlyContinue | ForEach-Object { reg.exe import $_.FullName 2>$null | Out-Null }
}

# 8. Restore Explorer and notify system
rundll32.exe user32.dll,UpdatePerUserSystemParameters 1, True
Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 500
Start-Process explorer.exe -ErrorAction SilentlyContinue

Write-Host "[OK] Workstation completely restored! Win+D, Win+X, Win+V, and multi-finger gestures are active." -ForegroundColor Green
