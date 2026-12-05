#!/usr/bin/env bash
# =============================================================================
# EXAMPROCTOR - SECURE STUDENT KIOSK LAUNCHER for macOS and Linux (v1.0)
# -----------------------------------------------------------------------------
# macOS : double-click UAI_Exam_Kiosk_<roll>.command  (or: bash ./UAI_Exam_Kiosk_<roll>.command)
# Linux : bash ./UAI_Exam_Kiosk_<roll>.sh
# The server fills in the __PLACEHOLDERS__ below when the student downloads this file.
# Compatible with the stock macOS bash 3.2.
# =============================================================================
set -u

SERVER_URL='__SERVER_URL__'
LAB_ID='__LAB_ID__'
ROLL='__ROLL__'
SLOT_ID='__SLOT_ID__'
AGENT_KEY='__AGENT_KEY__'

case "$SERVER_URL" in __*) SERVER_URL="http://localhost:8080/" ;; esac
case "$LAB_ID" in __*) LAB_ID="" ;; esac
case "$ROLL" in __*) ROLL="" ;; esac
case "$SLOT_ID" in __*) SLOT_ID="" ;; esac
case "$AGENT_KEY" in __*) AGENT_KEY="" ;; esac
_POS_ARGS=()
for _arg in "$@"; do
    case "$_arg" in
        --keep-files|--lab-mode) export UAI_KEEP_LAB_FILES=1 ;;
        *) _POS_ARGS+=("$_arg") ;;
    esac
done
if [ ${#_POS_ARGS[@]} -ge 1 ] && [ -n "${_POS_ARGS[0]}" ]; then SERVER_URL="${_POS_ARGS[0]}"; fi
case "$SERVER_URL" in
    http://*|https://*) ;;
    *) SERVER_URL="http://$SERVER_URL" ;;
esac
case "$SERVER_URL" in */) ;; *) SERVER_URL="$SERVER_URL/" ;; esac

HERE="$(cd "$(dirname "$0")" && pwd)"
OS_NAME="$(uname -s)"
case "$OS_NAME" in
    Darwin) PLATFORM="macos" ;;
    Linux)  PLATFORM="linux" ;;
    *) echo "[ERROR] Unsupported operating system: $OS_NAME (supported: macOS, Linux, Windows)."; exit 1 ;;
esac

REAL_USER="${SUDO_USER:-}"
if [ -z "$REAL_USER" ] || [ "$REAL_USER" = "root" ]; then
    if [ "$PLATFORM" = "macos" ]; then
        REAL_USER="$(stat -f %Su /dev/console 2>/dev/null || logname 2>/dev/null || whoami)"
    else
        REAL_USER="$(logname 2>/dev/null || whoami)"
    fi
fi
REAL_HOME="$(eval echo "~${REAL_USER}" 2>/dev/null || echo "$HOME")"
run_as_user() {
    if [ "$(id -u)" -eq 0 ] && [ -n "$REAL_USER" ] && [ "$REAL_USER" != "root" ]; then
        if [ "$PLATFORM" = "macos" ]; then
            local uid
            uid="$(id -u "$REAL_USER" 2>/dev/null)"
            if [ -n "$uid" ] && command -v launchctl >/dev/null 2>&1; then
                launchctl asuser "$uid" sudo -u "$REAL_USER" "$@"
            else
                sudo -u "$REAL_USER" "$@"
            fi
        else
            local -a env_args=()
            local uid disp xauth
            uid="$(id -u "$REAL_USER" 2>/dev/null || echo "")"
            disp="${DISPLAY:-}"
            if [ -z "$disp" ] && [ -d /tmp/.X11-unix ]; then
                for sock in /tmp/.X11-unix/X*; do
                    [ -S "$sock" ] && { disp=":${sock##*/X}"; break; }
                done
            fi
            [ -n "$disp" ] && env_args+=("DISPLAY=$disp")
            [ -n "${WAYLAND_DISPLAY:-}" ] && env_args+=("WAYLAND_DISPLAY=$WAYLAND_DISPLAY")
            xauth="${XAUTHORITY:-}"
            if [ -z "$xauth" ] || [ ! -e "$xauth" ]; then
                for _xcand in "$REAL_HOME/.Xauthority" "/run/user/$uid/gdm/Xauthority" /run/user/"$uid"/.mutter-Xwaylandauth*; do
                    if [ -e "$_xcand" ]; then xauth="$_xcand"; break; fi
                done
            fi
            [ -n "$xauth" ] && [ -e "$xauth" ] && env_args+=("XAUTHORITY=$xauth")
            if [ -z "${XDG_RUNTIME_DIR:-}" ] && [ -n "$uid" ] && [ -d "/run/user/$uid" ]; then
                XDG_RUNTIME_DIR="/run/user/$uid"
            fi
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

say_step() { printf '%s\n' "$*"; }
fail() { printf '\n[ERROR] %s\n' "$*"; printf 'Press Enter to close...'; read -r _; exit 1; }

echo "==============================================================================="
echo "    ONLINE EXAMINATION SYSTEM - SECURE KIOSK ($PLATFORM)"
echo "==============================================================================="
echo "  Server : $SERVER_URL"
[ -n "$ROLL" ] && echo "  Candidate : $ROLL   Exam : $LAB_ID"
echo

# ---- 1. prerequisites ---------------------------------------------------------------
PY=""
_try_python() {
    local cand="$1"
    [ -n "$cand" ] || return 1
    if [ "$PLATFORM" = "macos" ] && [ "$cand" = "/usr/bin/python3" ]; then
        xcode-select -p >/dev/null 2>&1 || return 1
    fi
    "$cand" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)' >/dev/null 2>&1
}
if [ "$PLATFORM" = "macos" ]; then
    for cand in /opt/homebrew/bin/python3 /usr/local/bin/python3 /Library/Frameworks/Python.framework/Versions/Current/bin/python3 /Library/Frameworks/Python.framework/Versions/3.*/bin/python3; do
        [ -x "$cand" ] || continue
        if _try_python "$cand"; then PY="$cand"; break; fi
    done
fi
if [ -z "$PY" ]; then
    for cand in python3 python; do
        command -v "$cand" >/dev/null 2>&1 || continue
        cand_path="$(command -v "$cand")"
        if _try_python "$cand_path"; then PY="$cand_path"; break; fi
    done
fi
command -v curl >/dev/null 2>&1 || fail "curl is required but was not found."

_require_python() {
    if [ -n "$PY" ]; then return 0; fi
    if [ "$PLATFORM" = "macos" ]; then
        if ! xcode-select -p >/dev/null 2>&1; then
            fail "Python 3.8+ is required (stock /usr/bin/python3 triggers an Xcode Command Line Tools installer). Run:  xcode-select --install   (or install from https://www.python.org/downloads/macos/) and run this launcher again."
        fi
        fail "Python 3.8+ is required. Install it with:  xcode-select --install   (or from python.org), then run this launcher again."
    fi
    fail "Python 3.8+ is required. Install it (e.g. 'sudo apt install python3') and run this launcher again."
}

_json_get() {
    local field="$1"
    if [ -n "$PY" ]; then
        "$PY" -c 'import json,sys; d=json.loads(sys.stdin.read()); v=d.get(sys.argv[1],""); print("0" if v is False else ("1" if v is True else ("" if v is None else v)))' "$field" 2>/dev/null
    elif [ "$PLATFORM" = "macos" ] && command -v osascript >/dev/null 2>&1; then
        local payload; payload="$(cat)"
        UAI_JSON="$payload" UAI_KEY="$field" osascript -l JavaScript -e 'ObjC.import("stdlib"); var s = ObjC.unwrap($.getenv("UAI_JSON")); var k = ObjC.unwrap($.getenv("UAI_KEY")); var d = JSON.parse(s); var v = d[k]; if (v === false) "0"; else if (v === true) "1"; else if (v == null) ""; else String(v);' 2>/dev/null
    fi
}

_json_reg_body() {
    if [ -n "$PY" ]; then
        "$PY" -c 'import json,os; print(json.dumps({"exam_lab_id": os.environ["LAB_ID"], "entry_password": os.environ["ENTRY_PW"], "roll_number": os.environ["ROLL"], "vm_hint": os.environ.get("VM_HINT", "")}))'
    elif [ "$PLATFORM" = "macos" ] && command -v osascript >/dev/null 2>&1; then
        osascript -l JavaScript -e 'ObjC.import("stdlib"); var g=function(k){return ObjC.unwrap($.getenv(k)||$(""));}; JSON.stringify({exam_lab_id:g("LAB_ID"),entry_password:g("ENTRY_PW"),roll_number:g("ROLL"),vm_hint:g("VM_HINT")});' 2>/dev/null
    else
        _require_python
    fi
}

STATE_DIR="$REAL_HOME/.uai_exam"
PROFILE_DIR="$STATE_DIR/kiosk_profile"
run_as_user mkdir -p "$STATE_DIR" 2>/dev/null || mkdir -p "$STATE_DIR"
if [ "$(id -u)" -eq 0 ] && [ -n "$REAL_USER" ] && [ "$REAL_USER" != "root" ]; then
    chown -R "$REAL_USER" "$STATE_DIR" >/dev/null 2>&1 || chown "$REAL_USER" "$STATE_DIR" >/dev/null 2>&1 || true
fi
chmod 700 "$STATE_DIR"
if [ "$PLATFORM" = "macos" ] && command -v xattr >/dev/null 2>&1; then
    case "$HERE" in
        "$REAL_HOME"|"$REAL_HOME/Downloads"|"$REAL_HOME/Desktop"|"$REAL_HOME/Documents"|"$HOME"|"$HOME/Downloads"|"$HOME/Desktop"|"$HOME/Documents"|"/"|"/tmp"|"/var/tmp")
            for qf in "$HERE"/exam_proctor_agent "$HERE"/exam_proctor_agent_* "$HERE"/proctor_agent.py "$HERE"/proctor_agent_posix.py "$HERE"/restore_workstation.sh "$HERE"/launch_exam_kiosk.sh "$HERE"/launch_exam_kiosk.command "$HERE"/UAI_Exam_Kiosk*.sh "$HERE"/UAI_Exam_Kiosk*.command; do
                [ -e "$qf" ] && xattr -d com.apple.quarantine "$qf" >/dev/null 2>&1 || true
            done
            ;;
        *)
            xattr -dr com.apple.quarantine "$HERE" >/dev/null 2>&1 || true
            ;;
    esac
fi

CA_SRC=""
CA_FROM_BUNDLE=0
[ -f "$HERE/server_ca.crt" ] && { CA_SRC="$HERE/server_ca.crt"; CA_FROM_BUNDLE=1; }
CA_FILE=""
if [ -n "$CA_SRC" ]; then cp -f "$CA_SRC" "$STATE_DIR/server_ca.crt" && CA_FILE="$STATE_DIR/server_ca.crt"; fi
if [ -z "$CA_FILE" ]; then
    case "$SERVER_URL" in
        https://*)
            if curl -s -f -k --max-time 8 "${SERVER_URL}api/kiosk/server_ca.crt" -o "$STATE_DIR/server_ca.crt" 2>/dev/null && [ -s "$STATE_DIR/server_ca.crt" ]; then
                CA_FILE="$STATE_DIR/server_ca.crt"
                CA_SRC="$CA_FILE"
            else
                rm -f "$STATE_DIR/server_ca.crt" >/dev/null 2>&1 || true
            fi
            ;;
    esac
fi

curlx() {
    case "$SERVER_URL" in
        https://*) if [ -n "$CA_FILE" ]; then curl -s -f -A "UAIExamLauncher/${PLATFORM}" --cacert "$CA_FILE" "$@"; else curl -s -f -A "UAIExamLauncher/${PLATFORM}" "$@"; fi ;;
        *) curl -s -f -A "UAIExamLauncher/${PLATFORM}" "$@" ;;
    esac
}

# ---- 2. administrator rights (browser policies; on Linux also the keyboard lock) ----------
echo "[ELEVATION] Administrator rights are required to lock this workstation."
sudo -v || fail "Administrator (sudo) rights are required to run the secure exam launcher."
# Keep sudo active in the background so cleanup can remove policies even after a long exam
( while true; do sudo -n true 2>/dev/null; sleep 60; kill -0 "$$" 2>/dev/null || exit; done ) 2>/dev/null &
SUDO_KEEPALIVE_PID=$!

# ---- 3. agent files (prefer native runnable binary; fall back to Python agent on mismatch) ---
AGENT_DIR="$STATE_DIR/agent"
run_as_user mkdir -p "$AGENT_DIR" 2>/dev/null || mkdir -p "$AGENT_DIR"
if [ "$(id -u)" -eq 0 ] && [ -n "$REAL_USER" ] && [ "$REAL_USER" != "root" ]; then
    chown "$REAL_USER" "$AGENT_DIR" >/dev/null 2>&1 || true
fi
AGENT_BIN=""
AGENT=""
BIN_CANDIDATE="$AGENT_DIR/exam_proctor_agent"
HOST_ARCH="$(uname -m)"
_try_bin() {
    local src="$1"
    if cp -f "$src" "$BIN_CANDIDATE" && chmod 755 "$BIN_CANDIDATE"; then
        [ "$PLATFORM" = "macos" ] && xattr -d com.apple.quarantine "$BIN_CANDIDATE" >/dev/null 2>&1 || true
        if "$BIN_CANDIDATE" --help >/dev/null 2>&1; then
            AGENT_BIN="$BIN_CANDIDATE"
            return 0
        fi
        rm -f "$BIN_CANDIDATE" >/dev/null 2>&1 || true
    fi
    return 1
}
LOCAL_BIN_SEEN=0
for cand_bin in \
    "$HERE/exam_proctor_agent_${PLATFORM}_${HOST_ARCH}" \
    "$HERE/exam_proctor_agent_darwin_${HOST_ARCH}" \
    "$HERE/client_agent/dist/exam_proctor_agent_${PLATFORM}_${HOST_ARCH}" \
    "$HERE/client_agent/dist/exam_proctor_agent_darwin_${HOST_ARCH}" \
    "$HERE/exam_proctor_agent" \
    "$HERE/exam_proctor_agent_${PLATFORM}" \
    "$HERE/client_agent/dist/exam_proctor_agent_${PLATFORM}"; do
    if [ -f "$cand_bin" ]; then
        LOCAL_BIN_SEEN=1
        _try_bin "$cand_bin" && break || true
    fi
done
if [ -z "$AGENT_BIN" ]; then
    if curlx "${SERVER_URL}api/kiosk/exam_proctor_agent_${PLATFORM}" -o "$BIN_CANDIDATE" 2>/dev/null && [ -s "$BIN_CANDIDATE" ]; then
        chmod 755 "$BIN_CANDIDATE"
        [ "$PLATFORM" = "macos" ] && xattr -d com.apple.quarantine "$BIN_CANDIDATE" >/dev/null 2>&1 || true
        if "$BIN_CANDIDATE" --help >/dev/null 2>&1; then
            AGENT_BIN="$BIN_CANDIDATE"
        else
            rm -f "$BIN_CANDIDATE" >/dev/null 2>&1 || true
        fi
    fi
fi
if [ -z "$AGENT_BIN" ]; then
    _require_python
    rm -f "$BIN_CANDIDATE" >/dev/null 2>&1 || true
    for f in proctor_agent.py proctor_agent_posix.py; do
        if [ -f "$HERE/$f" ]; then
            cp -f "$HERE/$f" "$AGENT_DIR/$f"
        elif [ -f "$HERE/client_agent/$f" ]; then
            cp -f "$HERE/client_agent/$f" "$AGENT_DIR/$f"
        else
            curlx "${SERVER_URL}api/kiosk/agent/$f" -o "$AGENT_DIR/$f" || fail "Could not obtain $f. Verify connectivity to the exam server."
        fi
    done
    AGENT="$AGENT_DIR/proctor_agent.py"
fi

run_agent() {
    if [ -n "$AGENT_BIN" ]; then
        "$AGENT_BIN" "$@"
    else
        PYTHONDONTWRITEBYTECODE=1 "$PY" "$AGENT" "$@"
    fi
}

run_agent_as_user() {
    if [ -n "$AGENT_BIN" ]; then
        run_as_user "$AGENT_BIN" "$@"
    else
        run_as_user env PYTHONDONTWRITEBYTECODE=1 "$PY" "$AGENT" "$@"
    fi
}

AGENT_PROC_MATCH="${AGENT_BIN:-$AGENT}"
VM_HINT=""
REMOTE_HINT=""
PREFLIGHT_OUT="$(run_agent --preflight-check 2>/dev/null)" ; PREFLIGHT_RC=$?
if [ "$PREFLIGHT_RC" -eq 43 ]; then
    REMOTE_HINT="$PREFLIGHT_OUT"
elif [ "$PREFLIGHT_RC" -eq 42 ]; then
    VM_HINT="$PREFLIGHT_OUT"
elif [ "$PREFLIGHT_RC" -ne 0 ] && [ -z "$PREFLIGHT_OUT" ]; then
    VM_HINT="$(run_agent --check-vm 2>/dev/null || true)"
    REMOTE_HINT="$(run_agent --check-remote 2>/dev/null || true)"
fi
if [ -n "$REMOTE_HINT" ]; then
    fail "Remote desktop / SSH / VNC session detected ($REMOTE_HINT). Examinations must be taken directly on your physical console display."
fi

# ---- 4. trust the server's private CA (HTTPS deployments only) -------------------------------
CA_TRUSTED=""
trust_ca() {
    [ -n "$CA_SRC" ] || return 0
    case "$SERVER_URL" in https://*) ;; *) return 0 ;; esac
    if [ "$CA_FROM_BUNDLE" -eq 0 ] && [ "${UAI_TRUST_FETCHED_CA:-0}" != "1" ]; then
        local fp="" ans=""
        if command -v openssl >/dev/null 2>&1; then
            fp="$(openssl x509 -in "$CA_SRC" -noout -fingerprint -sha256 2>/dev/null || true)"
        elif command -v shasum >/dev/null 2>&1; then
            fp="$(shasum -a 256 "$CA_SRC" 2>/dev/null || true)"
        fi
        echo "[TLS] Fetched server CA certificate (${fp:-unverified})."
        printf 'Install downloaded server CA into OS trust store for Chrome? [y/N]: '
        read -r ans || true
        case "$ans" in
            y|Y|yes|YES) ;;
            *) echo "[TLS] Skipping system trust store install for fetched CA."; return 0 ;;
        esac
    fi
    if [ "$PLATFORM" = "macos" ]; then
        if sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain "$CA_SRC" >/dev/null 2>&1; then
            CA_TRUSTED="mac"
            if command -v openssl >/dev/null 2>&1; then
                openssl x509 -in "$CA_SRC" -noout -fingerprint -sha1 2>/dev/null | sed 's/^.*=//; s/://g' > "$STATE_DIR/ca_sha1.txt" 2>/dev/null || true
            elif command -v shasum >/dev/null 2>&1; then
                shasum -a 1 "$CA_SRC" 2>/dev/null | awk '{print $1}' > "$STATE_DIR/ca_sha1.txt" 2>/dev/null || true
            fi
        fi
    else
        if command -v certutil >/dev/null 2>&1; then
            run_as_user mkdir -p "$REAL_HOME/.pki/nssdb" 2>/dev/null || mkdir -p "$REAL_HOME/.pki/nssdb"
            [ -f "$REAL_HOME/.pki/nssdb/cert9.db" ] || run_as_user certutil -d "sql:$REAL_HOME/.pki/nssdb" -N --empty-password >/dev/null 2>&1
            run_as_user certutil -d "sql:$REAL_HOME/.pki/nssdb" -A -t "C,," -n "UAI-Exam-CA" -i "$CA_SRC" >/dev/null 2>&1 && CA_TRUSTED="nss"
        fi
        if [ -d /usr/local/share/ca-certificates ] && command -v update-ca-certificates >/dev/null 2>&1; then
            sudo cp -f "$CA_SRC" /usr/local/share/ca-certificates/uai-exam-ca.crt && sudo update-ca-certificates >/dev/null 2>&1
        elif [ -d /etc/pki/ca-trust/source/anchors ] && command -v update-ca-trust >/dev/null 2>&1; then
            sudo cp -f "$CA_SRC" /etc/pki/ca-trust/source/anchors/uai-exam-ca.crt && sudo update-ca-trust extract >/dev/null 2>&1
        fi
        [ -n "$CA_TRUSTED" ] || echo "[WARN] Could not install the exam CA for the browser (install libnss3-tools: 'sudo apt install libnss3-tools')."
    fi
}
untrust_ca() {
    if [ "$PLATFORM" = "macos" ]; then
        if [ -n "$CA_SRC" ] && [ -f "$CA_SRC" ]; then
            sudo security remove-trusted-cert -d "$CA_SRC" >/dev/null 2>&1 || true
        fi
        if [ -f "$STATE_DIR/ca_sha1.txt" ]; then
            _ca_sha1="$(tr -cd '0-9A-Fa-f' < "$STATE_DIR/ca_sha1.txt" 2>/dev/null || true)"
            [ -n "$_ca_sha1" ] && sudo security delete-certificate -Z "$_ca_sha1" /Library/Keychains/System.keychain >/dev/null 2>&1 || true
        fi
        [ "$CA_TRUSTED" = "mac" ] && sudo security delete-certificate -c "UAI-Exam-CA" /Library/Keychains/System.keychain >/dev/null 2>&1 || true
    else
        command -v certutil >/dev/null 2>&1 && run_as_user certutil -d "sql:$REAL_HOME/.pki/nssdb" -D -n "UAI-Exam-CA" >/dev/null 2>&1
        if [ -f /usr/local/share/ca-certificates/uai-exam-ca.crt ]; then
            sudo rm -f /usr/local/share/ca-certificates/uai-exam-ca.crt && sudo update-ca-certificates --fresh >/dev/null 2>&1
        fi
        if [ -f /etc/pki/ca-trust/source/anchors/uai-exam-ca.crt ]; then
            sudo rm -f /etc/pki/ca-trust/source/anchors/uai-exam-ca.crt && command -v update-ca-trust >/dev/null 2>&1 && sudo update-ca-trust extract >/dev/null 2>&1 || true
        fi
    fi
    return 0
}

# ---- 5. registration (when the launcher was not personalised by the server) ----------------
if [ -z "$ROLL" ]; then
    printf 'Exam Lab ID (e.g. UAI-2026-CS101): '; read -r LAB_ID
    printf 'Your Roll Number: '; read -r ROLL
fi
ROLL="$(printf '%s' "$ROLL" | tr '[:lower:]' '[:upper:]')"
LAB_ID="$(printf '%s' "$LAB_ID" | tr '[:lower:]' '[:upper:]')"

if [ -z "$AGENT_KEY" ]; then
    TRIES=0
    while [ -z "$AGENT_KEY" ]; do
        TRIES=$((TRIES + 1))
        ENTRY_PW=""
        printf 'Exam entry password (announced by invigilator): '; read -r -s ENTRY_PW || true; echo
        BODY="$(LAB_ID="$LAB_ID" ENTRY_PW="$ENTRY_PW" ROLL="$ROLL" VM_HINT="$VM_HINT" _json_reg_body)"
        ENTRY_PW=""
        REG_CODE="000"
        REG_BODY=""
        REG_RESP="$(
            case "$SERVER_URL" in
                https://*) if [ -n "$CA_FILE" ]; then curl -s -A "UAIExamLauncher/${PLATFORM}" -w '\n%{http_code}' --cacert "$CA_FILE" --max-time 15 -H 'Content-Type: application/json' -d "$BODY" "${SERVER_URL}api/agent/register" 2>/dev/null; else curl -s -A "UAIExamLauncher/${PLATFORM}" -w '\n%{http_code}' --max-time 15 -H 'Content-Type: application/json' -d "$BODY" "${SERVER_URL}api/agent/register" 2>/dev/null; fi ;;
                *) curl -s -A "UAIExamLauncher/${PLATFORM}" -w '\n%{http_code}' --max-time 15 -H 'Content-Type: application/json' -d "$BODY" "${SERVER_URL}api/agent/register" 2>/dev/null ;;
            esac
        )"
        REG_CODE="$(printf '%s' "$REG_RESP" | tail -n1)"
        REG_BODY="$(printf '%s' "$REG_RESP" | sed '$d')"
        ERR_DETAIL=""
        if [ "$REG_CODE" = "200" ] && [ -n "$REG_BODY" ]; then
            SLOT_ID="$(_json_get "slot_id" <<<"$REG_BODY" 2>/dev/null)"
            AGENT_KEY="$(_json_get "agent_key" <<<"$REG_BODY" 2>/dev/null)"
            ROLL="$(_json_get "roll_number" <<<"$REG_BODY" 2>/dev/null)"
        elif [ -n "$REG_BODY" ]; then
            ERR_DETAIL="$(_json_get "detail" <<<"$REG_BODY" 2>/dev/null || true)"
            if [ "$REG_CODE" = "403" ] && printf '%s' "$ERR_DETAIL" | grep -qi "virtual machine"; then
                fail "$ERR_DETAIL"
            fi
        fi
        if [ -z "$AGENT_KEY" ]; then
            if [ "$REG_CODE" = "000" ] || [ -z "$REG_CODE" ]; then
                echo "[AGENT] Registration failed - cannot reach exam server at $SERVER_URL (check network/firewall/port)."
            elif [ -n "$ERR_DETAIL" ]; then
                echo "[AGENT] Registration failed (HTTP $REG_CODE): $ERR_DETAIL"
            else
                echo "[AGENT] Registration failed (HTTP ${REG_CODE:-?}) - invalid Lab ID, roll number, entry password, or exam inactive."
            fi
            [ "$TRIES" -ge 5 ] && fail "Maximum registration attempts exceeded. Call the invigilator."
        fi
    done
    echo "[AGENT] Registered successfully for examination."
fi

if [ -n "$VM_HINT" ]; then
    BLOCK_VM="1"
    if [ -n "$SLOT_ID" ]; then
        VM_POL="$(curlx --max-time 5 "${SERVER_URL}api/public/vm-policy?slot_id=${SLOT_ID}" 2>/dev/null || true)"
        if [ -n "$VM_POL" ]; then
            BLOCK_VM="$(_json_get "block_vm" <<<"$VM_POL" 2>/dev/null || echo "1")"
            [ "$BLOCK_VM" = "0" ] || BLOCK_VM="1"
        fi
    fi
    if [ "$BLOCK_VM" = "1" ]; then
        fail "Virtual machine / container / WSL environment detected ($VM_HINT). Examinations must be taken directly on your physical host operating system."
    fi
fi

if [ -n "$PY" ]; then
    UAI_FINISH_TOKEN="$("$PY" -c 'import secrets; print(secrets.token_hex(16))' 2>/dev/null || true)"
else
    UAI_FINISH_TOKEN=""
fi
[ -n "$UAI_FINISH_TOKEN" ] || UAI_FINISH_TOKEN="$(openssl rand -hex 16 2>/dev/null || od -An -tx1 -N16 /dev/urandom 2>/dev/null | tr -d ' \n' || echo "FIN_$(date +%s)_$$")"
export UAI_FINISH_TOKEN
FLAG="$STATE_DIR/finished_${ROLL}.flag"
rm -f "$FLAG" "$STATE_DIR"/finished*.flag /tmp/uai_exam/finished*.flag "$HOME/.uai_exam"/finished*.flag >/dev/null 2>&1 || true

has_valid_finish_flag() {
    local f
    for f in "$FLAG" "$STATE_DIR"/finished*.flag /tmp/uai_exam/finished*.flag "$HOME/.uai_exam"/finished*.flag; do
        [ -f "$f" ] || continue
        if [ -z "${UAI_FINISH_TOKEN:-}" ] || grep -qF "$UAI_FINISH_TOKEN" "$f" 2>/dev/null; then
            return 0
        fi
    done
    return 1
}

# ---- 6. platform notes shown before lock-down -------------------------------------------------
if [ "$PLATFORM" = "macos" ]; then
    echo
    echo "[macOS] The security agent needs the Accessibility permission to lock the keyboard."
    echo "        System Settings > Privacy & Security > Accessibility (and Input Monitoring):"
    echo "        enable your Terminal app. The exam does not start until the agent reports in."
else
    SESSION_TYPE="${XDG_SESSION_TYPE:-unknown}"
    echo
    echo "[Linux] Session type: $SESSION_TYPE"
    [ "$SESSION_TYPE" = "wayland" ] && echo "        Wayland cannot report the focused window: keyboard lock, process killer and browser lock stay active; for full enforcement log in with an 'Xorg' session."
    command -v xdotool >/dev/null 2>&1 || echo "[WARN] 'xdotool' not found - window-focus enforcement disabled (sudo apt install xdotool)."
    if ! command -v xsel >/dev/null 2>&1 && ! command -v xclip >/dev/null 2>&1 && ! command -v wl-copy >/dev/null 2>&1; then
        echo "[WARN] No clipboard tool (xsel/xclip/wl-clipboard) - system clipboard will not be flushed."
    fi
fi

# ---- 7. locate Google Chrome (strictly Chrome only) & close pre-existing unauthorized apps ----
if [ "$PLATFORM" = "macos" ]; then
    MAC_TERM_FIRST=("Google Chrome" "Microsoft Edge" "Brave Browser" "Opera" "Firefox" "Safari" "Vivaldi" "Arc" "iPhone Mirroring" "Antigravity" "ChatGPT" "Claude" "Gemini" "Cursor" "Windsurf" "Code" "Visual Studio Code" "Xcode" "AnyDesk" "TeamViewer" "RustDesk" "Discord" "Slack" "WhatsApp" "Telegram" "Messages" "Mail" "FaceTime" "Notes" "TextEdit" "Preview" "Calculator" "System Settings" "Music" "Photos" "zoom.us" "OBS")
    _MAC_HAD_RUNNING=()
    for app_proc in "${MAC_TERM_FIRST[@]}"; do
        if pgrep -ix "$app_proc" >/dev/null 2>&1; then
            _MAC_HAD_RUNNING+=("$app_proc")
            run_as_user osascript -e "tell application \"$app_proc\" to quit" >/dev/null 2>&1 || true
            pkill -TERM -ix "$app_proc" >/dev/null 2>&1 || true
        fi
    done
    pgrep -f "Visual Studio Code\.app/Contents/MacOS/Electron" >/dev/null 2>&1 && pkill -TERM -f "Visual Studio Code\.app/Contents/MacOS/Electron" >/dev/null 2>&1 || true
    pgrep -f "Antigravity\.app/Contents/MacOS/Electron" >/dev/null 2>&1 && pkill -TERM -f "Antigravity\.app/Contents/MacOS/Electron" >/dev/null 2>&1 || true
    [ "${#_MAC_HAD_RUNNING[@]}" -gt 0 ] && sleep 1
    for app_proc in "${_MAC_HAD_RUNNING[@]+"${_MAC_HAD_RUNNING[@]}"}"; do
        pkill -KILL -ix "$app_proc" >/dev/null 2>&1 || true
    done
    pgrep -f "Visual Studio Code\.app/Contents/MacOS/Electron" >/dev/null 2>&1 && pkill -KILL -f "Visual Studio Code\.app/Contents/MacOS/Electron" >/dev/null 2>&1 || true
    pgrep -f "Antigravity\.app/Contents/MacOS/Electron" >/dev/null 2>&1 && pkill -KILL -f "Antigravity\.app/Contents/MacOS/Electron" >/dev/null 2>&1 || true
    # Run synchronous agent --preclean so all background applications terminate BEFORE entering the exam
    run_agent_as_user --preclean >/dev/null 2>&1 || true
else
    LINUX_PREKILL=(google-chrome chrome chromium chromium-browser microsoft-edge msedge brave firefox opera vivaldi discord slack telegram whatsapp chatgpt claude cursor windsurf anydesk teamviewer rustdesk obs code)
    for app_proc in "${LINUX_PREKILL[@]}"; do
        pkill -TERM -x "$app_proc" >/dev/null 2>&1 || true
    done
    sleep 1
    for app_proc in "${LINUX_PREKILL[@]}"; do
        pkill -KILL -x "$app_proc" >/dev/null 2>&1 || true
    done
    run_agent --preclean >/dev/null 2>&1 || true
fi
BROWSER=""
if [ "$PLATFORM" = "macos" ]; then
    for b in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
             "$REAL_HOME/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
             "$HOME/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; do
        if [ -x "$b" ]; then BROWSER="$b"; break; fi
    done
else
    for b in google-chrome google-chrome-stable /opt/google/chrome/chrome; do
        if command -v "$b" >/dev/null 2>&1; then BROWSER="$(command -v "$b")"; break; fi
        [ -x "$b" ] && { BROWSER="$b"; break; }
    done
fi
[ -n "$BROWSER" ] || fail "Official Google Chrome was not found. Edge, Brave, Opera, Firefox, and Chromium are blocked. Install Google Chrome and run this launcher again."

# ---- 8. cleanup (always runs: normal end, Ctrl+C, closed terminal) -----------------------------------
BROWSER_PID=""
AGENT_PID=""
CAFFEINATE_PID=""
CLEANED=""
EXAM_LAUNCHED=0
cleanup() {
    [ -n "$CLEANED" ] && return 0
    CLEANED=1
    echo
    echo "==============================================================================="
    echo "[RESTORE] Examination concluded. Restoring workstation..."
    echo "==============================================================================="
    [ -n "${BROWSER_PID:-}" ] && kill "$BROWSER_PID" >/dev/null 2>&1
    pkill -f -- "--user-data-dir=$PROFILE_DIR" >/dev/null 2>&1
    # stop the agent: SIGTERM lets it release the keyboard, volume, and Dock/trackpad settings itself
    if [ -n "${AGENT_PROC_MATCH:-}" ]; then
        pkill -TERM -f "$AGENT_PROC_MATCH" >/dev/null 2>&1 || sudo pkill -TERM -f "$AGENT_PROC_MATCH" >/dev/null 2>&1 || true
        _t_wait=0
        while [ "$_t_wait" -lt 40 ]; do
            pgrep -f "$AGENT_PROC_MATCH" >/dev/null 2>&1 || break
            sleep 0.25
            _t_wait=$((_t_wait + 1))
        done
        pkill -KILL -f "$AGENT_PROC_MATCH" >/dev/null 2>&1 || sudo pkill -KILL -f "$AGENT_PROC_MATCH" >/dev/null 2>&1 || true
    fi
    if [ "$PLATFORM" = "linux" ]; then
        sudo pkill -KILL -f "UAI Exam Virtual Keyboard" >/dev/null 2>&1 || true
    else
        pkill -KILL -f "UAI Exam Virtual Keyboard" >/dev/null 2>&1 || true
    fi
    POLICY_RESTORE_OK=0
    if [ -n "$AGENT_BIN" ]; then
        sudo "$AGENT_BIN" --policy restore --server "$SERVER_URL" --state-dir "$STATE_DIR" >/dev/null 2>&1 && POLICY_RESTORE_OK=1
    elif [ -n "$AGENT" ]; then
        sudo env PYTHONDONTWRITEBYTECODE=1 "$PY" "$AGENT" --policy restore --server "$SERVER_URL" --state-dir "$STATE_DIR" >/dev/null 2>&1 && POLICY_RESTORE_OK=1
    fi
    if [ "$POLICY_RESTORE_OK" -eq 0 ] || [ -f "$STATE_DIR/dock_state.json" ]; then
        if [ -f "$HERE/restore_workstation.sh" ]; then
            if [ "$EXAM_LAUNCHED" -eq 0 ]; then
                sudo env "SUDO_USER=${REAL_USER}" bash "$HERE/restore_workstation.sh" --keep-logs >/dev/null 2>&1 && POLICY_RESTORE_OK=1 || true
            else
                sudo env "SUDO_USER=${REAL_USER}" bash "$HERE/restore_workstation.sh" --force >/dev/null 2>&1 && POLICY_RESTORE_OK=1 || true
            fi
        fi
    fi
    if [ "$PLATFORM" = "macos" ]; then
        pkill -u "$REAL_USER" -x say >/dev/null 2>&1 || true
        if [ "$POLICY_RESTORE_OK" -eq 0 ] && [ ! -f "$STATE_DIR/volume_state.json" ]; then
            run_as_user osascript -e 'set volume without output muted' >/dev/null 2>&1 || true
        fi
    else
        command -v wpctl >/dev/null 2>&1 && run_as_user wpctl set-mute @DEFAULT_AUDIO_SINK@ 0 >/dev/null 2>&1 || true
        command -v pactl >/dev/null 2>&1 && run_as_user pactl set-sink-mute @DEFAULT_SINK@ 0 >/dev/null 2>&1 || true
        command -v amixer >/dev/null 2>&1 && sudo amixer -c 0 set Headphone unmute 100% >/dev/null 2>&1 || true
    fi
    untrust_ca
    [ -n "${SUDO_KEEPALIVE_PID:-}" ] && kill "$SUDO_KEEPALIVE_PID" >/dev/null 2>&1
    [ -n "${CAFFEINATE_PID:-}" ] && kill "$CAFFEINATE_PID" >/dev/null 2>&1
    [ "$PLATFORM" = "macos" ] && pkill -f "caffeinate -dims -w $$" >/dev/null 2>&1 || true
    rm -f /tmp/uai_exam/finished*.flag >/dev/null 2>&1 || true
    rmdir /tmp/uai_exam >/dev/null 2>&1 || true
    if [ "$EXAM_LAUNCHED" -eq 1 ] && [ "${FAST_FAILS:-0}" -lt 5 ] && [ "${POLICY_RESTORE_OK:-0}" -eq 1 ]; then
        if [ "${UAI_KEEP_LAB_FILES:-0}" = "1" ] || [ -f "$HERE/KEEP_LAB_FILES.flag" ]; then
            rm -f "$STATE_DIR"/finished*.flag "$STATE_DIR"/dock_state.json "$STATE_DIR"/volume_state.json "$STATE_DIR"/bt_state.json >/dev/null 2>&1 || true
        else
            sudo rm -rf "$STATE_DIR" >/dev/null 2>&1 || rm -rf "$STATE_DIR" >/dev/null 2>&1
        fi
    elif [ "$EXAM_LAUNCHED" -eq 1 ] && [ "${FAST_FAILS:-0}" -lt 5 ]; then
        echo "[WARN] Preserving $STATE_DIR because automated policy/state restore reported incomplete status."
    fi
    if [ "$EXAM_LAUNCHED" -eq 1 ] && [ "${FAST_FAILS:-0}" -lt 5 ] && [ "${UAI_KEEP_LAB_FILES:-0}" != "1" ] && [ ! -f "$HERE/KEEP_LAB_FILES.flag" ]; then
        for zdir in "$REAL_HOME/Downloads" "$REAL_HOME/Desktop" "$REAL_HOME/Documents" "$HERE" "$(dirname "$HERE")"; do
            [ -d "$zdir" ] && rm -f "$zdir"/UAI_Exam_Kiosk*.zip "$zdir"/Exam_Kiosk*.zip >/dev/null 2>&1 || true
            if [ -d "$zdir" ] && [ "$POLICY_RESTORE_OK" -eq 1 ]; then
                for dup in "$zdir"/UAI_Exam_Kiosk* "$zdir"/Exam_Kiosk*; do
                    [ -d "$dup" ] || continue
                    [ "$dup" = "$HERE" ] && continue
                    [ -e "$dup/KEEP_LAB_FILES.flag" ] && continue
                    [ -d "$dup/.git" ] || [ -d "$dup/backend" ] || [ -d "$dup/client_agent" ] || [ -d "$dup/tests" ] && continue
                    if [ -f "$dup/launch_exam_kiosk.sh" ] || [ -f "$dup/exam_proctor_agent" ] || [ -f "$dup/restore_workstation.sh" ]; then
                        rm -rf "$dup" >/dev/null 2>&1 || true
                    fi
                done
            fi
        done
        for tdir in "$REAL_HOME/.Trash" "$REAL_HOME/.local/share/Trash/files" "$REAL_HOME/.local/share/Trash/info"; do
            [ -d "$tdir" ] && rm -rf "$tdir"/UAI_Exam_Kiosk* "$tdir"/Exam_Kiosk* >/dev/null 2>&1 || true
        done
        if [ ! -d "$HERE/.git" ] && [ ! -d "$HERE/backend" ] && [ ! -d "$HERE/client_agent" ] && [ ! -d "$HERE/tests" ]; then
            cd /tmp >/dev/null 2>&1 || true
            if [ "$POLICY_RESTORE_OK" -eq 1 ]; then
                case "$HERE" in
                    "$REAL_HOME"|"$REAL_HOME/Downloads"|"$REAL_HOME/Desktop"|"$REAL_HOME/Documents"|"$HOME"|"$HOME/Downloads"|"$HOME/Desktop"|"$HOME/Documents"|"/"|"/tmp"|"/var/tmp")
                        rm -f "$HERE"/exam_proctor_agent "$HERE"/exam_proctor_agent_* "$HERE"/proctor_agent.py "$HERE"/proctor_agent_posix.py "$HERE"/server_ca.crt "$HERE"/README_INSTRUCTIONS.txt "$HERE"/restore_workstation.sh "$HERE"/launch_exam_kiosk.sh "$HERE"/launch_exam_kiosk.command "$HERE"/UAI_Exam_Kiosk*.sh "$HERE"/UAI_Exam_Kiosk*.command >/dev/null 2>&1 || true
                        ;;
                    *)
                        rm -f "$HERE"/exam_proctor_agent "$HERE"/exam_proctor_agent_* "$HERE"/proctor_agent.py "$HERE"/proctor_agent_posix.py "$HERE"/server_ca.crt "$HERE"/README_INSTRUCTIONS.txt "$HERE"/restore_workstation.sh "$HERE"/launch_exam_kiosk.sh "$HERE"/launch_exam_kiosk.command "$HERE"/UAI_Exam_Kiosk*.sh "$HERE"/UAI_Exam_Kiosk*.command "$HERE"/.DS_Store "$HERE"/._* "$HERE"/finished*.flag "$HERE"/*.log >/dev/null 2>&1 || true
                        rm -rf "$HERE"/__pycache__ >/dev/null 2>&1 || true
                        rmdir "$HERE" >/dev/null 2>&1 || true
                        ;;
                esac
            else
                echo "[WARN] Policy restore was incomplete; keeping $HERE/restore_workstation.sh for manual recovery."
            fi
        fi
    else
        echo "[INFO] Preserving installer & restore scripts ($HERE/restore_workstation.sh) and log ($STATE_DIR/agent.log)."
    fi
    echo "[DONE] Workstation unlocked and cleaned up successfully."
}
trap 'cleanup; exit 0' HUP TERM
trap 'cleanup' EXIT

# ---- 9. lock-down ------------------------------------------------------------------------------------------
echo "[SECURITY] Enforcing browser security policies..."
trust_ca
if [ -n "$AGENT_BIN" ]; then
    sudo "$AGENT_BIN" --policy apply --server "$SERVER_URL" --state-dir "$STATE_DIR" || echo "[WARN] Browser policies could not be applied."
else
    sudo env PYTHONDONTWRITEBYTECODE=1 "$PY" "$AGENT" --policy apply --server "$SERVER_URL" --state-dir "$STATE_DIR" || echo "[WARN] Browser policies could not be applied."
fi

# Note: Audio volume snapshotting & 100% enforcement, Dock, Mission Control, gsettings workspaces & xinput trackpad
# are all snapshotted first and locked inside PosixWatchdog so pre-exam volume & prefs are preserved cleanly.
if [ "$PLATFORM" != "macos" ]; then
    run_as_user pactl set-sink-port @DEFAULT_SINK@ analog-output-speaker >/dev/null 2>&1 || true
    amixer -c 0 set Headphone mute 0% >/dev/null 2>&1 || true
    amixer -c 0 set Speaker unmute >/dev/null 2>&1 || true
fi

if [ "$PLATFORM" = "macos" ]; then
    IS_TRUSTED="0"
    run_agent_as_user --check-ax >/dev/null 2>&1 && IS_TRUSTED="1"
    while [ "$IS_TRUSTED" != "1" ]; do
        echo
        echo "==============================================================================="
        echo "  [PERMISSIONS] macOS Accessibility permission required for the keyboard lock."
        echo "  Please enable Terminal / Python / exam_proctor_agent in:"
        echo "    System Settings > Privacy & Security > Accessibility (and Input Monitoring)"
        echo "  On macOS 15+, also ensure Google Chrome is enabled under Local Network & Camera."
        echo "==============================================================================="
        open "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility" 2>/dev/null || true
        printf "  Press Enter after granting Accessibility permission (or Ctrl+C to abort)... "
        read -r _ || exit 130
        IS_TRUSTED="0"
        run_agent_as_user --check-ax >/dev/null 2>&1 && IS_TRUSTED="1"
        if [ "$IS_TRUSTED" != "1" ]; then
            echo "[ERROR] Accessibility permission is still NOT granted. Keyboard lock cannot be enforced."
        fi
    done
    echo "[SECURITY] Accessibility permission verified."
fi

# ---- 10. kiosk browser prep (on macOS, raise Chrome first so agent 2ms guard never penalises launch) ----
trap '' INT TSTP QUIT   # prevent background Ctrl+C / Ctrl+Z aborts once the kiosk exam starts
KIOSK_URL="${SERVER_URL}?kiosk=1&lab=${LAB_ID}&roll=${ROLL}"
ORIGIN_SCHEME="${SERVER_URL%%://*}"
ORIGIN_HOST="${SERVER_URL#*://}"
ORIGIN_HOST="${ORIGIN_HOST%%/*}"
SERVER_ORIGIN="${ORIGIN_SCHEME}://${ORIGIN_HOST}"
rm -rf "$PROFILE_DIR" >/dev/null 2>&1 || sudo rm -rf "$PROFILE_DIR" >/dev/null 2>&1 || true
run_as_user mkdir -p "$PROFILE_DIR" 2>/dev/null || mkdir -p "$PROFILE_DIR"
EXTRA_FLAGS=""
[ "$PLATFORM" = "macos" ] && EXTRA_FLAGS="--use-mock-keychain --password-store=basic"
[ "$PLATFORM" = "linux" ] && EXTRA_FLAGS="--password-store=basic ${DISPLAY:+--ozone-platform=x11}"
[ "$PLATFORM" = "linux" ] && [ -z "${DISPLAY:-}" ] && EXTRA_FLAGS="--password-store=basic --ozone-platform-hint=auto"
MEDIA_ORIGIN_FLAG=""
[ -n "$SERVER_ORIGIN" ] && MEDIA_ORIGIN_FLAG="--unsafely-treat-insecure-origin-as-secure=$SERVER_ORIGIN"

_launch_chrome() {
    rm -f "$PROFILE_DIR"/Singleton* >/dev/null 2>&1 || sudo rm -f "$PROFILE_DIR"/Singleton* >/dev/null 2>&1 || true
    if [ "$PLATFORM" = "macos" ]; then
        # macOS Chrome 158 ignores true fullscreen under --kiosk; --app=... --start-fullscreen hides tabs, URL bar, Dock, and enters native Space fullscreen.
        # shellcheck disable=SC2086
        run_as_user "$BROWSER" --app="$KIOSK_URL" --start-fullscreen --user-data-dir="$PROFILE_DIR" --no-first-run --no-default-browser-check --noerrdialogs --test-type --disable-extensions \
            --disable-sync --disable-translate --disable-print-preview --disable-search-engine-choice-screen \
            --no-experiments --disable-infobars --disable-notifications --disable-hang-monitor --disable-prompt-on-repost \
            --autoplay-policy=no-user-gesture-required $MEDIA_ORIGIN_FLAG --use-fake-ui-for-media-stream \
            --disable-features=Translate,OverscrollHistoryNavigation,TouchpadOverscrollHistoryNavigation,CalculateNativeWinOcclusion,TabSearch,DownloadBubble,DownloadBubbleV2,SideBySide,TabOrganization,HistoryEmbeddings,ProductSpecifications,Glic,EdgeSidebar,msEdgeSidebarV2,Copilot,OptimizationGuideModelDownloading,Compose,LensOverlay,SidePanel,SidePanelPinning,CustomizeChromeSidePanel,ReadAnything,SearchEngineChoiceScreen,ChromeLabs,MediaRouter,GlobalMediaControls,PrivacySandboxSettings4,EdgeContextClues,EdgeDesigner,EdgeImageCreator \
            --overscroll-history-navigation=0 --disable-pinch --disable-session-crashed-bubble --disable-background-networking --disable-background-mode \
            --disable-component-update $EXTRA_FLAGS >/dev/null 2>&1 &
    else
        # shellcheck disable=SC2086
        run_as_user "$BROWSER" --kiosk --user-data-dir="$PROFILE_DIR" --no-first-run --no-default-browser-check --noerrdialogs --disable-extensions \
            --disable-sync --disable-translate --disable-print-preview --disable-search-engine-choice-screen \
            --no-experiments --disable-infobars --disable-notifications --disable-hang-monitor --disable-prompt-on-repost \
            --autoplay-policy=no-user-gesture-required $MEDIA_ORIGIN_FLAG --use-fake-ui-for-media-stream \
            --disable-features=Translate,OverscrollHistoryNavigation,TouchpadOverscrollHistoryNavigation,TabSearch,DownloadBubble,DownloadBubbleV2,SideBySide,TabOrganization,HistoryEmbeddings,ProductSpecifications,Glic,EdgeSidebar,msEdgeSidebarV2,Copilot,OptimizationGuideModelDownloading,Compose,LensOverlay,SidePanel,SidePanelPinning,CustomizeChromeSidePanel,ReadAnything,SearchEngineChoiceScreen,ChromeLabs,MediaRouter,GlobalMediaControls,PrivacySandboxSettings4,EdgeContextClues,EdgeDesigner,EdgeImageCreator \
            --overscroll-history-navigation=0 --disable-pinch --disable-session-crashed-bubble --disable-background-networking --disable-background-mode \
            --disable-component-update $EXTRA_FLAGS "$KIOSK_URL" >/dev/null 2>&1 &
    fi
    BROWSER_PID=$!
}

echo "[AGENT] Initializing proctoring agent and keyboard lock..."
CA_ARGS=()
case "$SERVER_URL" in
    https://*) [ -n "$CA_FILE" ] && CA_ARGS=(--ca-cert "$CA_FILE") ;;
esac
if [ "$PLATFORM" = "linux" ]; then
    REAL_UID="$(id -u "$REAL_USER" 2>/dev/null || echo "")"
    if [ -z "${DISPLAY:-}" ] && [ -d /tmp/.X11-unix ]; then
        for sock in /tmp/.X11-unix/X*; do
            [ -S "$sock" ] && { DISPLAY=":${sock##*/X}"; break; }
        done
    fi
    [ -z "${XDG_RUNTIME_DIR:-}" ] && [ -n "$REAL_UID" ] && [ -d "/run/user/$REAL_UID" ] && XDG_RUNTIME_DIR="/run/user/$REAL_UID"
    [ -z "${DBUS_SESSION_BUS_ADDRESS:-}" ] && [ -n "$REAL_UID" ] && [ -S "/run/user/$REAL_UID/bus" ] && DBUS_SESSION_BUS_ADDRESS="unix:path=/run/user/$REAL_UID/bus"
    if [ -n "$AGENT_BIN" ]; then
        sudo -n env "HOME=${REAL_HOME}" "SUDO_USER=${REAL_USER}" "DISPLAY=${DISPLAY:-}" "XAUTHORITY=${XAUTHORITY:-$REAL_HOME/.Xauthority}" \
            "WAYLAND_DISPLAY=${WAYLAND_DISPLAY:-}" "XDG_RUNTIME_DIR=${XDG_RUNTIME_DIR:-}" "XDG_SESSION_TYPE=${XDG_SESSION_TYPE:-}" \
            "XDG_SESSION_ID=${XDG_SESSION_ID:-}" "DBUS_SESSION_BUS_ADDRESS=${DBUS_SESSION_BUS_ADDRESS:-}" \
            "UAI_FINISH_TOKEN=${UAI_FINISH_TOKEN}" \
            "$AGENT_BIN" --server "$SERVER_URL" --roll "$ROLL" --slot "$SLOT_ID" --key "$AGENT_KEY" --state-dir "$STATE_DIR" ${CA_ARGS[@]+"${CA_ARGS[@]}"} </dev/null >"$STATE_DIR/agent.log" 2>&1 &
    else
        sudo -n env PYTHONDONTWRITEBYTECODE=1 "HOME=${REAL_HOME}" "SUDO_USER=${REAL_USER}" "DISPLAY=${DISPLAY:-}" "XAUTHORITY=${XAUTHORITY:-$REAL_HOME/.Xauthority}" \
            "WAYLAND_DISPLAY=${WAYLAND_DISPLAY:-}" "XDG_RUNTIME_DIR=${XDG_RUNTIME_DIR:-}" "XDG_SESSION_TYPE=${XDG_SESSION_TYPE:-}" \
            "XDG_SESSION_ID=${XDG_SESSION_ID:-}" "DBUS_SESSION_BUS_ADDRESS=${DBUS_SESSION_BUS_ADDRESS:-}" \
            "UAI_FINISH_TOKEN=${UAI_FINISH_TOKEN}" \
            "$PY" "$AGENT" --server "$SERVER_URL" --roll "$ROLL" --slot "$SLOT_ID" --key "$AGENT_KEY" --state-dir "$STATE_DIR" ${CA_ARGS[@]+"${CA_ARGS[@]}"} </dev/null >"$STATE_DIR/agent.log" 2>&1 &
    fi
else
    # Start MacEventTap + Dock lock BEFORE launching Chrome so no unguarded startup window exists.
    run_as_user touch "$STATE_DIR/agent.log" >/dev/null 2>&1 || : >"$STATE_DIR/agent.log" 2>/dev/null || true
    if [ "$(id -u)" -eq 0 ] && [ -n "$REAL_USER" ] && [ "$REAL_USER" != "root" ]; then
        chown "$REAL_USER" "$STATE_DIR/agent.log" >/dev/null 2>&1 || true
    fi
    if [ -n "$AGENT_BIN" ]; then
        run_as_user env "HOME=${REAL_HOME}" "UAI_FINISH_TOKEN=${UAI_FINISH_TOKEN}" \
            "$AGENT_BIN" --server "$SERVER_URL" --roll "$ROLL" --slot "$SLOT_ID" --key "$AGENT_KEY" --state-dir "$STATE_DIR" ${CA_ARGS[@]+"${CA_ARGS[@]}"} \
            >"$STATE_DIR/agent.log" 2>&1 &
    else
        run_as_user env PYTHONDONTWRITEBYTECODE=1 "HOME=${REAL_HOME}" "UAI_FINISH_TOKEN=${UAI_FINISH_TOKEN}" \
            "$PY" "$AGENT" --server "$SERVER_URL" --roll "$ROLL" --slot "$SLOT_ID" --key "$AGENT_KEY" --state-dir "$STATE_DIR" ${CA_ARGS[@]+"${CA_ARGS[@]}"} \
            >"$STATE_DIR/agent.log" 2>&1 &
    fi
fi
AGENT_PID=$!
_agent_alive() {
    [ -n "${AGENT_PID:-}" ] || return 1
    if [ "$PLATFORM" = "linux" ]; then
        sudo -n kill -0 "$AGENT_PID" 2>/dev/null || kill -0 "$AGENT_PID" 2>/dev/null
    else
        kill -0 "$AGENT_PID" 2>/dev/null
    fi
}
sleep 2
if ! _agent_alive; then
    echo "[ERROR] The security agent exited immediately:"; tail -n 15 "$STATE_DIR/agent.log" 2>/dev/null
    fail "The security agent could not start. Call the invigilator."
fi

PRELAUNCHED_BROWSER=0
if [ "$PLATFORM" = "macos" ]; then
    pkill -9 -ix "Google Chrome" >/dev/null 2>&1 || true
    if command -v caffeinate >/dev/null 2>&1; then
        run_as_user caffeinate -dims -w "$$" >/dev/null 2>&1 &
        CAFFEINATE_PID=$!
    fi
    echo "[KIOSK] Launching locked examination display..."
    STARTED="$(date +%s)"
    _launch_chrome
    PRELAUNCHED_BROWSER=1
    sleep 1
fi

EXAM_LAUNCHED=1
FAST_FAILS=0
while :; do
    if [ "$PRELAUNCHED_BROWSER" -eq 1 ]; then
        PRELAUNCHED_BROWSER=0
    else
        echo "[KIOSK] Launching locked examination display..."
        STARTED="$(date +%s)"
        _launch_chrome
    fi
    while kill -0 "$BROWSER_PID" 2>/dev/null; do
        if has_valid_finish_flag || ! _agent_alive; then
            kill "$BROWSER_PID" >/dev/null 2>&1
            pkill -f -- "--user-data-dir=$PROFILE_DIR" >/dev/null 2>&1
            break
        fi
        sleep 2
    done
    _w=0
    while [ "$_w" -lt 14 ]; do
        has_valid_finish_flag && break
        if ! _agent_alive; then break; fi
        if [ $((_w % 4)) -eq 0 ] && [ -n "${SLOT_ID:-}" ] && [ -n "${ROLL:-}" ] && [ -n "${AGENT_KEY:-}" ]; then
            _hb=$(curlx -X POST "${SERVER_URL}api/agent/heartbeat" -H "Content-Type: application/json" \
                -d "{\"slot_id\":\"$SLOT_ID\",\"roll_number\":\"$ROLL\",\"agent_key\":\"$AGENT_KEY\",\"info\":{},\"events\":[]}" 2>/dev/null || true)
            if printf '%s' "$_hb" | grep -qE '"(exam_finished|finished)"[[:space:]]*:[[:space:]]*true|"command"[[:space:]]*:[[:space:]]*"(exit|finish|finished|submitted|evacuate)"|"status"[[:space:]]*:[[:space:]]*"(SUBMITTED|COMPLETED|FINISHED|REMOVED|EVACUATED)"'; then
                printf '%s|done' "${UAI_FINISH_TOKEN:-fin}" > "$FLAG" 2>/dev/null || true
                break
            fi
        fi
        sleep 0.5
        _w=$((_w + 1))
    done
    has_valid_finish_flag && break
    if ! _agent_alive; then
        echo "[INFO] Security agent terminated cleanly."; break
    fi
    if [ $(( $(date +%s) - STARTED )) -lt 5 ]; then FAST_FAILS=$((FAST_FAILS + 1)); else FAST_FAILS=0; fi
    if [ "$FAST_FAILS" -ge 5 ]; then echo "[ERROR] The browser keeps closing immediately. Call the invigilator."; break; fi
    echo "[KIOSK] Exam display was closed unexpectedly before submission. Re-engaging kiosk..."
done

cleanup
sleep 3
exit 0
