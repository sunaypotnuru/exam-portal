# UAI Exam System - Deployment Scripts Guide

**Version:** 7.1  
**Last Updated:** November 2, 2026

---

## 🚀 Quick Start

### **Windows - Production HTTPS** ⭐ RECOMMENDED
```batch
quick_deploy.bat
```

**Default Admin Password:** Set in `.env` file (not shown for security)  
*Change password from: Admin Portal → Settings*

**What it does:**
- ✅ Auto-detects server IP
- ✅ Configures Windows Firewall  
- ✅ Deploys HTTPS with Caddy
- ✅ Exports CA certificate
- ✅ Opens faculty portal
- ⏱️ **Time:** ~3 minutes

---

## 📋 Essential Scripts

### 1. **quick_deploy.bat** ⭐⭐⭐
**Purpose:** One-click production HTTPS deployment  
**Usage:** `quick_deploy.bat`

### 2. **stop_server.bat** ⭐⭐⭐
**Purpose:** Stop all Docker containers  
**Usage:** `stop_server.bat`

### 3. **pre_exam_check.bat** ⭐⭐⭐
**Purpose:** Pre-exam system health check (10 automated tests)  
**Usage:** `pre_exam_check.bat` (run before EVERY exam)

### 4. **cleanup_old_data.bat** ⭐⭐
**Purpose:** Post-exam cleanup and archival  
**Usage:** `cleanup_old_data.bat` (requires typing "YES")

---

## 🔧 Advanced Scripts

### 5. **deploy_server.bat**
**Purpose:** HTTP-only deployment (port 8000)  
**Usage:** `deploy_server.bat`

### 6. **build_agent_exe.bat**
**Purpose:** Build Windows student agent  
**Output:** `client_agent\dist\uai_proctor_agent.exe`

### 7. **run_server.bat**
**Purpose:** Development mode (no Docker)  
**Usage:** `run_server.bat`

---

## 🐧 Linux/macOS Scripts

- **deploy_server.sh** - Deploy with Docker (`--https` for HTTPS)
- **stop_server.sh** - Stop containers
- **launch_exam_kiosk.sh** - Student kiosk launcher
- **restore_workstation.sh** - Emergency restore
- **build_agent_unix.sh** - Build Unix agent
- **run_server.sh** - Development mode

---

## 🔑 Default Credentials

**Email:** `potnuru.sunay@universalai.in`  
**Password:** See `.env` file → `SUPER_ADMIN_PASSWORD`

⚠️ **Change password from Admin Portal** → Settings

---

## 🌐 Access URLs

**Faculty Portal:**  
- `https://<server-ip>/faculty` (e.g., `https://10.0.30.82/faculty`)
- `http://localhost:8000/faculty` (local access)

**Students:**  
- `https://<server-ip>/` (e.g., `https://10.0.30.82/`)

---

## 📦 Certificate Distribution

**File:** `server_ca.crt` (created after HTTPS deployment)  
**Distribute to:** All student devices  
**Installation:** Automatic via kiosk launcher

### Manual Installation:

**Windows:**
```batch
certutil -addstore -f Root server_ca.crt
```

**macOS:**
```bash
sudo security add-trusted-cert -d -r trustRoot \
  -k /Library/Keychains/System.keychain server_ca.crt
```

**Linux:**
```bash
sudo cp server_ca.crt /usr/local/share/ca-certificates/
sudo update-ca-certificates
```

---

## 🔧 Daily Operations

**Morning (before exams):**
```batch
pre_exam_check.bat
quick_deploy.bat
```

**Evening (after exams):**
```batch
stop_server.bat
```

**Weekly maintenance:**
```batch
cleanup_old_data.bat
```

---

## 📊 Scripts Summary

| Script | Critical | Purpose |
|--------|----------|---------|
| `quick_deploy.bat` | ⭐⭐⭐ | HTTPS deployment |
| `stop_server.bat` | ⭐⭐⭐ | Stop containers |
| `pre_exam_check.bat` | ⭐⭐⭐ | Health check |
| `cleanup_old_data.bat` | ⭐⭐ | Post-exam cleanup |
| `deploy_server.bat` | ⭐ | HTTP deployment |
| `build_agent_exe.bat` | ⭐ | Build agent |
| `run_server.bat` | ⭐ | Dev mode |
| `launch_exam_kiosk.bat` | ⭐⭐⭐ | Student kiosk |

**Legend:** ⭐⭐⭐ Essential | ⭐⭐ Important | ⭐ Optional

---

## 🚨 Troubleshooting

### Server won't start:
1. Check Docker Desktop is running
2. Run `pre_exam_check.bat`
3. Run as Administrator for firewall

### Students can't connect:
1. Verify firewall (ports 443, 80, 8000)
2. Check same WiFi network
3. Test: `curl https://<server-ip>/api/health`

### Certificate errors:
```batch
docker cp uai-exam-caddy:/data/caddy/pki/authorities/local/root.crt server_ca.crt
```

---

## 🎓 Best Practices

1. ✅ **Always run `pre_exam_check.bat` before exams**
2. ✅ **Use `quick_deploy.bat` for production**
3. ✅ **Stop containers when not in use**
4. ✅ **Weekly cleanup** with `cleanup_old_data.bat`
5. ✅ **Backup `.env` file** before changes
6. ✅ **Test certificate** on one student device first
7. ✅ **Keep Docker Desktop updated**
8. ✅ **Monitor disk space** (50GB+ free)

---

**Last Updated:** November 2, 2026  
**ExamProctor v7.1**
