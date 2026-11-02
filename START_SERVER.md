# Start Server - HTTP Deployment

## ✅ **Simple HTTP Deployment (Recommended)**

HTTP works perfectly for local network exams. No certificate issues!

---

## 🚀 **Start Server**

```batch
docker compose -f docker-compose.yml up -d
```

Wait ~15 seconds for containers to be healthy.

---

## 🌐 **Access URLs**

### **Admin Portal**
- **Your laptop**: `http://localhost:8000/` 
- **From network**: `http://10.0.22.246:8000/` (replace with your IP)

**Login**:
- Email: `potnuru.sunay@universalai.in`
- Password: `4kTSzWVd6M8AbJEr`

### **Student Access**
- **URL**: `http://10.0.22.246:8000/` (your WiFi IP)
- **Download Agent**: `http://10.0.22.246:8000/api/student/download-agent`

**Demo Student**:
- Roll: `UAI05BT12500`
- Password: `exam2026`
- Exam ID: `UAIEXAM-2026-CS101`
- Entry: `exam2026`

---

## 🛑 **Stop Server**

```batch
docker compose -f docker-compose.yml down
```

---

## ✅ **Advantages of HTTP**

✅ No certificate warnings  
✅ Simpler setup  
✅ Works immediately  
✅ No browser compatibility issues  
✅ Perfect for local network exams  
✅ Same security features (kiosk lockdown still works!)  

---

## 📊 **What You Get**

All exam features work with HTTP:
- ✅ Kiosk mode with full lockdown
- ✅ Webcam monitoring
- ✅ Screen recording  
- ✅ Activity tracking
- ✅ Code execution
- ✅ Auto-grading
- ✅ Real-time monitoring
- ✅ Anomaly detection

**The only difference**: URL starts with `http://` instead of `https://`

For a controlled exam environment on your local network, this is perfectly fine!

---

## 🔧 **Troubleshooting**

### **Can't access via IP**

Check firewall:
```powershell
netsh advfirewall firewall show rule name="UAI Exam Server"
```

If missing:
```powershell
netsh advfirewall firewall add rule name="UAI Exam Server" dir=in action=allow protocol=TCP localport=8000
```

### **Containers not starting**

```batch
docker compose -f docker-compose.yml down
docker compose -f docker-compose.yml up -d
```

---

**Simple, reliable, works every time!** ✅
