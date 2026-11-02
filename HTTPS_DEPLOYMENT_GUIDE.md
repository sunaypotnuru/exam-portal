# HTTPS Deployment Guide - ExamProctor v7.1

## ✅ **HTTPS is NOW WORKING!**

All network binding issues fixed. Students can now access via HTTPS with automatic certificate installation!

---

## 🚀 **Admin Setup (Your Laptop)**

### **1. Start HTTPS Server**

Run as Administrator:
```batch
docker compose -f docker-compose.yml -f docker-compose.https.yml up -d
```

Wait ~30 seconds for all containers to be healthy.

### **2. Open Firewall (One Time)**

Run as Administrator:
```powershell
netsh advfirewall firewall add rule name="UAI Exam HTTPS" dir=in action=allow protocol=TCP localport=443
netsh advfirewall firewall add rule name="UAI Exam HTTP Redirect" dir=in action=allow protocol=TCP localport=80
```

Or use: **Right-click** `open_server_firewall.bat` → **Run as Administrator**

### **3. Find Your IP Address**

```powershell
ipconfig
```

Look for: **"Wireless LAN adapter Wi-Fi"** → **"IPv4 Address"**

Example: `10.0.22.246`

### **4. Login to Admin Portal**

Open browser: **`https://10.0.22.246/`** (no port needed!)

- First time: Click **"Advanced"** → **"Proceed anyway"** (certificate warning)
- Or install certificate first (see below)

Login:
- **Email**: `potnuru.sunay@universalai.in`
- **Password**: `4kTSzWVd6M8AbJEr`

---

## 🔒 **Install Certificate (Optional - Removes Warnings)**

### **On YOUR Laptop (Admin)**

**Right-click** `install_certificate.bat` → **Run as Administrator**

Then close and reopen browser - no more warnings!

### **On Student Laptops (Recommended)**

Same process - run `install_certificate.bat` as Administrator before exam day.

---

## 👨‍🎓 **Student Setup - HTTPS with Kiosk Mode**

### **Important: Antivirus Issues**

If antivirus blocks the .bat file:

**Option 1: Add Exclusion (Best)**
1. Open Windows Security → Virus & threat protection
2. Exclusions → Add folder
3. Select the extracted exam folder

**Option 2: Disable Temporarily**
- Disable real-time protection during exam
- Re-enable after exam

**Option 3: Run from PowerShell**
```powershell
cd "path\to\extracted\folder"
.\launch_exam_kiosk.bat "https://10.0.22.246/"
```

---

### **Full Kiosk Mode Setup**

**Step 1: Download Agent**
- On student laptop, open browser
- Go to: **`https://10.0.22.246/api/student/download-agent`**
- Click "Advanced" → "Proceed" if certificate warning
- Save ZIP and extract to Desktop

**Step 2: Launch Kiosk**
- Navigate to extracted folder
- **Right-click** `launch_exam_kiosk.bat` → **Run as Administrator**
  - If antivirus blocks: add folder to exclusions first!

**Step 3: Enter Details**
```
Exam server URL: https://10.0.22.246/
Exam Lab ID: UAIEXAM-2026-CS101
Your Roll Number: UAI05BT12500
Exam entry password: exam2026
```

**Step 4: Automatic Certificate Installation** ✅
- Launcher automatically installs CA certificate (line 58-61)
- No manual steps needed!

**Step 5: Browser Launches in Kiosk**
- Fullscreen, no warnings!
- Login: Roll `UAI05BT12500` / Password `exam2026`
- **Laptop LOCKED** 🔒

---

## 🔐 **Security Features Active**

When kiosk mode starts:

✅ **CA Certificate** - Auto-installed  
✅ **System Lockdown** - Task Manager, Win key, Alt+Tab disabled  
✅ **Browser Lockdown** - DevTools, extensions, incognito blocked  
✅ **Webcam Monitoring** - Snapshots every 30 seconds  
✅ **Screen Recording** - Full session captured  
✅ **Activity Tracking** - Keystrokes, mouse, focus changes  
✅ **Network Filtering** - Only exam server accessible  
✅ **Process Monitoring** - Prohibited apps terminated  
✅ **Trackpad Gestures** - Multi-finger switching disabled  
✅ **Automatic Cleanup** - All traces removed on submission  

---

## 📊 **Admin Monitoring**

On **YOUR laptop**:
1. Go to: `https://10.0.22.246/` (or `https://localhost/`)
2. Login as admin
3. **Faculty Portal** → **Slots** → **UAIEXAM-2026-CS101** → **Monitor Tab**
4. See real-time:
   - Student webcam snapshots
   - Activity logs
   - Anomaly alerts
   - Code execution
   - Submission status

---

## 🆚 **HTTP vs HTTPS**

| Feature | HTTP (Port 8000) | HTTPS (Port 443) |
|---------|------------------|------------------|
| **URL** | `http://10.0.22.246:8000/` | `https://10.0.22.246/` |
| **Certificate Warning** | ❌ None | ⚠️ First time only |
| **Auto-Install Cert** | N/A | ✅ Yes (in kiosk launcher) |
| **Port in URL** | ✅ Required (`:8000`) | ❌ Not needed |
| **Encryption** | ❌ No | ✅ TLS 1.3 |
| **Professional** | Basic testing | ✅ Production ready |

**Recommendation**: Use **HTTPS** for actual exams, HTTP only for quick testing.

---

## 🛑 **Stop Server**

```batch
docker compose -f docker-compose.yml -f docker-compose.https.yml down
```

---

## 🔧 **Troubleshooting**

### **Student Can't Access HTTPS**

**Check 1**: Firewall on YOUR laptop (server)
```powershell
netsh advfirewall firewall show rule name="UAI Exam HTTPS"
```

**Check 2**: Test from YOUR laptop first
- Open browser: `https://10.0.22.246/`
- Should work (maybe certificate warning)

**Check 3**: Verify Caddy is running
```powershell
docker ps
```
Should show `uai-exam-caddy` with ports `0.0.0.0:443->443/tcp`

### **Certificate Warning Won't Go Away**

- Install certificate: `install_certificate.bat` as Administrator
- Close ALL browser windows
- Reopen browser
- Warning should be gone!

### **Antivirus Blocks Launcher**

1. **Add exclusion** for extracted folder
2. Or **disable real-time protection** during exam
3. Or **run from PowerShell** as Administrator

### **Agent Download Fails**

- Browser shows "Download failed" or "Virus detected"
- **Fix**: Add `uai_proctor_agent.exe` to antivirus exclusions
- Or download in Microsoft Edge (less aggressive than Chrome)

---

## 📝 **Demo Credentials**

### **Admin**
- **URL**: `https://10.0.22.246/` or `https://localhost/`
- **Email**: `potnuru.sunay@universalai.in`
- **Password**: `4kTSzWVd6M8AbJEr`

### **Student**
- **Roll Number**: `UAI05BT12500`
- **Password**: `exam2026`
- **Exam Lab ID**: `UAIEXAM-2026-CS101`
- **Entry Password**: `exam2026`

---

## ✅ **Pre-Exam Checklist**

### **Admin Laptop (Your Computer)**
- [ ] HTTPS server running (`docker ps` shows 4 containers)
- [ ] Firewall ports 80, 443 open
- [ ] Admin can login at `https://10.0.22.246/`
- [ ] `server_ca.crt` file exists (for manual install if needed)

### **Each Student Laptop**
- [ ] Antivirus exclusion added for exam folder
- [ ] Downloaded agent from `https://10.0.22.246/api/student/download-agent`
- [ ] Extracted ZIP to Desktop
- [ ] Test launch worked (can close immediately)
- [ ] WiFi connected to SAME network as admin laptop

### **Network**
- [ ] All laptops on same WiFi network
- [ ] Admin IP address noted: `10.0.22.246`
- [ ] Ping test successful from student to admin

---

## 🎯 **Ready for Exam!**

**Admin URL**: `https://10.0.22.246/`  
**Student URL**: `https://10.0.22.246/`  
**Download Agent**: `https://10.0.22.246/api/student/download-agent`  

**All systems operational!** 🎉
