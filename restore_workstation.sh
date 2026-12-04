#!/usr/bin/env bash
# =============================================================================
# UAI LAB EXAMINATIONS - WORKSTATION RESTORE for macOS and Linux (lab assistants)
# Undoes everything the kiosk launcher / security agent changes, if an exam was
# interrupted (power cut, crash, killed terminal). Safe to run at any time.
#   bash ./restore_workstation.sh        (asks for the administrator password)
# =============================================================================
set -u
KEEP_LOGS=0
FORCE_RESTORE=0
for arg in "$@"; do
    case "$arg" in
        --keep-logs) KEEP_LOGS=1 ;;
        --force)     FORCE_RESTORE=1 ;;
    esac
done
OS_NAME="$(uname -s)"
echo "UAI Lab Examinations - restoring this workstation ($OS_NAME)..."

if [ "$FORCE_RESTORE" -eq 0 ] && command -v pgrep >/dev/null 2>&1; then
    if pgrep -f "(exam_proctor_agent|[Pp]ython[0-9.]*[[:space:]]+.*(proctor_agent|cross_platform_agent)\.py)" >/dev/null 2>&1; then
        echo "[ERROR] An exam security agent appears to be actively running."
        echo "        Refusing to tear down a live exam session without --force."
        echo "        Close the exam normally, or re-run:  bash ./restore_workstation.sh --force"
        exit 1
    fi
fi

sudo -v || { echo "Administrator rights are required."; exit 1; }

REAL_USER="${SUDO_USER:-}"
if [ -z "$REAL_USER" ] || [ "$REAL_USER" = "root" ]; then
    if [ "$OS_NAME" = "Darwin" ]; then
        REAL_USER="$(stat -f %Su /dev/console 2>/dev/null || logname 2>/dev/null || whoami)"
    else
        REAL_USER="$(logname 2>/dev/null || who | awk 'NR==1{print $1}' || whoami)"
    fi
fi
REAL_HOME="$(eval echo "~$REAL_USER")"
run_as_user() {
    if [ "$(id -u)" -eq 0 ] && [ -n "$REAL_USER" ] && [ "$REAL_USER" != "root" ]; then
        if [ "$OS_NAME" = "Darwin" ]; then
            local uid
            uid="$(id -u "$REAL_USER" 2>/dev/null)"
            if [ -n "$uid" ] && command -v launchctl >/dev/null 2>&1; then
                launchctl asuser "$uid" sudo -u "$REAL_USER" "$@"
            else
                sudo -u "$REAL_USER" "$@"
            fi
        else
            local -a env_args=()
            local disp xauth uid
            uid="$(id -u "$REAL_USER" 2>/dev/null || echo "")"
            disp="${DISPLAY:-}"
            if [ -z "$disp" ] && [ -d /tmp/.X11-unix ]; then
                for sock in /tmp/.X11-unix/X*; do
                    [ -S "$sock" ] && { disp=":${sock##*/X}"; break; }
                done
            fi
            [ -n "$disp" ] && env_args+=("DISPLAY=$disp")
            [ -n "${WAYLAND_DISPLAY:-}" ] && env_args+=("WAYLAND_DISPLAY=$WAYLAND_DISPLAY")
            xauth="${XAUTHORITY:-$REAL_HOME/.Xauthority}"
            [ -e "$xauth" ] && env_args+=("XAUTHORITY=$xauth")
            [ -z "${XDG_RUNTIME_DIR:-}" ] && [ -n "$uid" ] && [ -d "/run/user/$uid" ] && XDG_RUNTIME_DIR="/run/user/$uid"
            [ -n "${XDG_RUNTIME_DIR:-}" ] && env_args+=("XDG_RUNTIME_DIR=$XDG_RUNTIME_DIR")
            if [ -z "${DBUS_SESSION_BUS_ADDRESS:-}" ] && [ -n "$uid" ] && [ -S "/run/user/$uid/bus" ]; then
                DBUS_SESSION_BUS_ADDRESS="unix:path=/run/user/$uid/bus"
            fi
            [ -n "${DBUS_SESSION_BUS_ADDRESS:-}" ] && env_args+=("DBUS_SESSION_BUS_ADDRESS=$DBUS_SESSION_BUS_ADDRESS")
            sudo -u "$REAL_USER" env "${env_args[@]+"${env_args[@]}"}" "$@"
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
sleep 8
for agent_script in "proctor_agent.py" "proctor_agent_posix.py" "cross_platform_agent.py" "exam_proctor_agent"; do
    sudo pkill -KILL -f "$agent_script" >/dev/null 2>&1
done
sudo pkill -KILL -f "UAI Exam Virtual Keyboard" >/dev/null 2>&1

# 2. browser lock-down policies & saved dock/trackpad/volume state
DOCK_STATE_FILE="$REAL_HOME/.uai_exam/dock_state.json"
VOL_STATE_FILE="$REAL_HOME/.uai_exam/volume_state.json"
POLICY_STATE_FILE="$REAL_HOME/.uai_exam/policy_state.json"
BT_STATE_FILE="$REAL_HOME/.uai_exam/bt_state.json"
HAS_DOCK_SNAPSHOT=0
[ -f "$DOCK_STATE_FILE" ] && HAS_DOCK_SNAPSHOT=1
POLICY_RESTORE_RAN=0
POLICY_RESTORE_RC=1

if [ "$HAS_DOCK_SNAPSHOT" -eq 1 ] || [ -f "$VOL_STATE_FILE" ] || [ -f "$POLICY_STATE_FILE" ] || [ -f "$BT_STATE_FILE" ]; then
    for bin in "$REAL_HOME/.uai_exam/agent/exam_proctor_agent" "$(dirname "$0")/exam_proctor_agent" "$(dirname "$0")/exam_proctor_agent_macos" "$(dirname "$0")/exam_proctor_agent_linux"; do
        [ "$OS_NAME" = "Darwin" ] && [ -e "$bin" ] && xattr -d com.apple.quarantine "$bin" >/dev/null 2>&1 || true
        if [ -x "$bin" ] && "$bin" --help >/dev/null 2>&1; then
            POLICY_RESTORE_RAN=1
            sudo "$bin" --policy restore --server "http://localhost" --state-dir "$REAL_HOME/.uai_exam" >/dev/null 2>&1
            POLICY_RESTORE_RC=$?
            break
        fi
    done
    if [ "$POLICY_RESTORE_RAN" -eq 0 ]; then
        PY_RESTORE=""
        if [ "$OS_NAME" = "Darwin" ]; then
            for cand in /opt/homebrew/bin/python3 /usr/local/bin/python3 /Library/Frameworks/Python.framework/Versions/Current/bin/python3 /Library/Frameworks/Python.framework/Versions/3.*/bin/python3; do
                if [ -x "$cand" ] && "$cand" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)' >/dev/null 2>&1; then
                    PY_RESTORE="$cand"; break
                fi
            done
        fi
        if [ -z "$PY_RESTORE" ] && command -v python3 >/dev/null 2>&1; then
            cand_py="$(command -v python3)"
            if [ "$OS_NAME" != "Darwin" ] || [ "$cand_py" != "/usr/bin/python3" ] || xcode-select -p >/dev/null 2>&1; then
                "$cand_py" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)' >/dev/null 2>&1 && PY_RESTORE="$cand_py"
            fi
        fi
        if [ -n "$PY_RESTORE" ]; then
            for py_agent in "$REAL_HOME/.uai_exam/agent/proctor_agent.py" "$(dirname "$0")/proctor_agent.py" "$(dirname "$0")/client_agent/proctor_agent.py"; do
                if [ -f "$py_agent" ]; then
                    POLICY_RESTORE_RAN=1
                    sudo env PYTHONDONTWRITEBYTECODE=1 "$PY_RESTORE" "$py_agent" --policy restore --server "http://localhost" --state-dir "$REAL_HOME/.uai_exam" >/dev/null 2>&1
                    POLICY_RESTORE_RC=$?
                    break
                fi
            done
        fi
    fi
fi

if [ "$POLICY_RESTORE_RAN" -eq 0 ] || [ "$POLICY_RESTORE_RC" -ne 0 ]; then
    if [ "$OS_NAME" = "Darwin" ]; then
        sudo rm -f "/Library/Managed Preferences/com.google.Chrome.plist" "/Library/Managed Preferences/com.microsoft.Edge.plist"
        [ -n "${REAL_USER:-}" ] && sudo rm -f "/Library/Managed Preferences/$REAL_USER/com.google.Chrome.plist" "/Library/Managed Preferences/$REAL_USER/com.microsoft.Edge.plist"
        sudo killall cfprefsd >/dev/null 2>&1 || true
    else
        for d in /etc/opt/chrome/policies/managed /etc/chromium/policies/managed /etc/chromium-browser/policies/managed \
                 /etc/opt/edge/policies/managed /var/snap/chromium/current/policies/managed; do
            sudo rm -f "$d/uai_exam_lockdown.json"
        done
    fi
fi

# Fallback defaults/gsettings/xinput reset runs ONLY if a dock_state.json snapshot still exists and agent restore failed or was unavailable
if [ "$HAS_DOCK_SNAPSHOT" -eq 1 ] && [ -f "$DOCK_STATE_FILE" ]; then
    if [ "$OS_NAME" = "Darwin" ]; then
        run_as_user defaults write com.apple.dock mcx-expose-disabled -bool false >/dev/null 2>&1 || true
        run_as_user defaults write com.apple.dock showMissionControlGestureEnabled -bool true >/dev/null 2>&1 || true
        run_as_user defaults write com.apple.dock showAppExposeGestureEnabled -bool true >/dev/null 2>&1 || true
        run_as_user defaults write com.apple.dock showLaunchpadGestureEnabled -bool true >/dev/null 2>&1 || true
        run_as_user defaults write com.apple.dock showDesktopGestureEnabled -bool true >/dev/null 2>&1 || true
        run_as_user defaults write com.apple.dock workspaces-auto-swoosh -bool true >/dev/null 2>&1 || true
        for key in autohide autohide-delay mcx-expose-disabled showMissionControlGestureEnabled showAppExposeGestureEnabled showLaunchpadGestureEnabled showDesktopGestureEnabled workspaces-auto-swoosh wvous-tl-corner wvous-tr-corner wvous-bl-corner wvous-br-corner; do
            run_as_user defaults delete com.apple.dock "$key" >/dev/null 2>&1 || true
        done
        run_as_user defaults delete com.apple.WindowManager GloballyEnabled >/dev/null 2>&1 || true
        for wm_key in EnableStandardClickToShowDesktop EnableTilingByEdgeDrag EnableTopTilingByEdgeDrag EnableTiledWindowMargins EnableTilingOptionAccelerator; do
            run_as_user defaults write com.apple.WindowManager "$wm_key" -bool true >/dev/null 2>&1 || true
            run_as_user defaults delete com.apple.WindowManager "$wm_key" >/dev/null 2>&1 || true
        done
        for dom in com.apple.AppleMultitouchTrackpad com.apple.driver.AppleBluetoothMultitouch.trackpad; do
            for key in TrackpadThreeFingerHorizSwipeGesture TrackpadFourFingerHorizSwipeGesture \
                       TrackpadThreeFingerVertSwipeGesture TrackpadFourFingerVertSwipeGesture \
                       TrackpadFourFingerPinchGesture TrackpadFiveFingerPinchGesture \
                       TrackpadTwoFingerFromRightEdgeSwipeGesture; do
                run_as_user defaults delete "$dom" "$key" >/dev/null 2>&1 || true
                run_as_user defaults -currentHost delete "$dom" "$key" >/dev/null 2>&1 || true
            done
        done
        for mdom in com.apple.AppleMultitouchMouse com.apple.driver.AppleBluetoothMultitouch.mouse; do
            for mkey in MouseTwoFingerHorizSwipeGesture MouseTwoFingerDoubleTapGesture; do
                run_as_user defaults delete "$mdom" "$mkey" >/dev/null 2>&1 || true
                run_as_user defaults -currentHost delete "$mdom" "$mkey" >/dev/null 2>&1 || true
            done
        done
        for gkey in AppleEnableSwipeNavigateWithScrolls AppleEnableMouseSwipeNavigateWithScrolls; do
            run_as_user defaults write -g "$gkey" -bool true >/dev/null 2>&1 || true
            run_as_user defaults delete -g "$gkey" >/dev/null 2>&1 || true
            run_as_user defaults -currentHost write -g "$gkey" -bool true >/dev/null 2>&1 || true
            run_as_user defaults -currentHost delete -g "$gkey" >/dev/null 2>&1 || true
            run_as_user defaults write com.google.Chrome "$gkey" -bool true >/dev/null 2>&1 || true
            run_as_user defaults delete com.google.Chrome "$gkey" >/dev/null 2>&1 || true
        done
        sleep 0.2
        killall -u "$REAL_USER" cfprefsd >/dev/null 2>&1 || true
        sleep 0.35
        killall -u "$REAL_USER" Dock >/dev/null 2>&1 || true
        sleep 0.35
        if [ -x /System/Library/PrivateFrameworks/SystemAdministration.framework/Resources/activateSettings ]; then
            run_as_user /System/Library/PrivateFrameworks/SystemAdministration.framework/Resources/activateSettings -u >/dev/null 2>&1 || true
        fi
    else
        if command -v gsettings >/dev/null 2>&1; then
            run_as_user gsettings reset org.gnome.desktop.peripherals.touchpad send-events >/dev/null 2>&1 || true
            run_as_user gsettings reset org.gnome.desktop.peripherals.touchpad disable-while-typing >/dev/null 2>&1 || true
            run_as_user gsettings reset org.gnome.desktop.wm.preferences num-workspaces >/dev/null 2>&1 || true
            run_as_user gsettings reset org.gnome.mutter dynamic-workspaces >/dev/null 2>&1 || true
            run_as_user gsettings reset org.gnome.shell.overrides dynamic-workspaces >/dev/null 2>&1 || true
            run_as_user gsettings reset org.gnome.shell.extensions.dash-to-dock dock-fixed >/dev/null 2>&1 || true
            run_as_user gsettings reset org.gnome.shell.extensions.dash-to-dock autohide >/dev/null 2>&1 || true
            run_as_user gsettings reset org.gnome.shell.extensions.dash-to-dock intellihide >/dev/null 2>&1 || true
            run_as_user gsettings reset org.gnome.desktop.interface enable-hot-corners >/dev/null 2>&1 || true
            run_as_user gsettings reset org.gnome.mutter overlay-key >/dev/null 2>&1 || true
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
    fi
fi

if [ "$OS_NAME" = "Darwin" ]; then
    # Even if dock_state.json was removed prematurely, clear any lingering lockdown overrides
    _NEED_MAC_RELOAD=0
    if [ "$(run_as_user defaults read com.apple.dock mcx-expose-disabled 2>/dev/null || echo 0)" = "1" ]; then
        run_as_user defaults write com.apple.dock mcx-expose-disabled -bool false >/dev/null 2>&1 || true
        run_as_user defaults delete com.apple.dock mcx-expose-disabled >/dev/null 2>&1 || true
        _NEED_MAC_RELOAD=1
    fi
    if [ "$(run_as_user defaults read com.apple.dock showMissionControlGestureEnabled 2>/dev/null || echo 1)" = "0" ]; then
        run_as_user defaults write com.apple.dock showMissionControlGestureEnabled -bool true >/dev/null 2>&1 || true
        run_as_user defaults delete com.apple.dock showMissionControlGestureEnabled >/dev/null 2>&1 || true
        _NEED_MAC_RELOAD=1
    fi
    if [ "$(run_as_user defaults read com.apple.dock workspaces-auto-swoosh 2>/dev/null || echo 1)" = "0" ]; then
        run_as_user defaults write com.apple.dock workspaces-auto-swoosh -bool true >/dev/null 2>&1 || true
        run_as_user defaults delete com.apple.dock workspaces-auto-swoosh >/dev/null 2>&1 || true
        _NEED_MAC_RELOAD=1
    fi
    for dom in com.apple.AppleMultitouchTrackpad com.apple.driver.AppleBluetoothMultitouch.trackpad; do
        for key in TrackpadThreeFingerHorizSwipeGesture TrackpadFourFingerHorizSwipeGesture \
                   TrackpadThreeFingerVertSwipeGesture TrackpadFourFingerVertSwipeGesture \
                   TrackpadFourFingerPinchGesture TrackpadFiveFingerPinchGesture \
                   TrackpadTwoFingerFromRightEdgeSwipeGesture; do
            if [ "$(run_as_user defaults read "$dom" "$key" 2>/dev/null || echo "")" = "0" ]; then
                run_as_user defaults delete "$dom" "$key" >/dev/null 2>&1 || true
                _NEED_MAC_RELOAD=1
            fi
            if [ "$(run_as_user defaults -currentHost read "$dom" "$key" 2>/dev/null || echo "")" = "0" ]; then
                run_as_user defaults -currentHost delete "$dom" "$key" >/dev/null 2>&1 || true
                _NEED_MAC_RELOAD=1
            fi
        done
    done
    for mdom in com.apple.AppleMultitouchMouse com.apple.driver.AppleBluetoothMultitouch.mouse; do
        for mkey in MouseTwoFingerHorizSwipeGesture MouseTwoFingerDoubleTapGesture; do
            if [ "$(run_as_user defaults read "$mdom" "$mkey" 2>/dev/null || echo "")" = "0" ]; then
                run_as_user defaults delete "$mdom" "$mkey" >/dev/null 2>&1 || true
                _NEED_MAC_RELOAD=1
            fi
            if [ "$(run_as_user defaults -currentHost read "$mdom" "$mkey" 2>/dev/null || echo "")" = "0" ]; then
                run_as_user defaults -currentHost delete "$mdom" "$mkey" >/dev/null 2>&1 || true
                _NEED_MAC_RELOAD=1
            fi
        done
    done
    for wm_key in EnableStandardClickToShowDesktop EnableTilingByEdgeDrag EnableTopTilingByEdgeDrag EnableTiledWindowMargins EnableTilingOptionAccelerator; do
        if [ "$(run_as_user defaults read com.apple.WindowManager "$wm_key" 2>/dev/null || echo 1)" = "0" ]; then
            run_as_user defaults write com.apple.WindowManager "$wm_key" -bool true >/dev/null 2>&1 || true
            run_as_user defaults delete com.apple.WindowManager "$wm_key" >/dev/null 2>&1 || true
            _NEED_MAC_RELOAD=1
        fi
    done
    for gkey in AppleEnableSwipeNavigateWithScrolls AppleEnableMouseSwipeNavigateWithScrolls; do
        if [ "$(run_as_user defaults read -g "$gkey" 2>/dev/null || echo 1)" = "0" ] || [ "$(run_as_user defaults -currentHost read -g "$gkey" 2>/dev/null || echo 1)" = "0" ]; then
            run_as_user defaults write -g "$gkey" -bool true >/dev/null 2>&1 || true
            run_as_user defaults delete -g "$gkey" >/dev/null 2>&1 || true
            run_as_user defaults -currentHost write -g "$gkey" -bool true >/dev/null 2>&1 || true
            run_as_user defaults -currentHost delete -g "$gkey" >/dev/null 2>&1 || true
            run_as_user defaults write com.google.Chrome "$gkey" -bool true >/dev/null 2>&1 || true
            run_as_user defaults delete com.google.Chrome "$gkey" >/dev/null 2>&1 || true
            _NEED_MAC_RELOAD=1
        fi
    done
    if [ "$_NEED_MAC_RELOAD" -eq 1 ]; then
        sleep 0.2
        killall -u "$REAL_USER" cfprefsd >/dev/null 2>&1 || true
        sleep 0.35
        killall -u "$REAL_USER" Dock >/dev/null 2>&1 || true
        sleep 0.35
        if [ -x /System/Library/PrivateFrameworks/SystemAdministration.framework/Resources/activateSettings ]; then
            run_as_user /System/Library/PrivateFrameworks/SystemAdministration.framework/Resources/activateSettings -u >/dev/null 2>&1 || true
        fi
        # Broadcast DistributedNotificationCenter gesture reload so System Settings / WindowServer sync immediately
        for _py in /opt/homebrew/bin/python3 /usr/local/bin/python3 /Library/Frameworks/Python.framework/Versions/Current/bin/python3 /Library/Frameworks/Python.framework/Versions/3.*/bin/python3; do
            [ -x "$_py" ] || continue
            run_as_user "$_py" -c "import ctypes; cf=ctypes.CDLL('/System/Library/Frameworks/CoreFoundation.framework/CoreFoundation'); cf.CFNotificationCenterGetDistributedCenter.restype=ctypes.c_void_p; cf.CFNotificationCenterPostNotification.argtypes=[ctypes.c_void_p,ctypes.c_void_p,ctypes.c_void_p,ctypes.c_void_p,ctypes.c_bool]; cf.CFStringCreateWithCString.restype=ctypes.c_void_p; cf.CFStringCreateWithCString.argtypes=[ctypes.c_void_p,ctypes.c_char_p,ctypes.c_uint32]; dc=cf.CFNotificationCenterGetDistributedCenter(); [cf.CFNotificationCenterPostNotification(dc,cf.CFStringCreateWithCString(None,n,0x08000100),None,None,True) for n in (b'AppleMultitouchTrackpadPrefsChanged',b'com.apple.MultitouchSupport.prefsChanged',b'com.apple.trackpad.prefsChanged',b'AppleEnableSwipeNavigateWithScrollsChanged') if dc]" >/dev/null 2>&1 && break || true
        done
    fi
    [ "$POLICY_RESTORE_RC" -eq 0 ] || run_as_user osascript -e 'set volume without output muted' >/dev/null 2>&1 || true
    sudo security remove-trusted-cert -d "$REAL_HOME/.uai_exam/server_ca.crt" >/dev/null 2>&1 || true
else
    if [ -f /usr/local/share/ca-certificates/uai-exam-ca.crt ]; then
        sudo rm -f /usr/local/share/ca-certificates/uai-exam-ca.crt && sudo update-ca-certificates --fresh >/dev/null 2>&1
    fi
    command -v certutil >/dev/null 2>&1 && run_as_user certutil -d "sql:$REAL_HOME/.pki/nssdb" -D -n "UAI-Exam-CA" >/dev/null 2>&1 || true
    command -v wpctl >/dev/null 2>&1 && run_as_user wpctl set-mute @DEFAULT_AUDIO_SINK@ 0 >/dev/null 2>&1 || true
    command -v pactl >/dev/null 2>&1 && run_as_user pactl set-sink-mute @DEFAULT_SINK@ 0 >/dev/null 2>&1 || true
    command -v amixer >/dev/null 2>&1 && sudo amixer -c 0 set Headphone unmute 100% >/dev/null 2>&1 || true
fi

# 3. temporary exam data (preserve agent.log when called on early startup failure)
rm -f /tmp/uai_exam/finished*.flag >/dev/null 2>&1 || true
rmdir /tmp/uai_exam >/dev/null 2>&1 || true
if [ "$KEEP_LOGS" -eq 1 ] && [ -d "$REAL_HOME/.uai_exam" ]; then
    find "$REAL_HOME/.uai_exam" -mindepth 1 -maxdepth 1 ! -name 'agent.log' -exec rm -rf {} + >/dev/null 2>&1 || sudo find "$REAL_HOME/.uai_exam" -mindepth 1 -maxdepth 1 ! -name 'agent.log' -exec rm -rf {} + >/dev/null 2>&1 || true
else
    rm -rf "$REAL_HOME/.uai_exam" >/dev/null 2>&1 || sudo rm -rf "$REAL_HOME/.uai_exam" >/dev/null 2>&1 || true
fi

echo "[DONE] Workstation restored. Log out and back in if the keyboard or Dock still behaves oddly."
