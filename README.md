# ExamProctor v7.1 - Online Examination Platform

Secure, proctored examination system with automated lockdown, real-time monitoring, and multi-language code execution for educational institutions.

---

## Overview

ExamProctor is a comprehensive online examination platform designed for conducting secure, proctored programming and SQL exams. Built with FastAPI (backend), React (frontend), and Docker containerization, it provides automated workstation lockdown, real-time student monitoring, and multi-language code execution in isolated sandboxes.

## Core Features

### Security & Proctoring
- **Automated Lockdown** - Client agent locks student workstation during exam
- **Real-time Monitoring** - Live webcam snapshots (30s intervals), screen recording, keystroke tracking
- **Network Isolation** - Students can only access exam server, all other internet blocked
- **Browser Lockdown** - Fullscreen enforcement, DevTools disabled, extensions blocked
- **System Lockdown** - Task Manager, Alt+Tab, Win key, PrintScreen all disabled
- **Evidence Packaging** - HMAC-signed tamper-proof submission archives
- **Anomaly Detection** - Automatic flagging of suspicious behavior with strike system

### Academic Capabilities
- **14 Programming Languages** - Python, Java, C, C++, JavaScript, TypeScript, Go, Rust, PHP, Ruby, R, Bash, SQL
- **SQL Database Labs** - Per-student isolated MySQL, PostgreSQL, and SQLite databases
- **IDE-like Interface** - Monaco editor with IntelliSense, syntax highlighting, multi-file projects
- **Interactive Terminal** - Full PTY support for stdin (scanf, input())
- **Auto-grading** - Visible and hidden test cases with exact/fuzzy matching
- **Plagiarism Detection** - Code similarity analysis using fingerprinting algorithms
- **Live Code View** - Faculty can see student code in real-time

### Technical Architecture
- **Polyglot Sandbox** - UID-isolated code execution with CPU/memory/network limits
- **Real-time WebSocket** - Faculty dashboard updates instantly
- **Docker Stack** - Server + MySQL + PostgreSQL containers
- **GPU Acceleration** - **AUTO-DETECTS** hardware: Runs on CPU when deployed on CPU laptops, uses GPU when deployed on GPU laptops (10x faster ML training with TensorFlow/PyTorch)
- **Scalable** - Tested with 100+ concurrent students (150+ with GPU)
- **Cross-platform** - Windows (production-ready), macOS, Linux client agents

---

## Quick Start

### 1. Start Server (Admin Laptop)

```batch
docker compose up -d
```

### 2. Access Faculty Portal

**URL**: `http://localhost:8000/` (or `http://YOUR_IP:8000/` for network access)

**Credentials**:
- Email: `potnuru.sunay@universalai.in`
- Password: `4kTSzWVd6M8AbJEr`

### 3. Students Access Exam

Students navigate to: `http://YOUR_IP:8000/`

Download and launch exam agent (requires Administrator privileges)

---

## System Requirements

### Server (Admin Laptop)

**Minimum Configuration:**
- OS: Windows 10/11, macOS, or Linux
- CPU: 4 cores (Intel Core i5 / AMD Ryzen 5)
- RAM: 8GB
- Storage: 20GB free space (SSD recommended)
- GPU: Optional (for ML training acceleration)
- Network: 1 Gbps Ethernet or WiFi 5/6
- Software: Docker Desktop installed and running
- Privileges: Administrator/root access

**Recommended for 50+ Students:**
- CPU: 6-8 cores (Intel Core i7 / AMD Ryzen 7)
- RAM: 16GB
- Storage: 50GB SSD
- GPU: NVIDIA GTX 1060 or better (4GB+ VRAM)
- Network: 1 Gbps wired Ethernet

**Capacity Guidelines:**

| Students | CPU Cores | RAM  | Storage | GPU VRAM | Notes              |
|----------|-----------|------|---------|----------|--------------------|
| 1-25     | 4         | 8GB  | 20GB    | Optional | Basic exam         |
| 25-50    | 4-6       | 12GB | 30GB    | 4GB      | Standard exam      |
| 50-100   | 6-8       | 16GB | 50GB    | 6GB      | Large exam         |
| 100-200  | 8+        | 24GB | 100GB   | 8GB+     | Requires GPU for ML|

**GPU Requirements (for TensorFlow/PyTorch exams):**
- NVIDIA GPU with CUDA support
- 4GB+ VRAM (8GB recommended for 100+ students)
- NVIDIA drivers + NVIDIA Container Toolkit
- See `docs/GPU_SETUP_GUIDE.md` for setup instructions

### Student Laptop
- Windows 10/11 (primary), macOS, or Linux
- Chrome or Edge browser
- Webcam
- Administrator privileges for agent installation
- Same WiFi network as server

---

## Architecture

**Docker Containers**:
- `uai-exam-server` - FastAPI backend + React frontend + code sandbox
- `exam-mysql` - MariaDB 11.4 for SQL labs
- `exam-postgres` - PostgreSQL 16 for SQL labs

**Security Model**:
- Privilege-dropped sandbox execution (dynamic UID allocation)
- iptables-based network isolation
- HMAC-sealed evidence
- Append-only audit logs

---

## Deployment Options

### CPU-Only Deployment (Works on Any Laptop)
```batch
docker compose up -d
```
**Perfect for:** Regular programming exams, SQL labs, basic ML coursework

### GPU-Enabled Deployment (For ML/AI Exams)
```batch
START_WITH_GPU.bat
```
**Perfect for:** TensorFlow/PyTorch model training (10x faster), large-scale deep learning

**Auto-Detection:** Application automatically detects and uses available hardware:
- ✅ **CPU laptop**: Runs on CPU (works perfectly, just slower for ML training)
- ✅ **GPU laptop**: Uses GPU acceleration (10x faster TensorFlow/PyTorch training)
- ✅ **No configuration changes needed** - Same codebase works on both!

### Deployment Scripts

| Script | Purpose |
|--------|---------|
| **quick_deploy.bat** | One-click CPU-only deployment |
| **START_WITH_GPU.bat** | GPU-enabled deployment (auto-detects NVIDIA GPU) |
| **pre_exam_check.bat** | Pre-exam system health check (critical) |
| **stop_server.bat** | Stop all Docker containers |
| **backup_exam_data.bat** | Backup exam data, databases, and configurations |
| **cleanup_old_data.bat** | Archive old exam data |
| **open_server_firewall.bat** | Configure Windows Firewall |

---

## Documentation

- **`PRODUCTION_PERFECT_SUMMARY.md`** ⭐ - Complete production deployment guide
- **`QUICK_ANSWERS.md`** - Fast reference for deployment and migration
- **`MIGRATION_GUIDE.md`** - Step-by-step guide for moving to new laptop
- **`docs/GPU_SETUP_GUIDE.md`** - GPU acceleration setup for ML workloads
- **`DEPLOYMENT_READINESS_REPORT.md`** - Full production readiness analysis
- **`DEPLOYMENT_SCRIPTS_GUIDE.md`** - Detailed script documentation
- **`START_SERVER.md`** - Server startup guide
- **`QUICK_START_GUIDE.md`** - Getting started guide

---

## Key Capabilities

- **14 Programming Languages** with compiler/interpreter support
- **Isolated SQL Databases** (MySQL, PostgreSQL, SQLite) per student
- **Real-time Faculty Dashboard** with live monitoring
- **Auto-grading Engine** with test case evaluation
- **Code Similarity Detection** for plagiarism prevention
- **Evidence Packaging** with cryptographic integrity verification
- **Audit Trail** with complete faculty action logs
- **Multi-OS Support** (Windows, macOS, Linux)

---

## Production Deployment

1. **Configure Environment** - Copy `.env.example` to `.env` and set credentials
2. **Start Services** - Run `quick_deploy.bat` or `docker compose up -d`
3. **Verify Health** - Run `pre_exam_check.bat` before exam
4. **Create Exam** - Login to faculty portal and configure exam slot
5. **Student Access** - Students download agent and launch exam

**Always run `pre_exam_check.bat` before starting an exam to ensure all systems are operational.**

---

## Stop Server

```batch
stop_server.bat
```

Or:

```batch
docker compose down
```

---

## Support & Troubleshooting

### Container Not Healthy
```batch
docker logs uai-exam-server
docker compose restart
```

### Firewall Blocks Student Access
```batch
open_server_firewall.bat
```
(Run as Administrator)

### View System Status
```batch
pre_exam_check.bat
```

---

## Technology Stack

- **Backend**: Python 3.12, FastAPI, Uvicorn, WebSockets
- **Frontend**: React 19, Vite, Monaco Editor, xterm.js
- **Databases**: Supabase (PostgreSQL), MariaDB 11, PostgreSQL 16, SQLite
- **Containers**: Docker, Docker Compose
- **Security**: PBKDF2-SHA256, HMAC, JWT, iptables, UID isolation
- **Languages**: Python, Java, C/C++, JavaScript/TypeScript, Go, Rust, PHP, Ruby, R, SQL

---

**ExamProctor v7.1** | Secure Online Examination Platform | 2026
