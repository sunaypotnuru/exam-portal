# Certificate Installation Guide

## Problem
Browser shows "This site can't provide a secure connection" with **NO "Advanced" button** visible.

This happens because of Windows Enterprise security policies that hide the bypass option.

---

## ✅ Solution 1: Install CA Certificate (RECOMMENDED)

This is the **proper** solution that removes the warning completely.

### **For Admin Laptop (Your Computer)**

1. **Right-click** `install_certificate.bat` → **Run as Administrator**
2. Wait for "SUCCESS" message
3. **Close and reopen your browser**
4. Go to `https://10.0.22.246/` - NO WARNING! ✅

### **For Student Laptops**

**Option A: Manual Installation (GUI)**
1. Double-click `server_ca.crt`
2. Click "Install Certificate..."
3. Select "Local Machine" → Next
4. Select "Place all certificates in the following store"
5. Click "Browse" → Select "Trusted Root Certification Authorities"
6. Click OK → Next → Finish
7. Click "Yes" on security warning

**Option B: Automatic (Recommended)**
1. Copy `server_ca.crt` to student's Desktop
2. Right-click `install_certificate.bat` → Run as Administrator
3. Done! ✅

---

## 🔧 Solution 2: Use Microsoft Edge (Temporary)

If you need **immediate** access without installing certificate:

1. Open **Microsoft Edge** (not Chrome)
2. Go to `https://10.0.22.246/`
3. Click **"Advanced"** (Edge shows this more reliably)
4. Click **"Continue to 10.0.22.246 (unsafe)"**

---

## 🔧 Solution 3: Chrome Flag Override (Temporary Testing Only)

**WARNING: ONLY for testing on YOUR laptop. NOT for students!**

1. Open Chrome
2. Type in address bar: `chrome://flags/#allow-insecure-localhost`
3. Change to **"Enabled"**
4. Click **"Relaunch"**
5. Go to `https://10.0.22.246/`

---

## 🔧 Solution 4: Type "thisisunsafe" (Chrome Secret)

If Chrome shows the warning with NO advanced button:

1. Click anywhere on the warning page
2. Type: **`thisisunsafe`** (no spaces, lowercase, don't use text box)
3. Page will automatically load!

**How it works**: Chrome has a hidden bypass - just type this magic phrase while viewing the error page.

---

## 🎯 Recommended Approach

### **Before Exam Day:**
1. Run `install_certificate.bat` on YOUR laptop (admin) ✅
2. Run `configure_student_firewall.bat` on each student laptop ✅
3. Run `install_certificate.bat` on each student laptop ✅

### **On Exam Day:**
- No certificate warnings for anyone! 🎉
- Smooth exam experience
- No technical interruptions

---

## 📝 Why This Happens

Your organization likely has **Windows Group Policy** that:
- Blocks self-signed certificates
- Hides the "Advanced" bypass button
- Enforces strict certificate validation

**Solution**: Install the certificate properly = removes all warnings permanently.

---

## 🚨 For Production Deployment (Future)

If you deploy this on a public domain (e.g., `exams.universalai.edu`):

1. Modify `docker-compose.https.yml`:
   ```yaml
   caddy:
     command: caddy reverse-proxy --from exams.universalai.edu --to uai-exam-server:8000
   ```

2. Caddy will automatically get **real Let's Encrypt certificate**
3. **No certificate warnings for anyone!**
4. **No manual installation needed!**

---

## 🎓 Summary

| Method | Best For | Effort | Warning? |
|--------|----------|--------|----------|
| **Install Certificate** | Production exams | One-time setup | ❌ None |
| **Edge Browser** | Quick testing | Instant | ⚠️ Shows warning |
| **Chrome "thisisunsafe"** | Emergency testing | Instant | ⚠️ Shows warning |
| **Real Domain + Let's Encrypt** | Public deployment | Setup once | ❌ None |

**Recommendation**: Install certificate on all laptops before exam day! ✅
