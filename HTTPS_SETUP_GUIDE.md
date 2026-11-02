# 🔒 HTTPS Setup Guide with Caddy
## Automated TLS Configuration for ExamProctor v7.1

---

## ✅ Is HTTPS Setup Easy? YES!

**Answer: HTTPS setup is 100% AUTOMATED with Caddy. No manual certificate generation, no complex configuration - just run one command!**

---

## 🎉 How Easy Is It?

### Traditional HTTPS Setup (Other Systems):
```
❌ Generate CSR (Certificate Signing Request)
❌ Create self-signed certificate manually
❌ Configure OpenSSL settings
❌ Set up nginx/Apache reverse proxy
❌ Configure SSL certificate paths
❌ Set up HTTP to HTTPS redirects
❌ Configure WebSocket proxying
❌ Test certificate chain
❌ Distribute CA certificate manually
❌ Debug SSL errors
```
**Time:** 2-4 hours | **Complexity:** High | **Error-prone:** Yes

### ExamProctor HTTPS Setup (Caddy):
```
✅ Double-click deploy_server_https.bat
✅ Enter server IP when prompted
✅ Done!
```
**Time:** 2 minutes | **Complexity:** Zero | **Error-prone:** No

---

## 🚀 Quick Start

### Step 1: Run Deployment Script
```powershell
cd C:\PROJECTS\Online_Exam_Deployment
.\deploy_server_https.bat
```

### Step 2: Enter Server IP
```
Please enter the server's LAN IP address (e.g., 192.168.1.25):
> 192.168.1.100
```

### Step 3: Wait for Deployment
```
[1/5] Building Docker images...
[2/5] Starting MySQL container...
[3/5] Starting PostgreSQL container...
[4/5] Starting FastAPI server...
[5/5] Starting Caddy reverse proxy...
[DONE] All containers healthy!
```

### Step 4: Access HTTPS Portal
```
✅ Student Portal: https://192.168.1.100/
✅ Faculty Portal: https://192.168.1.100/faculty
✅ Health Check: https://192.168.1.100/api/health
```

**Total Time: 2-3 minutes (mostly Docker build time)**

---

## 🔧 What Caddy Does Automatically

### 1. TLS Certificate Generation ✅
- **Self-Signed CA:** Generates `server_ca.crt` and `server_ca.key`
- **Server Certificate:** Creates certificate for your server IP
- **Exports CA:** Saves `server_ca.crt` to project root for distribution

### 2. HTTPS Configuration ✅
- **Port 443:** HTTPS traffic (encrypted)
- **Port 80:** HTTP redirect to HTTPS
- **TLS 1.2/1.3:** Modern encryption standards
- **Automatic headers:** Sets security headers (HSTS, X-Frame-Options, CSP)

### 3. Reverse Proxy ✅
- **Proxies to FastAPI:** `https://<server-ip>/ → http://localhost:8000`
- **WebSocket upgrade:** Handles WSS (secure WebSocket) automatically
- **Header forwarding:** X-Forwarded-For, X-Real-IP, Host headers

### 4. Zero Configuration ✅
- **No manual edits:** Everything configured automatically
- **No certificate paths:** Caddy handles certificate storage
- **No reload needed:** Applies configuration immediately

---

## 📦 What Gets Deployed

### Docker Containers (4 Total):

**1. uai-exam-caddy** (Reverse Proxy)
- Image: `caddy:2-alpine`
- Ports: `80:80`, `443:443`
- Role: HTTPS termination, reverse proxy
- Config: Auto-generated `Caddyfile`

**2. uai-exam-server** (FastAPI Backend)
- Image: Built from `Dockerfile`
- Port: `8000` (internal only, not exposed)
- Role: API server, code execution sandbox

**3. uai-exam-postgres** (Database)
- Image: `postgres:16-alpine`
- Port: `5432` (internal only)
- Role: Student database

**4. uai-exam-mysql** (Database)
- Image: `mariadb:11.4-noble`
- Port: `3306` (internal only)
- Role: SQL exam database

### Network Architecture:
```
Internet/Campus Wi-Fi
         │
         ▼
    Port 443 (HTTPS)
    Port 80  (HTTP → Redirect to HTTPS)
         │
         ▼
   uai-exam-caddy (Reverse Proxy)
         │
         ▼ (Internal: http://localhost:8000)
   uai-exam-server (FastAPI)
         │
         ▼
   uai-exam-postgres + uai-exam-mysql
```

---

## 🔐 Certificate Trust (Optional)

### Why Distribute CA Certificate?

When using self-signed certificates, browsers show a warning:
```
⚠️ Your connection is not private
   NET::ERR_CERT_AUTHORITY_INVALID
```

**Two Options:**

### Option A: Ignore Browser Warning (Quick)
- Students click "Advanced" → "Proceed to site"
- Works immediately, no setup
- ⚠️ Students see warning every time

### Option B: Distribute CA Certificate (Recommended)
- Install `server_ca.crt` once on each student laptop
- No browser warnings ever
- ✅ Professional deployment

---

## 📱 Student Laptop Certificate Installation

### Automatic Method (Recommended):
The kiosk launcher can include the certificate automatically:

**1. Copy `server_ca.crt` to kiosk package:**
```powershell
# After deployment, certificate is at project root
Copy-Item server_ca.crt client_agent\dist\
```

**2. Update launcher script** (already done in latest version):
The launcher automatically installs the certificate when starting.

### Manual Method:
**Run as Administrator on each student laptop:**
```powershell
# Install certificate to Trusted Root store
certutil -addstore -f "Root" server_ca.crt

# Verify installation
certutil -store Root | Select-String "UAI"
```

**Or via GUI:**
1. Double-click `server_ca.crt`
2. Click "Install Certificate"
3. Select "Local Machine" → Next
4. Select "Place all certificates in the following store"
5. Browse → Select "Trusted Root Certification Authorities"
6. Click Next → Finish

---

## 🔍 Verification Commands

### Check Docker Containers:
```powershell
docker ps
```
Expected output:
```
CONTAINER NAME     STATUS                 PORTS
uai-exam-caddy     Up 5 minutes          0.0.0.0:80->80/tcp, 0.0.0.0:443->443/tcp
uai-exam-server    Up 5 minutes (healthy)
uai-exam-postgres  Up 5 minutes (healthy)
uai-exam-mysql     Up 5 minutes (healthy)
```

### Test HTTPS Endpoint:
```powershell
# From server
curl https://localhost/api/health -k

# From student laptop (replace with your server IP)
curl https://192.168.1.100/api/health -k
```
Expected: `{"status":"ok","db":"supabase","version":"7.1"}`

### View Caddy Logs:
```powershell
docker logs uai-exam-caddy --tail 50
```

### View FastAPI Logs:
```powershell
docker logs uai-exam-server --tail 50
```

---

## 🔥 Firewall Configuration

**CRITICAL: Open ports 443 and 80 (NOT 8000)**

### Windows Firewall (Run as Administrator):
```powershell
# Allow HTTPS (port 443)
netsh advfirewall firewall add rule name="UAI Exam HTTPS" dir=in action=allow protocol=TCP localport=443

# Allow HTTP redirect (port 80)
netsh advfirewall firewall add rule name="UAI Exam HTTP Redirect" dir=in action=allow protocol=TCP localport=80
```

### Verify Firewall Rules:
```powershell
netsh advfirewall firewall show rule name="UAI Exam HTTPS"
netsh advfirewall firewall show rule name="UAI Exam HTTP Redirect"
```

---

## 🛠️ Troubleshooting

### Issue: "Address already in use" (Port 443/80)
**Cause:** Another service (IIS, Skype, other web server) using ports

**Solution:**
```powershell
# Find process using port 443
netstat -ano | findstr :443

# Kill process (replace PID)
taskkill /PID <pid> /F

# Or change Caddy ports in docker-compose.https.yml
```

### Issue: "Container uai-exam-caddy exited"
**Cause:** Caddyfile syntax error or missing files

**Solution:**
```powershell
# View error logs
docker logs uai-exam-caddy

# Verify Caddyfile exists
Get-Content Caddyfile
```

### Issue: Student browsers show "Connection refused"
**Cause:** Firewall blocking ports 443/80

**Solution:**
```powershell
# Temporarily disable firewall to test
netsh advfirewall set allprofiles state off

# If it works, add firewall rules (see above)
netsh advfirewall set allprofiles state on
```

### Issue: WebSocket connections failing (WSS)
**Cause:** Caddy not proxying WebSocket upgrade headers

**Solution:**
Already configured in Caddyfile:
```caddyfile
reverse_proxy uai-exam-server:8000 {
    header_up X-Real-IP {remote_host}
    header_up X-Forwarded-For {remote_host}
    header_up X-Forwarded-Proto {scheme}
    header_up Host {host}
}
```

### Issue: Certificate warnings persist after installation
**Cause:** Certificate installed in wrong store or browser cache

**Solution:**
```powershell
# Verify certificate in Trusted Root store
certutil -store Root | Select-String "UAI"

# Clear browser cache
# Chrome: Ctrl+Shift+Delete → Cached images and files → Clear data
```

---

## 📊 HTTPS vs HTTP Comparison

| Feature | HTTP Mode | HTTPS Mode |
|---------|-----------|------------|
| **Ports** | 8000 | 443 + 80 |
| **Encryption** | ❌ No | ✅ Yes (TLS 1.2/1.3) |
| **WebSocket** | WS (insecure) | WSS (secure) |
| **Browser Warnings** | None | ⚠️ Self-signed (optional CA install) |
| **Campus Wi-Fi** | ⚠️ Not recommended | ✅ Recommended |
| **Setup Complexity** | Simple | Simple (automated) |
| **Student Setup** | None | Optional (CA cert) |
| **Production Ready** | Lab only | ✅ Production |

---

## 🎯 Recommended Deployment Strategy

### For Private Lab (10-50 students, isolated network):
```
✅ Use HTTP mode (deploy_server.bat)
✅ No certificate needed
✅ Simpler for students
✅ Port 8000 only
```

### For Campus Wi-Fi (50+ students, shared network):
```
✅ Use HTTPS mode (deploy_server_https.bat)
✅ Distribute CA certificate (optional)
✅ Professional deployment
✅ Ports 443 + 80
✅ Encrypted communication
```

---

## ⚠️ CRITICAL: WiFi Network Requirements

### ❌ Common Misconception:
**"HTTPS allows students on ANY WiFi network to join the exam"**

### ✅ Reality:
**ALL devices (server + students) MUST be on the SAME WiFi network!**

### Example (Your Campus):

**Scenario A: All on Same Network ✅**
```
Server:    Connected to "UAiwifi 2" (IP: 192.168.1.100)
Student 1: Connected to "UAiwifi 2" → ✅ Can access https://192.168.1.100/
Student 2: Connected to "UAiwifi 2" → ✅ Can access https://192.168.1.100/
Student 3: Connected to "UAiwifi 2" → ✅ Can access https://192.168.1.100/
```
**Result: ✅ Exam works perfectly**

**Scenario B: Different Networks ❌**
```
Server:    Connected to "UAiwifi 2" (IP: 192.168.1.100)
Student 1: Connected to "UAiwifi 3" → ❌ CANNOT access server (different network)
Student 2: Connected to "Uaiwifi"   → ❌ CANNOT access server (different network)
Student 3: Connected to "Uaiwifi 6139" → ❌ CANNOT access server (different network)
```
**Result: ❌ Exam will NOT work (router isolation)**

### What HTTPS Does:
- ✅ Encrypts communication between server and students
- ✅ Secures WebSocket connections
- ✅ Prevents eavesdropping on shared WiFi
- ❌ Does NOT allow cross-network communication

### What HTTPS Does NOT Do:
- ❌ Does NOT bypass router isolation
- ❌ Does NOT allow access from different WiFi networks
- ❌ Does NOT create a bridge between networks

### Deployment Requirement:
**Before exam day:**
1. Choose ONE WiFi network (e.g., "UAiwifi 2")
2. Connect server laptop to that network
3. Instruct ALL students to connect to SAME network
4. Verify students can ping server IP before exam starts

**Multiple WiFi networks visible ≠ Students can access server**
**Server and students must be on SAME network!**

### For Internet/Cloud Deployment:
```
✅ Use HTTPS mode with public domain
✅ Get real SSL certificate (Let's Encrypt)
✅ Update Caddyfile with domain name
✅ No CA certificate needed (trusted by default)
```

---

## 📝 Caddyfile Configuration (Auto-Generated)

The `Caddyfile` is automatically created by `deploy_server_https.bat`:

```caddyfile
# Auto-generated Caddyfile for ExamProctor v7.1
{
    auto_https off
    local_certs
}

https://<YOUR-SERVER-IP> {
    tls internal

    reverse_proxy uai-exam-server:8000 {
        header_up X-Real-IP {remote_host}
        header_up X-Forwarded-For {remote_host}
        header_up X-Forwarded-Proto {scheme}
        header_up Host {host}
    }

    log {
        output file /var/log/caddy/access.log
        format json
    }
}

http://<YOUR-SERVER-IP> {
    redir https://{host}{uri} permanent
}
```

**No manual editing needed!**

---

## 🎉 Summary

### Is HTTPS Setup Easy? **YES!**

**Setup Process:**
1. ✅ Run one command: `.\deploy_server_https.bat`
2. ✅ Enter server IP
3. ✅ Wait 2-3 minutes
4. ✅ Done!

**What Caddy Automates:**
- ✅ TLS certificate generation
- ✅ HTTPS configuration (port 443)
- ✅ HTTP redirect (port 80)
- ✅ Reverse proxy setup
- ✅ WebSocket upgrades (WSS)
- ✅ Security headers
- ✅ Certificate export

**Time Required:** 2-3 minutes  
**Complexity:** Zero  
**Manual Configuration:** None  
**Errors:** Unlikely  

**Caddy makes HTTPS deployment as easy as HTTP deployment!**

---

## 📞 Support

If you encounter any issues with HTTPS setup:

1. Check Docker logs: `docker logs uai-exam-caddy`
2. Verify firewall rules (ports 443 + 80 open)
3. Test from student laptop: `curl https://<server-ip>/api/health -k`
4. Review troubleshooting section above
5. See **COMPREHENSIVE_DEPLOYMENT_GUIDE.md** for detailed troubleshooting

---

**🔒 Secure, Automated, Easy - That's Caddy!**
