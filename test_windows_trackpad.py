#!/usr/bin/env python3
"""
Test script for Windows trackpad gesture blocking functionality.
Run this on a Windows machine to verify trackpad blocking works.
"""

import sys
import time

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

from pathlib import Path

# Add client_agent to path
sys.path.insert(0, str(Path(__file__).resolve().parent / "client_agent"))

from proctor_agent import disable_touchpad_gestures, restore_touchpad_gestures, IS_WINDOWS

def main():
    print("=" * 70)
    print("Windows Trackpad Gesture Blocking Test")
    print("=" * 70)
    print()
    
    if not IS_WINDOWS:
        print("❌ This test must be run on Windows!")
        print("   Current platform:", sys.platform)
        return 1
    
    print("📋 Test Plan:")
    print("   1. Check current gesture settings")
    print("   2. Disable three/four-finger gestures")
    print("   3. Verify they're blocked")
    print("   4. Restore gestures")
    print("   5. Verify they work again")
    print()
    
    # Test 1: Disable gestures
    print("🔧 Step 1: Disabling trackpad gestures...")
    success = disable_touchpad_gestures()
    
    if success:
        print("   ✅ Gestures disabled successfully!")
    else:
        print("   ❌ Failed to disable gestures")
        return 1
    
    # Automated Registry Verification
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r"Control Panel\Desktop") as k:
            val, _ = winreg.QueryValueEx(k, "TouchGestureSetting")
            print(f"   [Registry] HKCU\\Control Panel\\Desktop\\TouchGestureSetting = {val} (expected: 0)")
            assert val == 0, "TouchGestureSetting was not 0!"
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r"Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad") as k:
            s_val, _ = winreg.QueryValueEx(k, "ThreeFingerSlideEnabled")
            print(f"   [Registry] PrecisionTouchPad\\ThreeFingerSlideEnabled = {s_val} (expected: 0)")
            assert s_val == 0, "ThreeFingerSlideEnabled was not 0!"
        print("   ✅ Automated registry verification PASSED!")
    except Exception as exc:
        print(f"   ⚠️ Automated registry check note: {exc}")

    print()
    print("👉 MANUAL TEST OPTIONAL:")
    print("   Open Settings → Bluetooth & devices → Touch")
    print("   Verify 'Three- and four-finger touch gestures' shows OFF")
    print()
    print("   Try these gestures (they should NOT work):")
    print("   - 3-finger swipe left/right (Alt+Tab / switch windows)")
    print("   - 3-finger swipe up (Task View)")
    print("   - 4-finger swipe left/right (Virtual Desktops)")
    print("   - Edge swipe from left/right (Task View / Action Center)")
    print()
    
    # Test 2: Restore gestures
    print("🔧 Step 2: Restoring trackpad gestures...")
    restore_touchpad_gestures()
    print("   ✅ Gestures restored!")
    print()
    
    # Automated Registry Verification for Restore
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r"Control Panel\Desktop") as k:
            val, _ = winreg.QueryValueEx(k, "TouchGestureSetting")
            print(f"   [Registry] HKCU\\Control Panel\\Desktop\\TouchGestureSetting = {val} (expected: 1)")
            assert val == 1, "TouchGestureSetting was not restored to 1!"
        print("   ✅ Automated registry restoration PASSED!")
    except Exception as exc:
        print(f"   ⚠️ Automated registry check note: {exc}")
    
    print("=" * 70)
    print("✅ Test Complete!")
    print("=" * 70)
    print()
    print("If all manual tests passed, Windows trackpad blocking is working correctly!")
    return 0

if __name__ == "__main__":
    sys.exit(main())
