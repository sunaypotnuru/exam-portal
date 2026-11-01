#!/usr/bin/env bash
# =============================================================================
# UAI LAB EXAMINATIONS - WORKSTATION RESTORE for macOS and Linux (lab assistants)
# Undoes everything the kiosk launcher / security agent changes, if an exam was
# interrupted (power cut, crash, killed terminal). Safe to run at any time.
#   bash ./restore_workstation.sh        (asks for the administrator password)
# =============================================================================
set -u
OS_NAME="$(uname -s)"
echo "UAI Lab Examinations - restoring this workstation ($OS_NAME)..."
sudo -v || { echo "Administrator rights are required."; exit 1; }

# 1. stop kiosk browser + agent
pkill -f -- "--user-data-dir=$HOME/.uai_exam/kiosk_profile" >/dev/null 2>&1
sudo pkill -TERM -f "proctor_agent.py" >/dev/null 2>&1
sleep 2
sudo pkill -KILL -f "proctor_agent.py" >/dev/null 2>&1
sudo pkill -KILL -f "UAI Exam Virtual Keyboard" >/dev/null 2>&1

# 2. browser lock-down policies
if [ "$OS_NAME" = "Darwin" ]; then
    sudo rm -f "/Library/Managed Preferences/com.google.Chrome.plist" "/Library/Managed Preferences/com.microsoft.Edge.plist"
    sudo killall cfprefsd >/dev/null 2>&1
    # Mission Control / hot corners / trackpad gestures (user domain)
    for key in mcx-expose-disabled showMissionControlGestureEnabled wvous-tl-corner wvous-tr-corner wvous-bl-corner wvous-br-corner; do
        defaults delete com.apple.dock "$key" >/dev/null 2>&1
    done
    for dom in com.apple.AppleMultitouchTrackpad com.apple.driver.AppleBluetoothMultitouch.trackpad; do
        for key in TrackpadThreeFingerHorizSwipeGesture TrackpadFourFingerHorizSwipeGesture \
                   TrackpadThreeFingerVertSwipeGesture TrackpadFourFingerVertSwipeGesture \
                   TrackpadFourFingerPinchGesture TrackpadFiveFingerPinchGesture \
                   TrackpadTwoFingerFromRightEdgeSwipeGesture; do
            defaults write "$dom" "$key" -int 2 >/dev/null 2>&1
        done
    done
    defaults delete -g AppleEnableSwipeNavigateWithScrolls >/dev/null 2>&1
    killall Dock >/dev/null 2>&1
    killall cfprefsd >/dev/null 2>&1
    sudo security remove-trusted-cert -d "$HOME/.uai_exam/server_ca.crt" >/dev/null 2>&1
else
    for d in /etc/opt/chrome/policies/managed /etc/chromium/policies/managed /etc/chromium-browser/policies/managed \
             /etc/opt/edge/policies/managed /var/snap/chromium/current/policies/managed; do
        sudo rm -f "$d/uai_exam_lockdown.json"
    done
    if [ -f /usr/local/share/ca-certificates/uai-exam-ca.crt ]; then
        sudo rm -f /usr/local/share/ca-certificates/uai-exam-ca.crt && sudo update-ca-certificates --fresh >/dev/null 2>&1
    fi
    command -v certutil >/dev/null 2>&1 && certutil -d "sql:$HOME/.pki/nssdb" -D -n "UAI-Exam-CA" >/dev/null 2>&1
fi

# 3. temporary exam data
rm -rf "$HOME/.uai_exam"

echo "[DONE] Workstation restored. Log out and back in if the keyboard or Dock still behaves oddly."
