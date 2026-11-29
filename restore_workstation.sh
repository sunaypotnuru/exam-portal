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

REAL_USER="${SUDO_USER:-$(whoami)}"
REAL_HOME="$(eval echo "~$REAL_USER")"
run_as_user() {
    if [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != "root" ]; then
        if [ "$OS_NAME" = "Darwin" ]; then
            local uid
            uid="$(id -u "$REAL_USER" 2>/dev/null)"
            if [ -n "$uid" ] && command -v launchctl >/dev/null 2>&1; then
                launchctl asuser "$uid" sudo -u "$SUDO_USER" "$@"
            else
                sudo -u "$SUDO_USER" "$@"
            fi
        else
            local env_args=""
            [ -n "${DISPLAY:-}" ] && env_args="$env_args DISPLAY=$DISPLAY"
            [ -n "${WAYLAND_DISPLAY:-}" ] && env_args="$env_args WAYLAND_DISPLAY=$WAYLAND_DISPLAY"
            [ -n "${XAUTHORITY:-}" ] && env_args="$env_args XAUTHORITY=$XAUTHORITY"
            local uid
            uid="$(id -u "$REAL_USER" 2>/dev/null)"
            [ -z "${XDG_RUNTIME_DIR:-}" ] && [ -n "$uid" ] && [ -d "/run/user/$uid" ] && XDG_RUNTIME_DIR="/run/user/$uid"
            [ -n "${XDG_RUNTIME_DIR:-}" ] && env_args="$env_args XDG_RUNTIME_DIR=$XDG_RUNTIME_DIR"
            if [ -z "${DBUS_SESSION_BUS_ADDRESS:-}" ] && [ -n "$uid" ] && [ -S "/run/user/$uid/bus" ]; then
                DBUS_SESSION_BUS_ADDRESS="unix:path=/run/user/$uid/bus"
            fi
            [ -n "${DBUS_SESSION_BUS_ADDRESS:-}" ] && env_args="$env_args DBUS_SESSION_BUS_ADDRESS=$DBUS_SESSION_BUS_ADDRESS"
            # shellcheck disable=SC2086
            sudo -u "$SUDO_USER" env $env_args "$@"
        fi
    else
        "$@"
    fi
}

# 1. stop kiosk browser + agent
pkill -f -- "--user-data-dir=$REAL_HOME/.uai_exam/kiosk_profile" >/dev/null 2>&1
for agent_script in "proctor_agent.py" "proctor_agent_posix.py" "cross_platform_agent.py" "exam_proctor_agent"; do
    sudo pkill -TERM -f "$agent_script" >/dev/null 2>&1
done
sleep 2
for agent_script in "proctor_agent.py" "proctor_agent_posix.py" "cross_platform_agent.py" "exam_proctor_agent"; do
    sudo pkill -KILL -f "$agent_script" >/dev/null 2>&1
done
sudo pkill -KILL -f "UAI Exam Virtual Keyboard" >/dev/null 2>&1

# 2. browser lock-down policies
if [ "$OS_NAME" = "Darwin" ]; then
    sudo rm -f "/Library/Managed Preferences/com.google.Chrome.plist" "/Library/Managed Preferences/com.microsoft.Edge.plist"
    sudo killall cfprefsd >/dev/null 2>&1
    # Mission Control / hot corners / trackpad gestures (user domain)
    for key in mcx-expose-disabled showMissionControlGestureEnabled wvous-tl-corner wvous-tr-corner wvous-bl-corner wvous-br-corner; do
        run_as_user defaults delete com.apple.dock "$key" >/dev/null 2>&1
    done
    for dom in com.apple.AppleMultitouchTrackpad com.apple.driver.AppleBluetoothMultitouch.trackpad; do
        for key in TrackpadThreeFingerHorizSwipeGesture TrackpadFourFingerHorizSwipeGesture \
                   TrackpadThreeFingerVertSwipeGesture TrackpadFourFingerVertSwipeGesture \
                   TrackpadFourFingerPinchGesture TrackpadFiveFingerPinchGesture \
                   TrackpadTwoFingerFromRightEdgeSwipeGesture; do
            run_as_user defaults write "$dom" "$key" -int 2 >/dev/null 2>&1
        done
    done
    run_as_user defaults delete -g AppleEnableSwipeNavigateWithScrolls >/dev/null 2>&1
    run_as_user osascript -e 'set volume without output muted' >/dev/null 2>&1 || true
    killall -u "$REAL_USER" Dock cfprefsd >/dev/null 2>&1
    sudo security remove-trusted-cert -d "$REAL_HOME/.uai_exam/server_ca.crt" >/dev/null 2>&1
else
    for d in /etc/opt/chrome/policies/managed /etc/chromium/policies/managed /etc/chromium-browser/policies/managed \
             /etc/opt/edge/policies/managed /var/snap/chromium/current/policies/managed; do
        sudo rm -f "$d/uai_exam_lockdown.json"
    done
    if [ -f /usr/local/share/ca-certificates/uai-exam-ca.crt ]; then
        sudo rm -f /usr/local/share/ca-certificates/uai-exam-ca.crt && sudo update-ca-certificates --fresh >/dev/null 2>&1
    fi
    command -v certutil >/dev/null 2>&1 && run_as_user certutil -d "sql:$REAL_HOME/.pki/nssdb" -D -n "UAI-Exam-CA" >/dev/null 2>&1
    if command -v gsettings >/dev/null 2>&1; then
        run_as_user gsettings set org.gnome.desktop.peripherals.touchpad send-events 'enabled' >/dev/null 2>&1 || true
        run_as_user gsettings set org.gnome.desktop.peripherals.touchpad disable-while-typing false >/dev/null 2>&1 || true
        run_as_user gsettings set org.gnome.desktop.wm.preferences num-workspaces 4 >/dev/null 2>&1 || true
        run_as_user gsettings set org.gnome.shell.overrides dynamic-workspaces true >/dev/null 2>&1 || true
        run_as_user gsettings set org.gnome.shell.extensions.dash-to-dock dock-fixed true >/dev/null 2>&1 || true
    fi
    if command -v xinput >/dev/null 2>&1; then
        run_as_user xinput list 2>/dev/null | grep -iE 'touchpad|synps/2|trackpad|alps|elan' | grep -o 'id=[0-9]*' | cut -d= -f2 | while read -r dev_id; do
            [ -n "$dev_id" ] || continue
            run_as_user xinput set-prop "$dev_id" "Device Enabled" 1 >/dev/null 2>&1 || true
            run_as_user xinput set-prop "$dev_id" "libinput Tapping Enabled" 1 >/dev/null 2>&1 || true
            run_as_user xinput set-prop "$dev_id" "libinput Horizontal Scroll Enabled" 1 >/dev/null 2>&1 || true
            run_as_user xinput set-prop "$dev_id" "libinput Scroll Method Enabled" 1 0 0 >/dev/null 2>&1 || true
        done
    fi
    command -v wpctl >/dev/null 2>&1 && run_as_user wpctl set-mute @DEFAULT_AUDIO_SINK@ 0 >/dev/null 2>&1 || true
    command -v pactl >/dev/null 2>&1 && run_as_user pactl set-sink-mute @DEFAULT_SINK@ 0 >/dev/null 2>&1 || true
    amixer -c 0 set Master unmute 100% >/dev/null 2>&1 || true
    amixer -c 0 set Speaker unmute 100% >/dev/null 2>&1 || true
    amixer -c 0 set Headphone unmute 100% >/dev/null 2>&1 || true
fi

# 3. temporary exam data
rm -rf "$REAL_HOME/.uai_exam"

echo "[DONE] Workstation restored. Log out and back in if the keyboard or Dock still behaves oddly."
