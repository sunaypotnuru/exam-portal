#!/usr/bin/env bash
# =============================================================================
# EXAMPROCTOR - WORKSTATION RESTORE for macOS and Linux (lab assistants)
# Undoes everything the kiosk launcher / security agent changes, if an exam was
# interrupted (power cut, crash, killed terminal). Safe to run at any time.
#   bash ./restore_workstation.sh        (asks for the administrator password)
# =============================================================================
set -u
KEEP_LOGS=0
FORCE_RESTORE=0
for arg in "$@"; do
    case "$arg" in
        --keep-logs)              KEEP_LOGS=1 ;;
        --force)                  FORCE_RESTORE=1 ;;
        --keep-files|--lab-mode)  export UAI_KEEP_LAB_FILES=1 ;;
    esac
done
OS_NAME="$(uname -s)"
echo "ExamProctor - restoring this workstation ($OS_NAME)..."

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
                launchctl asuser "$uid" sudo -H -u "$REAL_USER" env "HOME=$REAL_HOME" "$@"
            else
                sudo -H -u "$REAL_USER" env "HOME=$REAL_HOME" "$@"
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
_wait_i=0
while [ "$_wait_i" -lt 32 ]; do
    if ! pgrep -f "(exam_proctor_agent|[Pp]ython[0-9.]*[[:space:]]+.*(proctor_agent|cross_platform_agent)\.py)" >/dev/null 2>&1; then
        break
    fi
    sleep 0.25
    _wait_i=$((_wait_i + 1))
done
for agent_script in "proctor_agent.py" "proctor_agent_posix.py" "cross_platform_agent.py" "exam_proctor_agent"; do
    sudo pkill -KILL -f "$agent_script" >/dev/null 2>&1
done
sudo pkill -KILL -f "UAI Exam Virtual Keyboard" >/dev/null 2>&1
[ "$OS_NAME" = "Darwin" ] && pkill -TERM -f "caffeinate -dims -w" >/dev/null 2>&1 || true

# 2. browser lock-down policies & saved dock/trackpad/volume/bluetooth state
DOCK_STATE_FILE="$REAL_HOME/.uai_exam/dock_state.json"
VOL_STATE_FILE="$REAL_HOME/.uai_exam/volume_state.json"
POLICY_STATE_FILE="$REAL_HOME/.uai_exam/policy_state.json"
BT_STATE_FILE="$REAL_HOME/.uai_exam/bt_state.json"
CA_SHA1_FILE="$REAL_HOME/.uai_exam/ca_sha1.txt"
HAS_DOCK_SNAPSHOT=0
[ -f "$DOCK_STATE_FILE" ] && HAS_DOCK_SNAPSHOT=1
HAD_VOL_STATE=0
[ -f "$VOL_STATE_FILE" ] && HAD_VOL_STATE=1
HAD_BT_STATE=0
ORIG_BT_POWER=""
if [ -f "$BT_STATE_FILE" ]; then
    HAD_BT_STATE=1
    if grep -qE '"controller_power"[[:space:]]*:[[:space:]]*1' "$BT_STATE_FILE" 2>/dev/null; then
        ORIG_BT_POWER="1"
    elif grep -qE '"controller_power"[[:space:]]*:[[:space:]]*0' "$BT_STATE_FILE" 2>/dev/null; then
        ORIG_BT_POWER="0"
    fi
fi
POLICY_RESTORE_RAN=0
POLICY_RESTORE_RC=1

_run_as_root_preserving_user() {
    if [ "$(id -u)" -eq 0 ]; then
        env "SUDO_USER=$REAL_USER" "$@"
    else
        sudo env "SUDO_USER=$REAL_USER" "$@"
    fi
}

if [ "$HAS_DOCK_SNAPSHOT" -eq 1 ] || [ "$HAD_VOL_STATE" -eq 1 ] || [ -f "$POLICY_STATE_FILE" ] || [ "$HAD_BT_STATE" -eq 1 ]; then
    for bin in "$REAL_HOME/.uai_exam/agent/exam_proctor_agent" "$(dirname "$0")/exam_proctor_agent" "$(dirname "$0")/exam_proctor_agent_macos" "$(dirname "$0")/exam_proctor_agent_linux" "$(dirname "$0")/client_agent/dist/exam_proctor_agent_macos" "$(dirname "$0")/client_agent/dist/exam_proctor_agent_linux"; do
        [ "$OS_NAME" = "Darwin" ] && [ -e "$bin" ] && xattr -d com.apple.quarantine "$bin" >/dev/null 2>&1 || true
        if [ -x "$bin" ] && "$bin" --help >/dev/null 2>&1; then
            POLICY_RESTORE_RAN=1
            _run_as_root_preserving_user "$bin" --policy restore --server "http://localhost" --state-dir "$REAL_HOME/.uai_exam" >/dev/null 2>&1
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
                if [ -f "$py_agent" ] && [ -f "$(dirname "$py_agent")/proctor_agent_posix.py" ]; then
                    POLICY_RESTORE_RAN=1
                    _run_as_root_preserving_user env PYTHONDONTWRITEBYTECODE=1 "$PY_RESTORE" "$py_agent" --policy restore --server "http://localhost" --state-dir "$REAL_HOME/.uai_exam" >/dev/null 2>&1
                    POLICY_RESTORE_RC=$?
                    break
                fi
            done
        fi
    fi
fi

_is_uai_mac_plist() {
    local p="$1"
    [ -f "$p" ] || return 1
    local xml
    xml="$(plutil -convert xml1 -o - "$p" 2>/dev/null || cat "$p" 2>/dev/null || true)"
    case "$xml" in *URLBlocklist*) ;; *) return 1 ;; esac
    case "$xml" in *ExtensionInstallBlocklist*) ;; *) return 1 ;; esac
    case "$xml" in *BrowserSignin*) ;; *) return 1 ;; esac
    case "$xml" in *SyncDisabled*) return 0 ;; esac
    return 1
}

if [ "$POLICY_RESTORE_RAN" -eq 0 ] || [ "$POLICY_RESTORE_RC" -ne 0 ] || [ "$FORCE_RESTORE" -eq 1 ]; then
    if [ "$OS_NAME" = "Darwin" ]; then
        for mp in \
            "/Library/Managed Preferences/com.google.Chrome.plist" \
            "/Library/Managed Preferences/com.google.Chrome.canary.plist" \
            "/Library/Managed Preferences/com.google.Chrome.beta.plist" \
            "/Library/Managed Preferences/com.microsoft.Edge.plist" \
            "/Library/Managed Preferences/$REAL_USER/com.google.Chrome.plist" \
            "/Library/Managed Preferences/$REAL_USER/com.google.Chrome.canary.plist" \
            "/Library/Managed Preferences/$REAL_USER/com.google.Chrome.beta.plist" \
            "/Library/Managed Preferences/$REAL_USER/com.microsoft.Edge.plist" \
            "/Library/Managed Preferences"/*/com.google.Chrome.plist \
            "/Library/Managed Preferences"/*/com.google.Chrome.canary.plist \
            "/Library/Managed Preferences"/*/com.google.Chrome.beta.plist \
            "/Library/Managed Preferences"/*/com.microsoft.Edge.plist; do
            if [ -e "$mp" ]; then
                # Preserve non-UAI campus/enterprise MDM profiles restored from policy_backups when --policy restore succeeded
                if [ "$POLICY_RESTORE_RAN" -eq 0 ] || [ "$POLICY_RESTORE_RC" -ne 0 ] || _is_uai_mac_plist "$mp"; then
                    sudo rm -f "$mp" >/dev/null 2>&1 || true
                fi
            fi
        done
    else
        for d in /etc/opt/chrome/policies/managed /etc/chromium/policies/managed /etc/chromium-browser/policies/managed \
                 /etc/opt/edge/policies/managed /var/snap/chromium/current/policies/managed; do
            sudo rm -f "$d/uai_exam_lockdown.json"
        done
    fi
fi
if [ "$OS_NAME" = "Darwin" ]; then
    for pkey in URLBlocklist URLAllowlist BrowserSignin BrowserAddPersonEnabled BrowserGuestModeEnabled SyncDisabled IncognitoModeAvailability InPrivateModeAvailability SavingBrowserHistoryDisabled AllowDeletingBrowserHistory ExtensionInstallBlocklist OverrideSecurityRestrictionsOnInsecureOrigin DeveloperToolsAvailability PrintingEnabled AllowFileSelectionDialogs DefaultPopupsSetting DefaultClipboardSetting DefaultNotificationsSetting PasswordManagerEnabled AutofillAddressEnabled AutofillCreditCardEnabled ScreenCaptureAllowed TaskManagerEndProcessEnabled NewTabPageLocation SearchSuggestEnabled TranslateEnabled; do
        run_as_user defaults delete com.google.Chrome "$pkey" >/dev/null 2>&1 || true
        run_as_user defaults delete com.google.Chrome.canary "$pkey" >/dev/null 2>&1 || true
        run_as_user defaults delete com.google.Chrome.beta "$pkey" >/dev/null 2>&1 || true
        run_as_user defaults delete com.microsoft.Edge "$pkey" >/dev/null 2>&1 || true
        if [ -f "/Library/Preferences/com.google.Chrome.plist" ] && sudo defaults read /Library/Preferences/com.google.Chrome "$pkey" >/dev/null 2>&1; then
            sudo defaults delete /Library/Preferences/com.google.Chrome "$pkey" >/dev/null 2>&1 || true
        fi
        if [ -f "/Library/Preferences/com.microsoft.Edge.plist" ] && sudo defaults read /Library/Preferences/com.microsoft.Edge "$pkey" >/dev/null 2>&1; then
            sudo defaults delete /Library/Preferences/com.microsoft.Edge "$pkey" >/dev/null 2>&1 || true
        fi
    done
    sudo killall cfprefsd >/dev/null 2>&1 || true
    killall -u "$REAL_USER" cfprefsd >/dev/null 2>&1 || true
    sleep 0.25
fi

_mac_reload_prefs() {
    sleep 0.2
    sudo killall cfprefsd >/dev/null 2>&1 || true
    killall -u "$REAL_USER" cfprefsd >/dev/null 2>&1 || true
    sleep 0.35
    killall -u "$REAL_USER" Dock >/dev/null 2>&1 || true
    killall -u "$REAL_USER" WindowManager >/dev/null 2>&1 || true
    sleep 0.35
    if [ -x /System/Library/PrivateFrameworks/SystemAdministration.framework/Resources/activateSettings ]; then
        run_as_user /System/Library/PrivateFrameworks/SystemAdministration.framework/Resources/activateSettings -u >/dev/null 2>&1 || true
    fi
    # Native JXA DistributedNotificationCenter broadcast (requires zero Homebrew/Python)
    run_as_user osascript -l JavaScript -e '
        ObjC.import("Foundation");
        var dc = $.NSDistributedNotificationCenter.defaultCenter;
        ["AppleMultitouchTrackpadPrefsChanged","com.apple.MultitouchSupport.prefsChanged","com.apple.trackpad.prefsChanged","AppleEnableSwipeNavigateWithScrollsChanged"].forEach(function(n){
            dc.postNotificationNameObjectUserInfoDeliverImmediately($(n), null, null, true);
        });
    ' >/dev/null 2>&1 || true
}

_mac_restore_trackpad_key() {
    # Restores a macOS Multitouch Trackpad int key without clobbering user choice:
    # 1) Read -currentHost -g com.apple.trackpad.<camelKey> if >0
    # 2) Else read sibling trackpad domain (Built-in <-> Bluetooth) if >0
    # 3) Else fall back to Apple default (3 for TwoFingerFromRightEdge, 2 for multi-finger swipes/pinches)
    local dom="$1" key="$2" gkey="" sib_dom="" val="" def_val="2"
    case "$key" in
        TrackpadThreeFingerHorizSwipeGesture) gkey="com.apple.trackpad.threeFingerHorizSwipeGesture" ;;
        TrackpadFourFingerHorizSwipeGesture)  gkey="com.apple.trackpad.fourFingerHorizSwipeGesture" ;;
        TrackpadThreeFingerVertSwipeGesture)  gkey="com.apple.trackpad.threeFingerVertSwipeGesture" ;;
        TrackpadFourFingerVertSwipeGesture)   gkey="com.apple.trackpad.fourFingerVertSwipeGesture" ;;
        TrackpadFourFingerPinchGesture)       gkey="com.apple.trackpad.fourFingerPinchSwipeGesture" ;;
        TrackpadFiveFingerPinchGesture)       gkey="com.apple.trackpad.fiveFingerPinchSwipeGesture" ;;
        TrackpadTwoFingerFromRightEdgeSwipeGesture)
            gkey="com.apple.trackpad.twoFingerFromRightEdgeSwipeGesture"
            def_val="3"
            ;;
    esac
    if [ "$dom" = "com.apple.AppleMultitouchTrackpad" ]; then
        sib_dom="com.apple.driver.AppleBluetoothMultitouch.trackpad"
    else
        sib_dom="com.apple.AppleMultitouchTrackpad"
    fi
    if [ -n "$gkey" ]; then
        val="$(run_as_user defaults -currentHost read -g "$gkey" 2>/dev/null || echo "")"
    fi
    if [ -z "$val" ] || [ "$val" = "0" ]; then
        val="$(run_as_user defaults read "$sib_dom" "$key" 2>/dev/null || echo "")"
    fi
    if [ -z "$val" ] || [ "$val" = "0" ]; then
        val="$def_val"
    fi
    run_as_user defaults write "$dom" "$key" -int "$val" >/dev/null 2>&1 || true
    # Only update -currentHost per-domain copy if it was previously written there (avoid creating stale per-host overrides)
    if [ "$(run_as_user defaults -currentHost read "$dom" "$key" 2>/dev/null || echo "")" = "0" ]; then
        run_as_user defaults -currentHost delete "$dom" "$key" >/dev/null 2>&1 || true
    fi
}

# Fallback defaults/gsettings/xinput reset runs ONLY if a dock_state.json snapshot still exists and agent restore failed or was unavailable
if [ "$HAS_DOCK_SNAPSHOT" -eq 1 ] && [ -f "$DOCK_STATE_FILE" ]; then
    if [ "$OS_NAME" = "Darwin" ]; then
        run_as_user defaults write com.apple.dock autohide -bool false >/dev/null 2>&1 || true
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
        for wm_key in EnableStandardClickToShowDesktop EnableStageManagerClickToShowDesktop EnableTilingByEdgeDrag EnableTopTilingByEdgeDrag EnableTiledWindowMargins EnableTilingOptionAccelerator; do
            run_as_user defaults write com.apple.WindowManager "$wm_key" -bool true >/dev/null 2>&1 || true
            run_as_user defaults delete com.apple.WindowManager "$wm_key" >/dev/null 2>&1 || true
        done
        run_as_user defaults delete com.apple.HIToolbox AppleFnUsageType >/dev/null 2>&1 || true
        run_as_user defaults delete com.apple.HIToolbox AppleDictationAutoEnable >/dev/null 2>&1 || true
        for dom in com.apple.AppleMultitouchTrackpad com.apple.driver.AppleBluetoothMultitouch.trackpad; do
            for key in TrackpadThreeFingerHorizSwipeGesture TrackpadFourFingerHorizSwipeGesture \
                       TrackpadThreeFingerVertSwipeGesture TrackpadFourFingerVertSwipeGesture \
                       TrackpadFourFingerPinchGesture TrackpadFiveFingerPinchGesture \
                       TrackpadTwoFingerFromRightEdgeSwipeGesture; do
                _mac_restore_trackpad_key "$dom" "$key"
            done
        done
        for mdom in com.apple.AppleMultitouchMouse com.apple.driver.AppleBluetoothMultitouch.mouse; do
            for mkey in MouseOneFingerHorizSwipeGesture MouseTwoFingerHorizSwipeGesture MouseTwoFingerDoubleTapGesture; do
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
        # Restore symbolichotkeys from saved snapshot via JXA when Python/agent binary was unavailable
        _tmp_sym="$(run_as_user mktemp /tmp/uai_sym_restore.XXXXXX)"
        if [ -n "$_tmp_sym" ] && run_as_user env UAI_DOCK_FILE="$DOCK_STATE_FILE" UAI_OUT_PLIST="$_tmp_sym" osascript -l JavaScript -e '
            ObjC.import("Foundation");
            var env = $.NSProcessInfo.processInfo.environment;
            var df = env.objectForKey("UAI_DOCK_FILE");
            var op = env.objectForKey("UAI_OUT_PLIST");
            var raw = $.NSString.stringWithContentsOfFileEncodingError(df, $.NSUTF8StringEncoding, null);
            if (raw) {
                var data = JSON.parse(ObjC.unwrap(raw));
                var xml = data["symhotkeys:xml"];
                if (xml) { $(xml).writeToFileAtomicallyEncodingError(op, true, $.NSUTF8StringEncoding, null); "OK"; }
            }
        ' 2>/dev/null | grep -q OK && [ -s "$_tmp_sym" ]; then
            chmod 644 "$_tmp_sym" >/dev/null 2>&1 || true
            run_as_user defaults import com.apple.symbolichotkeys "$_tmp_sym" >/dev/null 2>&1 || true
        fi
        [ -n "$_tmp_sym" ] && rm -f "$_tmp_sym" >/dev/null 2>&1 || true
        _mac_reload_prefs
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
    for dgk in showAppExposeGestureEnabled showLaunchpadGestureEnabled showDesktopGestureEnabled; do
        if [ "$(run_as_user defaults read com.apple.dock "$dgk" 2>/dev/null || echo 1)" = "0" ]; then
            run_as_user defaults write com.apple.dock "$dgk" -bool true >/dev/null 2>&1 || true
            run_as_user defaults delete com.apple.dock "$dgk" >/dev/null 2>&1 || true
            _NEED_MAC_RELOAD=1
        fi
    done
    _ah_delay="$(run_as_user defaults read com.apple.dock autohide-delay 2>/dev/null || echo 0)"
    if [ -n "$_ah_delay" ] && awk -v v="$_ah_delay" 'BEGIN{exit !(v+0 >= 10)}' 2>/dev/null; then
        run_as_user defaults write com.apple.dock autohide -bool false >/dev/null 2>&1 || true
        run_as_user defaults delete com.apple.dock autohide >/dev/null 2>&1 || true
        run_as_user defaults delete com.apple.dock autohide-delay >/dev/null 2>&1 || true
        _NEED_MAC_RELOAD=1
    fi
    for dom in com.apple.AppleMultitouchTrackpad com.apple.driver.AppleBluetoothMultitouch.trackpad; do
        for key in TrackpadThreeFingerHorizSwipeGesture TrackpadFourFingerHorizSwipeGesture \
                   TrackpadThreeFingerVertSwipeGesture TrackpadFourFingerVertSwipeGesture \
                   TrackpadFourFingerPinchGesture TrackpadFiveFingerPinchGesture \
                   TrackpadTwoFingerFromRightEdgeSwipeGesture; do
            _cur_tp="$(run_as_user defaults read "$dom" "$key" 2>/dev/null || echo "")"
            if [ "$_cur_tp" = "0" ] || { [ "$FORCE_RESTORE" -eq 1 ] && [ -z "$_cur_tp" ]; }; then
                _mac_restore_trackpad_key "$dom" "$key"
                _NEED_MAC_RELOAD=1
            fi
            if [ "$(run_as_user defaults -currentHost read "$dom" "$key" 2>/dev/null || echo "")" = "0" ]; then
                run_as_user defaults -currentHost delete "$dom" "$key" >/dev/null 2>&1 || true
                _NEED_MAC_RELOAD=1
            fi
        done
    done
    for mdom in com.apple.AppleMultitouchMouse com.apple.driver.AppleBluetoothMultitouch.mouse; do
        for mkey in MouseOneFingerHorizSwipeGesture MouseTwoFingerHorizSwipeGesture MouseTwoFingerDoubleTapGesture; do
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
    if [ "$(run_as_user defaults read com.apple.WindowManager GloballyEnabled 2>/dev/null || echo "")" = "0" ]; then
        run_as_user defaults delete com.apple.WindowManager GloballyEnabled >/dev/null 2>&1 || true
        _NEED_MAC_RELOAD=1
    fi
    for wm_key in EnableStandardClickToShowDesktop EnableStageManagerClickToShowDesktop EnableTilingByEdgeDrag EnableTopTilingByEdgeDrag EnableTiledWindowMargins EnableTilingOptionAccelerator; do
        if [ "$(run_as_user defaults read com.apple.WindowManager "$wm_key" 2>/dev/null || echo 1)" = "0" ]; then
            run_as_user defaults write com.apple.WindowManager "$wm_key" -bool true >/dev/null 2>&1 || true
            run_as_user defaults delete com.apple.WindowManager "$wm_key" >/dev/null 2>&1 || true
            _NEED_MAC_RELOAD=1
        fi
    done
    if [ "$(run_as_user defaults read com.apple.HIToolbox AppleFnUsageType 2>/dev/null || echo "")" = "0" ]; then
        run_as_user defaults delete com.apple.HIToolbox AppleFnUsageType >/dev/null 2>&1 || true
        _NEED_MAC_RELOAD=1
    fi
    if [ "$(run_as_user defaults read com.apple.HIToolbox AppleDictationAutoEnable 2>/dev/null || echo "")" = "0" ]; then
        run_as_user defaults write com.apple.HIToolbox AppleDictationAutoEnable -bool true >/dev/null 2>&1 || true
        run_as_user defaults delete com.apple.HIToolbox AppleDictationAutoEnable >/dev/null 2>&1 || true
        _NEED_MAC_RELOAD=1
    fi
    for gkey in AppleEnableSwipeNavigateWithScrolls AppleEnableMouseSwipeNavigateWithScrolls; do
        if [ "$(run_as_user defaults read -g "$gkey" 2>/dev/null || echo 1)" = "0" ] || \
           [ "$(run_as_user defaults -currentHost read -g "$gkey" 2>/dev/null || echo 1)" = "0" ] || \
           [ "$(run_as_user defaults read com.google.Chrome "$gkey" 2>/dev/null || echo 1)" = "0" ]; then
            run_as_user defaults write -g "$gkey" -bool true >/dev/null 2>&1 || true
            run_as_user defaults delete -g "$gkey" >/dev/null 2>&1 || true
            run_as_user defaults -currentHost write -g "$gkey" -bool true >/dev/null 2>&1 || true
            run_as_user defaults -currentHost delete -g "$gkey" >/dev/null 2>&1 || true
            run_as_user defaults write com.google.Chrome "$gkey" -bool true >/dev/null 2>&1 || true
            run_as_user defaults delete com.google.Chrome "$gkey" >/dev/null 2>&1 || true
            _NEED_MAC_RELOAD=1
        fi
    done
    # Re-enable stock AppleSymbolicHotKeys if dock_state.json was missing, agent restore failed, or --force was passed
    if [ "$POLICY_RESTORE_RC" -ne 0 ] || [ "$HAS_DOCK_SNAPSHOT" -eq 0 ] || [ "$FORCE_RESTORE" -eq 1 ]; then
        _tmp_sym_fix="$(run_as_user mktemp /tmp/uai_sym_fix.XXXXXX)"
        _sym_repaired="$(run_as_user env UAI_SYM_OUT="$_tmp_sym_fix" bash -c 'defaults export com.apple.symbolichotkeys - 2>/dev/null | osascript -l JavaScript -e "
            ObjC.import(\"Foundation\");
            var outPath = $.NSProcessInfo.processInfo.environment.objectForKey(\"UAI_SYM_OUT\");
            var fh = $.NSFileHandle.fileHandleWithStandardInput;
            var data = fh.readDataToEndOfFile;
            var p = $.NSPropertyListSerialization.propertyListWithDataOptionsFormatError(data, 1, null, null);
            var res = \"\";
            if (p && p.objectForKey(\"AppleSymbolicHotKeys\")) {
                var hk = $.NSMutableDictionary.dictionaryWithDictionary(p.objectForKey(\"AppleSymbolicHotKeys\"));
                var ids = [\"28\",\"29\",\"30\",\"31\",\"32\",\"33\",\"34\",\"35\",\"36\",\"37\",\"64\",\"65\",\"79\",\"80\",\"81\",\"82\",\"118\",\"119\",\"120\",\"121\",\"122\",\"123\",\"124\",\"125\",\"126\",\"127\",\"160\",\"184\",\"190\"];
                var ch = false;
                ids.forEach(function(id){
                    var e = hk.objectForKey(id);
                    if (e && e.objectForKey(\"enabled\") && !ObjC.unwrap(e.objectForKey(\"enabled\"))) {
                        var me = $.NSMutableDictionary.dictionaryWithDictionary(e);
                        me.setObjectForKey($.NSNumber.numberWithBool(true), \"enabled\");
                        hk.setObjectForKey(me, id);
                        ch = true;
                    }
                });
                if (ch) {
                    var mp = $.NSMutableDictionary.dictionaryWithDictionary(p);
                    mp.setObjectForKey(hk, \"AppleSymbolicHotKeys\");
                    var out = $.NSPropertyListSerialization.dataWithPropertyListFormatOptionsError(mp, 100, 0, null);
                    if (out && out.writeToFileAtomically(outPath, true)) { res = \"FIXED\"; }
                }
            }
            res;
        "' 2>/dev/null || true)"
        if [ "$_sym_repaired" = "FIXED" ] && [ -n "$_tmp_sym_fix" ] && [ -s "$_tmp_sym_fix" ]; then
            chmod 644 "$_tmp_sym_fix" >/dev/null 2>&1 || true
            run_as_user defaults import com.apple.symbolichotkeys "$_tmp_sym_fix" >/dev/null 2>&1 || true
            _NEED_MAC_RELOAD=1
        fi
        [ -n "$_tmp_sym_fix" ] && rm -f "$_tmp_sym_fix" >/dev/null 2>&1 || true
    fi
    if [ "$_NEED_MAC_RELOAD" -eq 1 ] || [ "$FORCE_RESTORE" -eq 1 ]; then
        _mac_reload_prefs
    fi
    # Stop any leftover exam voice warning (say) without touching unrelated sessions
    if [ "$FORCE_RESTORE" -eq 1 ] || [ -d "$REAL_HOME/.uai_exam" ]; then
        pkill -u "$REAL_USER" -x say >/dev/null 2>&1 || true
    fi
    # Restore audio volume level accurately without unmuting a user whose pre-exam state was muted
    if [ "$POLICY_RESTORE_RC" -eq 0 ] && { [ "$HAD_VOL_STATE" -eq 1 ] || [ "$FORCE_RESTORE" -eq 0 ]; }; then
        :
    elif [ -f "$VOL_STATE_FILE" ]; then
        run_as_user env UAI_VOL_FILE="$VOL_STATE_FILE" osascript -l JavaScript -e '
            ObjC.import("Foundation");
            var vf = $.NSProcessInfo.processInfo.environment.objectForKey("UAI_VOL_FILE");
            var raw = $.NSString.stringWithContentsOfFileEncodingError(vf, $.NSUTF8StringEncoding, null);
            if (raw) {
                var v = JSON.parse(ObjC.unwrap(raw));
                var lvl = (v.level !== undefined && v.level !== null) ? v.level : 0.5;
                var pct = Math.max(0, Math.min(100, Math.round(Number(lvl) * 100)));
                var app = Application.currentApplication(); app.includeStandardAdditions = true;
                app.setVolume(null, { outputVolume: pct, outputMuted: Boolean(v.muted) });
            }
        ' >/dev/null 2>&1 || run_as_user osascript -e 'set volume without output muted' >/dev/null 2>&1 || true
    elif [ "$HAD_VOL_STATE" -eq 0 ] && [ "$POLICY_RESTORE_RC" -ne 0 ]; then
        run_as_user osascript -e 'set volume without output muted' >/dev/null 2>&1 || true
    fi
    # Restore Bluetooth power in desktop user session (never overwrite an explicit 0 in bt_state.json)
    _want_bt=0
    if [ "$POLICY_RESTORE_RC" -eq 0 ] && [ "$HAD_BT_STATE" -eq 1 ]; then
        _want_bt=0
    elif [ "$ORIG_BT_POWER" = "1" ]; then
        _want_bt=1
    elif [ "$ORIG_BT_POWER" = "0" ]; then
        _want_bt=0
    elif [ "$FORCE_RESTORE" -eq 1 ] && [ "$HAD_BT_STATE" -eq 0 ]; then
        _want_bt=1
    fi
    if [ "$_want_bt" -eq 1 ]; then
        sudo defaults write /Library/Preferences/com.apple.Bluetooth ControllerPowerState -int 1 >/dev/null 2>&1 || true
        run_as_user osascript -l JavaScript -e '
            ObjC.import("IOBluetooth");
            ObjC.bindFunction("IOBluetoothPreferenceGetControllerPowerState", ["int", []]);
            ObjC.bindFunction("IOBluetoothPreferenceSetControllerPowerState", ["void", ["int"]]);
            if ($.IOBluetoothPreferenceGetControllerPowerState() === 0) {
                $.IOBluetoothPreferenceSetControllerPowerState(1);
            }
        ' >/dev/null 2>&1 || true
    fi
    for _ca_cand in "$REAL_HOME/.uai_exam/server_ca.crt" "$(dirname "$0")/server_ca.crt"; do
        [ -f "$_ca_cand" ] && sudo security remove-trusted-cert -d "$_ca_cand" >/dev/null 2>&1 || true
    done
    if [ -f "$CA_SHA1_FILE" ]; then
        _ca_sha1="$(tr -cd '0-9A-Fa-f' < "$CA_SHA1_FILE" 2>/dev/null || true)"
        [ -n "$_ca_sha1" ] && sudo security delete-certificate -Z "$_ca_sha1" /Library/Keychains/System.keychain >/dev/null 2>&1 || true
    fi
    sudo security delete-certificate -c "UAI-Exam-CA" /Library/Keychains/System.keychain >/dev/null 2>&1 || true
else
    if [ -f /usr/local/share/ca-certificates/uai-exam-ca.crt ]; then
        sudo rm -f /usr/local/share/ca-certificates/uai-exam-ca.crt && sudo update-ca-certificates --fresh >/dev/null 2>&1
    fi
    if [ -f /etc/pki/ca-trust/source/anchors/uai-exam-ca.crt ]; then
        sudo rm -f /etc/pki/ca-trust/source/anchors/uai-exam-ca.crt && command -v update-ca-trust >/dev/null 2>&1 && sudo update-ca-trust extract >/dev/null 2>&1 || true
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
