# Quick Start Guide - ExamProctor v7.1

## 🚀 **Admin Setup (Your Laptop)**

### **1. Start Server**

Run as Administrator:
```batch
docker compose -f docker-compose.yml up -d
```

Wait for all containers to be healthy (about 30 seconds).

### **2. Find Your IP Address**

```powershell
ipconfig
```

Look for: **"Wireless LAN adapter Wi-Fi"** → **"IPv4 Address"**

Example: `10.0.22.246`

### **3. Login to Admin Portal**

1. Open browser: **`http://10.0.22.246:8000/`**
2. Click "Faculty Login"
3. Login with:
   - **Email**: `potnuru.sunay@universalai.in`
   - **Password**: `4kTSzWVd6M8AbJEr`

---

## 👨‍🎓 **Student Setup (Student's Laptop)**

### **Pre-Exam Setup (One Time Per Laptop)**

**1. Configure Firewall** (Administrator required)
```batch
Right-click configure_student_firewall.bat → Run as Administrator
```

**2. Done!** Ready for exam day.

---

### **Exam Day - Full Kiosk Mode**

**1. Download Agent**
- Open browser
- Go to: **`http://10.0.22.246:8000/api/student/download-agent`**
- Save and extract ZIP to Desktop

**2. Launch Kiosk**
- Navigate to extracted folder
- **Right-click** `launch_exam_kiosk.bat` → **Run as Administrator**

**3. Enter Details**
```
Exam server URL: http://10.0.22.246:8000/
Exam Lab ID: UAIEXAM-2026-CS101
Your Roll Number: UAI05BT12500
Exam entry password: exam2026
```

**4. Login on Webpage**
- Roll Number: `UAI05BT12500`
- Password: `exam2026`

**5. Laptop Now LOCKED** 🔒
- Fullscreen kiosk mode
- Webcam monitoring active
- Screen recording active
- All shortcuts disabled
- Automatic cleanup on submission

---

## 📊 **Admin Monitoring**

While student takes exam:

1. Go to: **Faculty Portal** → **Slots** → **UAIEXAM-2026-CS101**
2. Click **"Monitor" tab**
3. See real-time:
   - Student webcam snapshots (every 30 seconds)
   - Activity logs (keystrokes, mouse, focus)
   - Anomaly alerts (prohibited actions)
   - Code execution logs
   - Submission status

---

## 📝 **Demo Exam Credentials**

### **Admin**
- **URL**: `http://10.0.22.246:8000/`
- **Email**: `potnuru.sunay@universalai.in`
- **Password**: `4kTSzWVd6M8AbJEr`

### **Student**
- **Roll Number**: `UAI05BT12500`
- **Password**: `exam2026`
- **Exam Lab ID**: `UAIEXAM-2026-CS101`
- **Entry Password**: `exam2026` (announced by invigilator)

---

## 🛑 **Stop Server**

```batch
docker compose -f docker-compose.yml down
```

---

## ⚠️ **Important Notes**

1. **Same WiFi Network**: Admin laptop and all student laptops MUST be on the same WiFi
2. **Firewall**: Windows may ask to allow Docker/Python - click "Allow"
3. **Administrator Rights**: Both scripts require "Run as Administrator"
4. **IP Address**: Use YOUR actual IP from `ipconfig`, not `10.0.22.246`
5. **Port 8000**: Students access `http://YOUR_IP:8000/` (not just `http://YOUR_IP/`)

---

## 🔧 **Troubleshooting**

### **Can't Login as Admin**

Reset password:
```batch
python reset_admin_password.py
```

### **Student Can't Connect**

1. Check firewall configured on student laptop
2. Verify both on same WiFi network
3. Ping admin laptop: `ping 10.0.22.246`
4. Check server running: `docker ps` (should show 3 containers)

### **Agent Won't Start**

1. Ensure "Run as Administrator"
2. Check uai_proctor_agent.exe exists in extracted folder
3. Verify server URL is correct with port 8000

---

## 📦 **Question Sets in Demo**

**SET_A - SQL (MySQL)**
- Create EMPLOYEE table
- Insert 5+ employees
- Query above-average salary
- Department-wise totals

**SET_B - Python**
- Inventory manager
- Calculate total stock value
- Find max value item
- Test cases included

**SET_C - C++**
- Matrix transpose
- Read R×C matrix
- Print transpose
- Test cases included

**SET_D - Java (OOP)**
- Bank account class
- Deposit/withdraw operations
- Reject overdrafts
- Test cases included

---

## ✅ **System Ready Checklist**

- [ ] Server running (`docker ps` shows 3 healthy containers)
- [ ] Admin can login at `http://YOUR_IP:8000/`
- [ ] Demo slot visible in Faculty Portal
- [ ] Student laptop firewall configured
- [ ] Agent package downloads successfully
- [ ] WiFi network shared between all laptops

---

**All set! Ready for exam! 🎉**
