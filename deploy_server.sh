#!/usr/bin/env bash
# =============================================================================
# UAI LAB EXAMINATIONS - build and start the Docker server stack (macOS / Linux hosts)
# Equivalent of deploy_server.bat.   Usage:  bash ./deploy_server.sh [--https]
#   --https   also start the Caddy TLS front door (see deploy_server_https.bat for the Windows flow;
#             set PUBLIC_HOST in .env to this machine's LAN IP or DNS name first)
# =============================================================================
set -u
cd "$(dirname "$0")" || exit 1

echo "==============================================================================="
echo "  UAI LAB EXAMINATIONS - REBUILD AND START (SERVER + MYSQL + POSTGRESQL)"
echo "==============================================================================="

command -v docker >/dev/null 2>&1 || { echo "[ERROR] Docker CLI not found. Install Docker Desktop (macOS) or Docker Engine (Linux)."; exit 1; }
docker info >/dev/null 2>&1 || { echo "[ERROR] The Docker daemon is not running. Start Docker and re-run."; exit 1; }

if docker compose version >/dev/null 2>&1; then COMPOSE="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then COMPOSE="docker-compose"
else echo "[ERROR] Neither 'docker compose' nor 'docker-compose' is available."; exit 1; fi

[ -f .env ] || { echo "[ERROR] .env is missing. Copy .env.example to .env and set the passwords first."; exit 1; }
mkdir -p client_agent/dist

FILES="-f docker-compose.yml"
PORT_NOTE="8000"
if [ "${1:-}" = "--https" ]; then FILES="-f docker-compose.yml -f docker-compose.https.yml"; PORT_NOTE="443"; fi

echo "[1/4] Stopping stale containers..."
$COMPOSE $FILES down
echo "[2/4] Building production images..."
$COMPOSE $FILES build || { echo "[ERROR] Docker build failed."; exit 1; }
echo "[3/4] Starting services..."
$COMPOSE $FILES up -d || { echo "[ERROR] Could not start the services."; exit 1; }

echo "[4/4] Waiting for the health check (http://localhost:8000/api/health)..."
tries=0
until curl -s -f http://localhost:8000/api/health >/dev/null 2>&1; do
    tries=$((tries + 1))
    if [ "$tries" -ge 36 ]; then
        echo "[WARNING] Server failed health checks after 180 seconds. Recent logs:"
        $COMPOSE $FILES logs --tail=40 uai-exam-server
        exit 1
    fi
    sleep 5
done

# LAN address students use
LAN_IP=""
if [ "$(uname -s)" = "Darwin" ]; then
    LAN_IP="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || true)"
else
    LAN_IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
fi

echo
$COMPOSE $FILES ps
echo "==============================================================================="
echo "  SERVER RUNNING"
if [ "$PORT_NOTE" = "443" ]; then
    echo "  Students open : https://${LAN_IP:-<server-ip>}/        Faculty: https://${LAN_IP:-<server-ip>}/faculty"
else
    echo "  Students open : http://${LAN_IP:-<server-ip>}:8000/     Faculty: http://${LAN_IP:-<server-ip>}:8000/faculty"
fi
echo "  Open the firewall for the port above if student PCs cannot connect:"
if [ "$(uname -s)" = "Darwin" ]; then
    echo "    macOS: System Settings > Network > Firewall > allow incoming connections for Docker"
else
    echo "    Linux: sudo ufw allow ${PORT_NOTE}/tcp   (or the equivalent firewalld rule)"
fi
echo "==============================================================================="
