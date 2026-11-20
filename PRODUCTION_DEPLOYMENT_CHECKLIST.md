# ExamProctor v7.1 - Production Deployment Checklist

**Project:** ExamProctor Cloud Examination System  
**Version:** v7.1  
**Target Environment:** Educational Institution LAN (100+ concurrent students)  
**Deployment Type:** Standalone Docker Stack

---

## 📋 How to Use This Checklist

1. **Print this document** and check off items as you complete them
2. **Complete all sections** in order before first production exam
3. **Re-run Pre-Exam Checklist** (Section 11) before every exam
4. **Keep emergency contacts** and recovery procedures accessible
5. **Document any deviations** or issues in the notes section at the end

---

## 1. Pre-Deployment Security Checklist

### 1.1 Environment Configuration

- [ ] `.env` file created from `.env.example`
- [ ] `.env` file has restrictive permissions (not world-readable)
- [ ] `.env` file added to `.gitignore` (verify NOT committed to Git)
- [ ] All placeholder values replaced with production values

### 1.2 Strong Passwords & Secrets

- [ ] **SUPER_ADMIN_PASSWORD** set (minimum 16 characters, complex)
  - Must include: uppercase, lowercase, numbers, special characters
  - Example strength: `Exam$2025#SecureAdmin!9`
  
- [ ] **MYSQL_ROOT_PASSWORD** set (minimum 16 characters)
  - Used for SQL lab database isolation
  
- [ ] **POSTGRES_PASSWORD** set (minimum 16 characters)
  - Used for PostgreSQL lab exercises
  
- [ ] **APP_SECRET_KEY** generated (cryptographically secure, 64+ characters)
  - Auto-generates if empty, but verify it's not default
  - Location: `/app/data/.app_secret` (persisted in Docker volume)
  
- [ ] **EXAM_HMAC_SECRET** set (minimum 32 characters)
  - Critical for submission integrity verification
  - Never reuse from documentation examples

### 1.3 Database Backend Selection

- [ ] `DB_BACKEND` configured based on deployment model:
  - `auto` = Supabase with SQLite fallback (RECOMMENDED for hybrid)
  - `supabase` = Cloud-only (requires internet)
  - `sqlite` = 100% offline/standalone (RECOMMENDED for LAN-only)

- [ ] **If using Supabase:**
  - [ ] `SUPABASE_URL` configured (e.g., `https://xxxxx.supabase.co`)
  - [ ] `SUPABASE_SERVICE_ROLE_KEY` set (keep secret, never commit!)
  - [ ] Test Supabase connectivity: `curl $SUPABASE_URL/rest/v1/`
  - [ ] Verify SQLite fallback works (disconnect network and restart)

- [ ] **If using SQLite (standalone):**
  - [ ] Verify `exam_data` Docker volume will persist data
  - [ ] Backup strategy defined for SQLite database file

### 1.4 Token & Session Configuration

- [ ] `FACULTY_TOKEN_HOURS` reviewed (default: 12 hours)
  - Adjust if exams span multiple days
  
- [ ] `STUDENT_TOKEN_HOURS` reviewed (default: 30 hours)
  - Must be longer than longest exam duration + grace period
  
- [ ] Token expiration appropriate for institution policies

### 1.5 Rate Limiting & Security Parameters

- [ ] `LOGIN_RATE_LIMIT` appropriate for class size
  - Default: 100 attempts per hour (adjust for bulk student logins)
  
- [ ] `SANDBOX_RATE_LIMIT` configured for code execution
  - Prevents abuse during exams
  
- [ ] `PBKDF2_ITERATIONS` verified ≥ 120000 (OWASP recommended)
  - **Critical:** Lower values compromise password security
  
- [ ] `HEARTBEAT_TIMEOUT_SECONDS` = 20 (student presence detection)
- [ ] `AGENT_TIMEOUT_SECONDS` = 25 (must be > heartbeat timeout)
- [ ] `SUBMIT_GRACE_SECONDS` = 20 (post-deadline buffer)

### 1.6 Network & CORS Configuration

- [ ] `CORS_ORIGINS` configured correctly:
  - Empty (`CORS_ORIGINS=`) = same-origin only (RECOMMENDED)
  - Specific origins if using separate frontend domain
  
- [ ] `HOST=0.0.0.0` (required for Docker container)
- [ ] `PORT=8000` (default, adjust if conflicting)
- [ ] `TRUST_PROXY_HEADERS=false` (unless behind Nginx/Caddy)

### 1.7 Firewall & Network Isolation

- [ ] Windows Firewall configured:
  - [ ] Port 8000 open to local LAN only (NOT public internet)
  - [ ] Run `open_server_firewall.bat` as Administrator
  
- [ ] Server IP address documented and shared with students
  - Find with: `ipconfig` (look for "IPv4 Address" on active network)
  
- [ ] Student workstations on same network/VLAN as server
- [ ] External internet access blocked for student devices (optional but recommended)
- [ ] VPN/controlled access configured (if remote proctoring required)

### 1.8 File Permissions & Secret Protection

- [ ] `.env` file not world-readable (Windows: right-click → Properties → Security)
- [ ] Docker secrets stored securely (if using `{VAR}_FILE` convention)
- [ ] No passwords or tokens in `docker-compose.yml` (use environment variables)
- [ ] `.gitignore` prevents committing sensitive files:
  - `.env`
  - `*.pem`, `*.key`
  - `exam_data_backup/`

---

## 2. System Requirements Verification

### 2.1 Operating System

- [ ] Windows 10 Pro or Windows 11 (required for Docker Desktop)
  - Home edition NOT supported (lacks Hyper-V)
- [ ] Latest Windows updates installed
- [ ] Administrator account available for setup

### 2.2 Docker Installation

- [ ] **Docker Desktop** installed (version 4.0+)
  - Download: https://www.docker.com/products/docker-desktop/
  
- [ ] Docker Desktop running (system tray icon visible)
- [ ] WSL2 backend enabled (Settings → General → "Use WSL 2 based engine")
- [ ] Docker Compose available: `docker compose version`
- [ ] Docker daemon healthy: `docker ps` runs without error

### 2.3 Hardware Requirements

**Server (Faculty Laptop/Desktop):**

- [ ] **CPU:** 4 physical cores minimum (6+ recommended)
  - Intel i5/i7/i9 or AMD Ryzen 5/7/9
  - Check: Task Manager → Performance → CPU
  
- [ ] **RAM:** 8GB minimum (16GB recommended for 100+ students)
  - Current usage should leave 6GB+ free for Docker
  - Check: Task Manager → Performance → Memory
  
- [ ] **Disk Space:** 20GB free minimum (50GB recommended)
  - Calculation: ~10MB per student + 5GB Docker images + 10GB databases
  - Check: File Explorer → This PC → C: drive
  
- [ ] **Network:** 1 Gbps Ethernet or WiFi 6 (stable connection required)
  - Wired connection preferred over WiFi
  
- [ ] **GPU:** Not required (CPU-only execution sufficient)
  - Optional for TensorFlow/PyTorch student code

**Student Workstations (each):**

- [ ] CPU: 2 cores minimum
- [ ] RAM: 4GB minimum
- [ ] Disk: 500MB free (for agent + cache)
- [ ] Webcam: Required for proctoring (built-in or USB)
- [ ] Microphone: Optional (future audio proctoring)
- [ ] Network: WiFi or Ethernet access to exam server

### 2.4 Antivirus & Security Software

- [ ] Docker directories excluded from real-time scanning:
  - `C:\Program Files\Docker`
  - `C:\ProgramData\Docker`
  - `%USERPROFILE%\.docker`
  - Project directory: `c:\PROJECTS\Online_Exam_Deployment`
  
- [ ] Antivirus will NOT block:
  - Docker container creation
  - Student agent `.exe` download
  - Process monitoring (agent hooks)

---

## 3. Configuration File Verification

### 3.1 Docker Compose Configuration

- [ ] `docker-compose.yml` reviewed and understood
- [ ] Resource limits appropriate for system:
  - Default: 3 CPUs, 6GB RAM for `uai-exam-server`
  - Adjust if hardware allows: `cpus: '4'`, `memory: 8G`
  
- [ ] Volume mappings verified:
  - `exam_data` → `/app/data` (submissions, SQLite DB, logs)
  - `mysql_data` → `/var/lib/mysql` (SQL lab databases)
  - `pg_data` → `/var/lib/postgresql/data` (PostgreSQL labs)
  
- [ ] Health checks enabled (verify `healthcheck:` section present)
- [ ] Logging configured:
  - `max-size: "10m"` (prevents disk exhaustion)
  - `max-file: "3"` (keeps 3 rotated log files)

### 3.2 Dockerfile Security Review

- [ ] No secrets hardcoded in `Dockerfile` or build layers
- [ ] Base image secure: `python:3.11-slim` (minimal attack surface)
- [ ] Non-root user for app execution (if configured)
- [ ] Security patches applied (rebuild image if old)

### 3.3 Persistence Verification

- [ ] `exam_data` volume will persist:
  - Student submissions (code + evidence packages)
  - SQLite database (if `DB_BACKEND=sqlite`)
  - Application logs (`exam_server.log`)
  - Auto-generated secrets (`.app_secret`)
  
- [ ] `mysql_data` volume persists per-student SQL databases
- [ ] `pg_data` volume persists PostgreSQL databases
- [ ] Volumes backed up regularly (see Section 7)

---

## 4. Database Setup & Migration

### 4.1 Initial Schema Setup

- [ ] Docker stack started: `docker compose up -d`
- [ ] Wait 30-60 seconds for initialization
- [ ] Health check passing: `curl http://localhost:8000/api/health`
- [ ] Database backend confirmed in health response:
  - `"database": "sqlite"` or `"database": "supabase"`

### 4.2 Super Admin Account

- [ ] Super admin created automatically on first startup
- [ ] Login credentials:
  - Email: Value from `SUPER_ADMIN_EMAIL` in `.env`
  - Password: Value from `SUPER_ADMIN_PASSWORD` in `.env`
  
- [ ] Test super admin login: http://localhost:8000/faculty
- [ ] Super admin has full access to all features

### 4.3 Test Accounts (Optional)

- [ ] Create test faculty account:
  - Navigate: Admin Portal → User Management → Add Faculty
  
- [ ] Create test invigilator account:
  - Role: INVIGILATOR (monitoring only, no paper editing)
  
- [ ] Create test student (via exam slot candidate upload)
  - Test the full student workflow before production

### 4.4 Database Integrity

- [ ] Database migrations applied successfully (check logs):
  ```powershell
  docker logs uai-exam-server | Select-String "migration"
  ```
  
- [ ] No errors in startup logs:
  ```powershell
  docker logs uai-exam-server --tail 100
  ```
  
- [ ] Database accessible from container:
  - SQLite: `docker exec uai-exam-server ls -lh /app/data/*.sqlite3`
  - Supabase: Connection test in logs

---

## 5. Feature Verification

### 5.1 Portal Access

- [ ] **Faculty Portal** accessible: http://localhost:8000/faculty
  - Login with super admin credentials
  - Dashboard loads without errors
  
- [ ] **Student Portal** accessible: http://localhost:8000/
  - Login screen appears
  - "Download Agent" button visible
  
- [ ] **Admin Portal** accessible (super admin only):
  - Navigate from faculty dashboard → Settings/Admin
  - User management interface loads

### 5.2 Role-Based Access Control (RBAC)

- [ ] **SUPER_ADMIN** can:
  - [x] Access all features
  - [x] Create/edit/delete exams
  - [x] Manage users (faculty, invigilators)
  - [x] View all exam slots
  - [x] Modify system settings
  
- [ ] **FACULTY** can:
  - [x] Create exam slots assigned to them
  - [x] Upload candidate lists
  - [x] Monitor their exams real-time
  - [x] Grade submissions
  - [x] Download evidence packages
  - [ ] **CANNOT** access other faculty's exams (verify!)
  - [ ] **CANNOT** access admin panel (verify!)
  
- [ ] **INVIGILATOR** can:
  - [x] View assigned exam slots (read-only)
  - [x] Monitor student status
  - [x] Send warnings to students
  - [ ] **CANNOT** edit exam papers (verify!)
  - [ ] **CANNOT** change grades (verify!)
  - [ ] **CANNOT** access unassigned exams (verify!)
  
- [ ] **STUDENT** can:
  - [x] Login only to their assigned exam
  - [x] Access only during exam time window
  - [x] Submit code/answers
  - [ ] **CANNOT** access other students' work (verify!)
  - [ ] **CANNOT** access faculty features (verify!)

### 5.3 Code Execution Sandbox

Test all supported languages (create test exam with sample questions):

- [ ] **Python** execution works
  - Test: `print("Hello Python")`
  
- [ ] **Java** compilation + execution
  - Test: `public class Main { public static void main(String[] args) { System.out.println("Hello Java"); }}`
  
- [ ] **C** compilation + execution
  - Test: `#include <stdio.h>\nint main() { printf("Hello C"); return 0; }`
  
- [ ] **C++** compilation + execution
  - Test: `#include <iostream>\nint main() { std::cout << "Hello C++"; return 0; }`
  
- [ ] **JavaScript** (Node.js) execution
  - Test: `console.log("Hello JavaScript")`
  
- [ ] **TypeScript** compilation + execution
  - Test: `const msg: string = "Hello TypeScript"; console.log(msg);`
  
- [ ] **Go** compilation + execution
  - Test: `package main; import "fmt"; func main() { fmt.Println("Hello Go") }`
  
- [ ] **Rust** compilation + execution
  - Test: `fn main() { println!("Hello Rust"); }`
  
- [ ] **PHP** execution
  - Test: `<?php echo "Hello PHP"; ?>`
  
- [ ] **Ruby** execution
  - Test: `puts "Hello Ruby"`
  
- [ ] **R** execution
  - Test: `print("Hello R")`
  
- [ ] **Bash** script execution
  - Test: `echo "Hello Bash"`

### 5.4 SQL Laboratory Engines

- [ ] **SQLite** engine working:
  - Test query: `SELECT 'Hello SQLite' AS message;`
  
- [ ] **MySQL** engine accessible:
  - Container running: `docker ps | Select-String "exam-mysql"`
  - Test connection from exam server
  - Per-student database isolation verified
  
- [ ] **PostgreSQL** engine accessible:
  - Container running: `docker ps | Select-String "exam-postgres"`
  - Test connection from exam server
  - Per-student database isolation verified

### 5.5 IDE Features

- [ ] **Monaco Editor** loads correctly
- [ ] **Syntax highlighting** works for selected language
- [ ] **Code completion** (if enabled)
- [ ] **Multi-file projects** supported:
  - [ ] Create new file
  - [ ] Switch between files
  - [ ] Delete file (if allowed)
- [ ] **Interactive terminal** (PTY) works:
  - [ ] Run Python REPL
  - [ ] Execute bash commands
  - [ ] Stdin/stdout streaming

### 5.6 Proctoring Features

**Agent Installation:**

- [ ] Agent executable downloads from student portal
  - URL: http://localhost:8000/static/agent/proctor_agent.exe
  
- [ ] Agent installs successfully (requires Administrator rights)
  - Windows Defender may flag initially (add exclusion)
  
- [ ] Agent launches and connects to server
  - Heartbeat visible in faculty dashboard

**Lockdown Enforcement:**

- [ ] **Fullscreen enforced** (cannot exit without password)
- [ ] **Task Manager blocked** (Ctrl+Shift+Esc disabled)
- [ ] **Alt+Tab disabled** (cannot switch applications)
- [ ] **Windows key disabled**
- [ ] **Process blacklist enforced**:
  - [ ] Task Manager blocked
  - [ ] Process Hacker blocked
  - [ ] Remote desktop clients blocked
  - [ ] AI assistants blocked (ChatGPT, Copilot, etc.)

**Monitoring:**

- [ ] **Webcam snapshots** captured every 30 seconds (default)
  - Verify image uploads to server
  
- [ ] **Screen recording** working (if enabled)
  - Check evidence package includes screenshots
  
- [ ] **Network isolation**:
  - Student can ONLY access exam server
  - All other websites blocked (firewall rules)
  
- [ ] **Heartbeat monitoring** shows student online status
  - Red indicator if connection lost
  
- [ ] **Auto-logout on violations**:
  - Test: Try opening blacklisted process
  - Verify student locked out after max strikes

### 5.7 Real-Time Monitoring Dashboard

- [ ] **Faculty dashboard** shows live student status
  - Green = active, Red = offline, Yellow = warning
  
- [ ] **Code view** updates in real-time:
  - Student types code → Faculty sees draft immediately
  
- [ ] **WebSocket connections** stable:
  - No frequent disconnects
  - Latency < 500ms
  
- [ ] **Presence detection** accurate:
  - Student goes offline → Dashboard updates within 30 seconds

### 5.8 Exam Workflow End-to-End

**Faculty Side:**

- [ ] Create exam slot (LAB or MCQ type)
- [ ] Set exam metadata:
  - [ ] Title, subject, duration
  - [ ] Start time, end time
  - [ ] Entry password (student login)
  - [ ] Finish password (submission unlock)
  
- [ ] Upload question paper(s):
  - [ ] Support 4-8 question sets (randomization)
  - [ ] Markdown rendering correct
  
- [ ] Configure allowed languages (Python, Java, etc.)
- [ ] Add test cases for auto-grading
- [ ] Upload candidate list (CSV/Excel):
  - Format: roll_number, name, email
  
- [ ] Publish exam (becomes accessible to students)

**Student Side:**

- [ ] Student navigates to: http://SERVER_IP:8000/
- [ ] Login with:
  - Roll number
  - Entry password (provided by faculty)
  
- [ ] Agent download prompt appears
- [ ] Install agent → Lockdown activates
- [ ] Exam interface loads:
  - [ ] Question paper visible
  - [ ] Monaco editor functional
  - [ ] Language selector works
  
- [ ] Write code/SQL query
- [ ] Run code → Output appears
- [ ] Auto-save drafts every 10 seconds
- [ ] Submit with finish password
- [ ] Evidence package generated (HMAC-signed)

**Grading:**

- [ ] Auto-grading with test cases executes
- [ ] Test results visible (passed/failed)
- [ ] Faculty can:
  - [ ] View submission code
  - [ ] Run manual tests
  - [ ] Override grade
  - [ ] Add remarks/feedback
  
- [ ] Download submission package:
  - [ ] Includes code files
  - [ ] Includes webcam snapshots
  - [ ] Includes audit trail
  - [ ] HMAC signature verifiable

### 5.9 Anomaly Detection

- [ ] **Violations flagged automatically**:
  - Process blacklist violations
  - Window focus changes (if strict mode)
  - Network access attempts
  
- [ ] **Strike system** working:
  - First offense: Warning
  - Second offense: Final warning
  - Third offense: Auto-logout and submission lock
  
- [ ] **Faculty notified** of violations in real-time
- [ ] **Audit trail** recorded in database

---

## 6. Performance Testing

### 6.1 Load Testing (Before First Exam)

- [ ] **Concurrent user simulation**:
  - Target: 100+ simultaneous student logins
  - Tool: Apache JMeter or Locust (optional)
  - Manual: Have teaching assistants test with 10+ devices
  
- [ ] **Code execution under load**:
  - Multiple students run code simultaneously
  - No timeout errors or queue delays
  - Execution time < 5 seconds for typical programs
  
- [ ] **WebSocket scalability**:
  - Real-time dashboard responsive with 50+ connections
  - No message loss or delays

### 6.2 Resource Monitoring

- [ ] **CPU usage** acceptable under load:
  - Check: Task Manager → Performance → CPU
  - Target: < 80% sustained during exam
  
- [ ] **Memory usage** within limits:
  - Docker: `docker stats uai-exam-server`
  - Target: < 5GB used (leaves 1GB buffer for 6GB limit)
  
- [ ] **Disk I/O** not bottlenecked:
  - Check: Task Manager → Performance → Disk
  - SSD strongly recommended for database operations
  
- [ ] **Network bandwidth** sufficient:
  - Estimate: 10 Kbps per student (code drafts + snapshots)
  - 100 students = ~1 Mbps sustained

### 6.3 Endurance Testing

- [ ] **No memory leaks** during extended operation:
  - Run for 4+ hours (typical exam duration)
  - Memory usage stable (not increasing over time)
  
- [ ] **Log file rotation** working:
  - Docker logs capped at 10MB per file
  - Disk space not exhausted
  
- [ ] **Database performance** acceptable:
  - Query response time < 100ms
  - No table locks or deadlocks

---

## 7. Backup & Recovery Strategy

### 7.1 Backup Schedule

- [ ] **Automated backup schedule** defined:
  - Before each exam: MANDATORY
  - Daily: Recommended during exam season
  - Weekly: Minimum for off-season
  
- [ ] **Backup script created** (example: `backup_exam_data.bat`):
  ```batch
  @echo off
  set BACKUP_DIR=backups\%DATE:~-4%%DATE:~-10,2%%DATE:~-7,2%_%TIME:~0,2%%TIME:~3,2%
  mkdir "%BACKUP_DIR%"
  
  REM SQLite backup
  docker cp uai-exam-server:/app/data/local_exam_store_v7.sqlite3 "%BACKUP_DIR%\exam_data.sqlite3"
  
  REM MySQL dump
  docker exec uai-exam-mysql mysqldump -u root -p%MYSQL_ROOT_PASSWORD% --all-databases > "%BACKUP_DIR%\mysql_backup.sql"
  
  REM PostgreSQL dump
  docker exec uai-exam-postgres pg_dumpall -U examadmin > "%BACKUP_DIR%\postgres_backup.sql"
  
  REM Copy .env (encrypted or secure location)
  copy .env "%BACKUP_DIR%\.env.backup"
  
  echo Backup complete: %BACKUP_DIR%
  ```

### 7.2 Backup Contents

- [ ] **Docker volumes** backed up:
  - [ ] `exam_data` (submissions, SQLite, logs)
  - [ ] `mysql_data` (SQL lab databases)
  - [ ] `pg_data` (PostgreSQL databases)
  
- [ ] **Configuration files** backed up:
  - [ ] `.env` file (securely stored, encrypted if possible)
  - [ ] `docker-compose.yml`
  - [ ] Custom scripts
  
- [ ] **Project files** backed up:
  - [ ] Backend code
  - [ ] Frontend code
  - [ ] Documentation

### 7.3 Backup Storage

- [ ] **Storage location** defined:
  - External USB drive (physically secure)
  - Network Attached Storage (NAS)
  - Encrypted cloud storage (OneDrive, Google Drive with encryption)
  
- [ ] **Backup retention policy**:
  - Exam day backups: Keep for 1 year
  - Daily backups: Keep for 30 days
  - Weekly backups: Keep for 6 months

### 7.4 Restore Procedure

- [ ] **Restore tested successfully**:
  ```batch
  REM Stop containers
  docker compose down
  
  REM Restore SQLite
  docker cp backups\20250115_1430\exam_data.sqlite3 uai-exam-server:/app/data/local_exam_store_v7.sqlite3
  
  REM Restore MySQL
  docker exec -i uai-exam-mysql mysql -u root -p%MYSQL_ROOT_PASSWORD% < backups\20250115_1430\mysql_backup.sql
  
  REM Restore PostgreSQL
  docker exec -i uai-exam-postgres psql -U examadmin < backups\20250115_1430\postgres_backup.sql
  
  REM Restart
  docker compose up -d
  ```
  
- [ ] **Restore time documented**:
  - Recovery Time Objective (RTO): ___ minutes
  - Recovery Point Objective (RPO): ___ hours
  
- [ ] **Backup integrity verified**:
  - Test restore to separate environment
  - Verify data completeness

---

## 8. Monitoring & Logging

### 8.1 Health Monitoring

- [ ] **Health check endpoint** verified: http://localhost:8000/api/health
  - Returns: `{"status":"ok","database":"sqlite","uptime_seconds":...}`
  
- [ ] **Docker container health** visible:
  ```powershell
  docker ps
  # STATUS column should show "healthy"
  ```

### 8.2 Log Access

- [ ] **Docker logs** accessible:
  ```powershell
  # Real-time logs
  docker logs uai-exam-server --follow
  
  # Last 100 lines
  docker logs uai-exam-server --tail 100
  
  # Logs since 1 hour ago
  docker logs uai-exam-server --since 1h
  ```
  
- [ ] **Application logs** accessible inside container:
  ```powershell
  docker exec uai-exam-server cat /app/data/exam_server.log
  ```
  
- [ ] **Audit trail** queryable in database:
  - Contains all faculty actions
  - Includes timestamps, user IDs, actions

### 8.3 Log Configuration

- [ ] **Log level** appropriate:
  - Production: `INFO` (default)
  - Troubleshooting: `DEBUG` (set `DEBUG=true` in `.env`)
  
- [ ] **Sensitive data redacted** from logs:
  - Passwords NOT logged
  - Tokens NOT logged
  - HMAC secrets NOT logged
  
- [ ] **Log rotation** configured:
  - Docker: `max-size: 10m`, `max-file: 3`
  - Prevents disk exhaustion

### 8.4 Disk Space Monitoring

- [ ] **Disk space monitoring** scheduled:
  - Check before each exam
  - Alert if < 10GB free
  
- [ ] **Cleanup procedure** defined:
  - Old exam data: `cleanup_old_data.bat`
  - Old logs: Automatic rotation
  - Old backups: Retention policy (Section 7.3)

### 8.5 Alert Mechanism

- [ ] **Critical error notification** defined:
  - Docker container crash → Email/SMS to IT staff
  - Database corruption → Immediate escalation
  - Disk full → Automated cleanup or manual intervention
  
- [ ] **Monitoring tools** (optional):
  - Docker Desktop dashboard
  - Windows Performance Monitor
  - Third-party: Prometheus + Grafana (future enhancement)

---

## 9. Disaster Recovery Plan

### 9.1 Recovery Objectives

- [ ] **Recovery Time Objective (RTO)** defined:
  - Maximum acceptable downtime: ___ minutes
  - Target: < 30 minutes for full restore
  
- [ ] **Recovery Point Objective (RPO)** defined:
  - Maximum acceptable data loss: ___ hours
  - Target: < 1 hour (backup before each exam)

### 9.2 Failure Scenarios

- [ ] **Scenario 1: Server hardware failure**
  - Plan: Restore to backup laptop
  - Backup laptop ready and tested: YES / NO
  - Estimated recovery time: ___ minutes
  
- [ ] **Scenario 2: Database corruption**
  - Plan: Restore from latest backup
  - Last backup verified: _____ (date/time)
  - Estimated recovery time: ___ minutes
  
- [ ] **Scenario 3: Docker service crash**
  - Plan: Restart containers, restore if needed
  - Command: `docker compose restart`
  - Estimated recovery time: < 5 minutes
  
- [ ] **Scenario 4: Network failure**
  - Plan: Switch to backup network/hotspot
  - Backup connectivity available: YES / NO
  - Students reconnect automatically: YES
  
- [ ] **Scenario 5: Power outage**
  - Plan: UPS provides backup power
  - UPS available: YES / NO
  - Runtime on battery: ___ minutes

### 9.3 Rollback Procedures

- [ ] **Rollback to previous version** documented:
  ```powershell
  # Stop current deployment
  docker compose down
  
  # Checkout previous stable commit
  git checkout <commit-hash>
  
  # Rebuild and deploy
  docker compose up -d --build
  
  # Restore database backup (if needed)
  docker cp backup\exam_data.sqlite3 uai-exam-server:/app/data/
  ```
  
- [ ] **Configuration rollback** tested:
  - Keep previous `.env` as `.env.backup`
  - Revert changes quickly

### 9.4 Emergency Contacts

- [ ] **IT Support Team**:
  - Primary: ________________  Phone: __________
  - Secondary: ______________  Phone: __________
  
- [ ] **Faculty Coordinators**:
  - Exam Coordinator: ________  Phone: __________
  - Department Head: _________  Phone: __________
  
- [ ] **External Support** (if applicable):
  - Docker Support: __________
  - Network Admin: ___________

### 9.5 Post-Incident Procedures

- [ ] **Incident documentation** template ready:
  - What happened?
  - When did it occur?
  - How was it resolved?
  - What data was affected?
  - Lessons learned?
  
- [ ] **Root cause analysis** process defined
- [ ] **Remediation actions** tracked to completion

---

## 10. Documentation Review

### 10.1 Core Documentation

- [ ] **README.md** reviewed and understood
  - Project overview clear
  - Deployment instructions accurate
  - Contact information current
  
- [ ] **DEPLOYMENT_READINESS_REPORT.md** reviewed
  - Zero critical blockers confirmed
  - High-priority issues addressed
  - Test pass rate understood (97.7%)
  
- [ ] **MIGRATION_GUIDE.md** available (laptop migration)
  - Steps for moving to new hardware documented
  - GPU setup instructions (if needed)

### 10.2 Operational Guides

- [ ] **STUDENT_EXAM_LAUNCH_GUIDE.md** reviewed:
  - Clear instructions for students
  - Agent installation steps
  - Troubleshooting common issues
  
- [ ] **EXAMPROCTOR_CLOUD_FEATURE_MANUAL.md** reviewed:
  - Faculty feature documentation
  - Exam creation workflow
  - Monitoring dashboard usage
  
- [ ] **DEPLOYMENT_SCRIPTS_GUIDE.md** reviewed:
  - All batch scripts documented
  - Parameters and usage explained

### 10.3 Technical Documentation

- [ ] **API documentation** (if applicable):
  - FastAPI auto-docs: http://localhost:8000/docs
  - Endpoints understood by developers
  
- [ ] **Database schema** documented:
  - `supabase_schema.sql` reviewed
  - Table relationships understood
  
- [ ] **Configuration reference** complete:
  - All `.env` variables documented in `.env.example`
  - Default values and constraints clear

---

## 11. Pre-Exam Checklist (Run Before Every Exam)

**⚠️ MANDATORY: Complete this section before EVERY exam session**

### 11.1 Automated Verification

- [ ] **Run `pre_exam_check.bat`**:
  ```powershell
  cd c:\PROJECTS\Online_Exam_Deployment
  .\pre_exam_check.bat
  ```
  
- [ ] **All checks passing**:
  - [ ] Docker running
  - [ ] Containers healthy
  - [ ] Database responsive
  - [ ] Disk space sufficient (> 10GB free)
  - [ ] Network connectivity stable
  - [ ] Server IP detected and displayed

### 11.2 System Status

- [ ] **All Docker containers** running:
  ```powershell
  docker ps
  # Should show: uai-exam-server, exam-mysql, exam-postgres (all "healthy")
  ```
  
- [ ] **Health endpoint** responding:
  ```powershell
  curl http://localhost:8000/api/health
  # Should return: {"status":"ok","database":"..."}
  ```
  
- [ ] **Database connectivity** verified:
  - SQLite: File exists and readable
  - Supabase: Connection test passing (if applicable)

### 11.3 Code Execution Sandbox

- [ ] **Test all required languages**:
  - Run sample code for each language used in exam
  - Verify output correct
  - Execution time < 5 seconds
  
- [ ] **SQL engines online**:
  - MySQL: `docker exec exam-mysql mysqladmin ping`
  - PostgreSQL: `docker exec exam-postgres pg_isready`
  - SQLite: Accessible from exam server

### 11.4 Storage & Resources

- [ ] **Sufficient disk space**:
  - Minimum 10GB free
  - Calculation: (expected_students × 10MB) + 5GB buffer
  
- [ ] **CPU/Memory headroom**:
  - CPU usage < 20% idle
  - Memory usage < 50% idle
  - Leaves capacity for exam load

### 11.5 Network Readiness

- [ ] **Network connectivity** stable:
  - No packet loss: `ping 8.8.8.8 -n 100`
  - Latency < 50ms to local devices
  
- [ ] **Student devices** on same network:
  - Test from student laptop: `ping SERVER_IP`
  - Access exam portal: http://SERVER_IP:8000/
  
- [ ] **Firewall rules** active:
  - Port 8000 open to LAN
  - External access blocked (if applicable)

### 11.6 Agent Downloads

- [ ] **Agent executable** available:
  - URL accessible: http://localhost:8000/static/agent/proctor_agent.exe
  - File size correct: ~10-20MB
  - No antivirus false positives (whitelist if needed)
  
- [ ] **Agent installation tested** on sample student device:
  - Installs without errors
  - Lockdown activates
  - Connects to server

### 11.7 Faculty Portal

- [ ] **Faculty portal** accessible: http://localhost:8000/faculty
- [ ] **Exam slot** created and published:
  - [ ] Title, subject, duration set
  - [ ] Start/end times correct
  - [ ] Entry/finish passwords set
  - [ ] Question paper uploaded
  - [ ] Candidate list uploaded (all students present)
  - [ ] Allowed languages configured
  
- [ ] **Real-time dashboard** working:
  - WebSocket connected
  - Student list visible (even if no one logged in yet)
  - No JavaScript errors in browser console

### 11.8 Test Questions & Grading

- [ ] **Question paper** loaded correctly:
  - Markdown rendering correct
  - Code snippets formatted
  - Images display (if any)
  
- [ ] **Test cases** configured for auto-grading:
  - Input/output pairs defined
  - Expected results correct
  - Edge cases covered
  
- [ ] **Manual grading** interface tested:
  - Can view submissions
  - Can override grades
  - Can add remarks

### 11.9 Backup Completed

- [ ] **Pre-exam backup** completed:
  - Run `backup_exam_data.bat`
  - Verify backup files created
  - Store backup securely (external drive)
  
- [ ] **Backup integrity** verified:
  - SQLite file size > 0 bytes
  - SQL dumps contain data
  - `.env` backed up securely

### 11.10 Emergency Procedures

- [ ] **Emergency unlock script** ready:
  - `EMERGENCY_UNLOCK.bat` accessible
  - Faculty understands when to use (student locked out unfairly)
  
- [ ] **Restore procedure** documented and understood
- [ ] **Support contacts** available (IT staff, faculty coordinators)

---

## 12. Post-Exam Procedures

### 12.1 Submission Verification

- [ ] **All students submitted** successfully:
  - Check faculty dashboard: Submission count = Expected count
  - No "in progress" status remaining
  
- [ ] **Evidence packages** generated:
  - HMAC integrity verified (no tampering)
  - Package includes:
    - [ ] Student code files
    - [ ] Webcam snapshots
    - [ ] Execution logs
    - [ ] Audit trail (timestamps)

### 12.2 Immediate Backup

- [ ] **Post-exam backup** completed IMMEDIATELY:
  - Critical for evidence preservation
  - Backup entire `exam_data` volume
  - Store in secure, tamper-proof location
  
- [ ] **Backup verification**:
  - Submissions readable from backup
  - No corruption or missing files

### 12.3 Grading

- [ ] **Auto-grading** executed:
  - Test cases run against all submissions
  - Results visible in dashboard
  
- [ ] **Manual grading** completed (if applicable):
  - Faculty review code quality
  - Partial credit assigned
  - Remarks added
  
- [ ] **Grade finalization**:
  - Grades locked (no further edits)
  - Results exported (CSV/Excel)

### 12.4 Results Publishing

- [ ] **Results published** to students (via LMS or separate portal)
- [ ] **Regrade requests** procedure communicated
- [ ] **Dispute resolution** process active

### 12.5 Incident Reporting

- [ ] **Security incidents** documented (if any):
  - Cheating attempts
  - Proctoring violations
  - System breaches
  
- [ ] **Technical issues** documented:
  - Student connectivity problems
  - Code execution failures
  - Agent crashes
  
- [ ] **Incident reports** filed with evidence:
  - Screenshots
  - Logs
  - Witness statements

### 12.6 Performance Metrics

- [ ] **Metrics collected**:
  - Total students: ___
  - Concurrent peak: ___
  - Submissions on time: ___
  - Late submissions: ___
  - System uptime: ____%
  - Average code execution time: ___ seconds
  
- [ ] **System performance** analyzed:
  - CPU max usage: ____%
  - Memory max usage: ___ GB
  - Disk I/O issues: YES / NO
  - Network bandwidth peak: ___ Mbps

### 12.7 Cleanup

- [ ] **Old snapshots removed** (if storage constrained):
  - Keep final evidence packages
  - Delete intermediate webcam snapshots (optional)
  
- [ ] **Old logs archived**:
  - Move logs to archive directory
  - Keep for audit period (1 year recommended)
  
- [ ] **Temporary files cleaned**:
  - Sandbox workspaces cleared (automatic)
  - Test databases reset (if reused)

### 12.8 Lessons Learned

- [ ] **Post-exam review meeting** scheduled
- [ ] **What went well?** documented
- [ ] **What went wrong?** documented
- [ ] **Action items** assigned:
  - Infrastructure improvements
  - Process refinements
  - Documentation updates

---

## 13. Security Audit Schedule

### 13.1 Monthly Tasks

- [ ] **Review access logs**:
  - Failed login attempts
  - Unusual IP addresses
  - Off-hours access
  
- [ ] **Check for unauthorized users**:
  - Faculty/invigilator list current
  - Disabled accounts removed
  
- [ ] **Update passwords** (if policy requires):
  - Database passwords rotated
  - Super admin password changed

### 13.2 Quarterly Tasks

- [ ] **Security vulnerability scan**:
  - Docker image updates available?
  - Python dependencies outdated?
  - OS patches applied?
  
- [ ] **Dependency updates**:
  ```powershell
  # Check for outdated packages
  docker exec uai-exam-server pip list --outdated
  
  # Update (test in dev first!)
  # pip install --upgrade <package>
  ```
  
- [ ] **Review firewall rules**:
  - Port 8000 still restricted to LAN only
  - No unauthorized firewall exceptions

### 13.3 Annual Tasks

- [ ] **Full security audit**:
  - Engage external security consultant (optional)
  - Penetration testing (if budget allows)
  - Code review for vulnerabilities
  
- [ ] **Compliance review**:
  - Data protection regulations (GDPR, FERPA, etc.)
  - Student privacy policies
  - Evidence retention policies
  
- [ ] **Disaster recovery drill**:
  - Simulate hardware failure
  - Test full restore from backup
  - Verify RTO/RPO targets met

### 13.4 After Security Incidents

- [ ] **Immediate response**:
  - Isolate affected systems
  - Preserve evidence
  - Notify stakeholders
  
- [ ] **Root cause analysis**:
  - What was exploited?
  - How did it happen?
  - Who was affected?
  
- [ ] **Remediation**:
  - Patch vulnerabilities
  - Update procedures
  - Retrain staff
  
- [ ] **Post-incident review**:
  - Document lessons learned
  - Update security policies
  - Improve monitoring

---

## 14. Training Requirements

### 14.1 Faculty Training

**Topics to cover:**

- [ ] **Exam slot creation**:
  - [ ] Setting duration, start/end times
  - [ ] Uploading question papers (4-8 sets)
  - [ ] Configuring allowed languages
  - [ ] Adding test cases for auto-grading
  
- [ ] **Candidate management**:
  - [ ] Bulk upload via CSV/Excel
  - [ ] Manual add/edit/delete
  - [ ] Distributing entry/finish passwords
  
- [ ] **Real-time monitoring**:
  - [ ] Dashboard interpretation (colors, statuses)
  - [ ] Viewing student code drafts
  - [ ] Sending warnings
  - [ ] Handling violations
  
- [ ] **Grading & results**:
  - [ ] Auto-grading review
  - [ ] Manual grading workflow
  - [ ] Partial credit assignment
  - [ ] Evidence package download
  
- [ ] **Incident handling**:
  - [ ] Identifying cheating attempts
  - [ ] Documenting violations
  - [ ] Emergency unlock procedures
  
- [ ] **Training completed**: _____ (date)
- [ ] **Training materials**: _____ (location)

### 14.2 Invigilator Training

**Topics to cover:**

- [ ] **Monitoring interface**:
  - [ ] Assigned exam access
  - [ ] Student status interpretation
  - [ ] Real-time code viewing (read-only)
  
- [ ] **Identifying violations**:
  - [ ] Process blacklist alerts
  - [ ] Suspicious behavior patterns
  - [ ] Network access attempts
  
- [ ] **Communication**:
  - [ ] Sending warnings to students
  - [ ] Escalating to faculty
  - [ ] Documenting incidents
  
- [ ] **Limitations**:
  - [ ] Cannot edit exam papers
  - [ ] Cannot change grades
  - [ ] Cannot access unassigned exams
  
- [ ] **Training completed**: _____ (date)

### 14.3 IT Staff Training

**Topics to cover:**

- [ ] **System administration**:
  - [ ] Docker container management
  - [ ] Starting/stopping services
  - [ ] Viewing logs
  - [ ] Health monitoring
  
- [ ] **Troubleshooting**:
  - [ ] Common errors and fixes
  - [ ] Database connectivity issues
  - [ ] Network problems
  - [ ] Agent installation failures
  
- [ ] **Backup & restore**:
  - [ ] Running backup scripts
  - [ ] Verifying backup integrity
  - [ ] Restoring from backup
  - [ ] Testing disaster recovery
  
- [ ] **Security**:
  - [ ] Firewall configuration
  - [ ] Access control
  - [ ] Log analysis
  - [ ] Incident response
  
- [ ] **Training completed**: _____ (date)

### 14.4 Student Briefing

**Topics to cover:**

- [ ] **Exam access**:
  - [ ] Server URL: http://SERVER_IP:8000/
  - [ ] Login credentials (roll number + entry password)
  - [ ] Entry password distribution method
  
- [ ] **Agent installation**:
  - [ ] Download from exam portal
  - [ ] Requires Administrator rights
  - [ ] Antivirus may flag (expect this)
  - [ ] Lockdown will activate (fullscreen, no Alt+Tab, etc.)
  
- [ ] **Exam interface**:
  - [ ] Monaco editor usage
  - [ ] Language selection
  - [ ] Running code (execute button)
  - [ ] Multi-file projects (if allowed)
  - [ ] Interactive terminal (if available)
  
- [ ] **Proctoring**:
  - [ ] Webcam required (snapshots every 30 seconds)
  - [ ] Screen monitored in real-time by faculty
  - [ ] Process blacklist (no Task Manager, AI tools, etc.)
  - [ ] Network restricted (only exam server accessible)
  
- [ ] **Submission**:
  - [ ] Auto-save every 10 seconds (drafts preserved)
  - [ ] Final submission requires finish password
  - [ ] Cannot edit after submission
  - [ ] Evidence package generated (tamper-proof)
  
- [ ] **Restrictions & violations**:
  - [ ] Cannot exit fullscreen (lockdown active)
  - [ ] Cannot open other applications
  - [ ] Violations result in warnings → strikes → auto-logout
  - [ ] Academic integrity policies apply
  
- [ ] **Technical support**:
  - [ ] Contact: _____ (name/phone)
  - [ ] Available during exam hours
  - [ ] Emergency unlock available (faculty decision)
  
- [ ] **Student briefing completed**: _____ (date)
- [ ] **Briefing materials distributed**: YES / NO

---

## 15. Final Pre-Production Sign-Off

### 15.1 Checklist Completion

- [ ] **All sections above completed** (Sections 1-14)
- [ ] **All checklist items verified** (no items skipped)
- [ ] **All tests passing** (or failures documented and accepted)
- [ ] **All training completed** (faculty, invigilators, IT staff)
- [ ] **All documentation reviewed** (README, guides, manuals)

### 15.2 Approvals

**Security Review:**

- [ ] Password policies enforced (16+ characters, complexity)
- [ ] Network isolation configured (LAN only, no internet)
- [ ] Proctoring features verified (webcam, lockdown, monitoring)
- [ ] Backup strategy tested (backup + restore successful)
- [ ] Audit logging enabled (all actions tracked)
- [ ] RBAC enforcement verified (faculty/invigilator/student separation)

**Approved by:** ________________________  
**Title:** Security Officer / IT Manager  
**Date:** ___________  
**Signature:** ________________________

---

**Load Testing:**

- [ ] Concurrent user load tested (target: 100+ students)
- [ ] Code execution stable under load
- [ ] WebSocket connections scalable
- [ ] Resource usage acceptable (CPU < 80%, Memory < 6GB)
- [ ] No performance degradation over 4-hour exam duration

**Approved by:** ________________________  
**Title:** System Administrator / QA Lead  
**Date:** ___________  
**Signature:** ________________________

---

**Operational Readiness:**

- [ ] Docker stack healthy (all containers running)
- [ ] Database backend configured and tested
- [ ] Backup/restore procedures documented and tested
- [ ] Emergency contacts list prepared
- [ ] Disaster recovery plan documented
- [ ] Pre-exam checklist automated (`pre_exam_check.bat`)

**Approved by:** ________________________  
**Title:** IT Manager / DevOps Lead  
**Date:** ___________  
**Signature:** ________________________

---

**Functional Verification:**

- [ ] All portals accessible (faculty, student, admin, invigilator)
- [ ] All programming languages working (14 languages tested)
- [ ] SQL engines operational (MySQL, PostgreSQL, SQLite)
- [ ] Proctoring agent functional (lockdown, monitoring, snapshots)
- [ ] Exam workflow complete (create → publish → conduct → grade)
- [ ] Evidence package integrity verified (HMAC-sealed)

**Approved by:** ________________________  
**Title:** Deployment Lead / QA Lead  
**Date:** ___________  
**Signature:** ________________________

---

**Stakeholder Approval:**

- [ ] Faculty training completed and documented
- [ ] Student briefing conducted
- [ ] Exam schedule finalized
- [ ] Support resources allocated (IT staff availability)
- [ ] Risk mitigation strategies accepted
- [ ] Go-live date confirmed: ___________

**Approved by:** ________________________  
**Title:** Department Head / Academic Coordinator  
**Date:** ___________  
**Signature:** ________________________

---

## 16. Go-Live Readiness

### 16.1 Final Verification (24 hours before first exam)

- [ ] **Run `pre_exam_check.bat`** → All checks pass
- [ ] **Backup completed** → Verified and stored securely
- [ ] **Firewall open** → Port 8000 accessible to LAN
- [ ] **Server IP documented** → Shared with students
- [ ] **Agent downloads tested** → From student device
- [ ] **Exam slot published** → Visible to students
- [ ] **Faculty dashboard open** → Monitoring ready
- [ ] **Support team on standby** → IT staff available

### 16.2 First Exam Day Checklist

- [ ] **Arrive 30 minutes early** (faculty + IT staff)
- [ ] **Re-run `pre_exam_check.bat`** (verify no overnight issues)
- [ ] **Test student login** from sample device
- [ ] **Verify agent lockdown** on sample device
- [ ] **Confirm WebSocket connectivity** (real-time dashboard)
- [ ] **Emergency procedures ready** (`EMERGENCY_UNLOCK.bat`)
- [ ] **Support hotline active** (phone/chat for students)

### 16.3 Post-Exam Review (within 24 hours)

- [ ] **Backup submissions immediately**
- [ ] **Document any incidents** (technical or security)
- [ ] **Collect feedback** from faculty and students
- [ ] **Review performance metrics**
- [ ] **Schedule debrief meeting**
- [ ] **Update procedures** based on lessons learned

---

## 17. Notes & Deviations

**Use this section to document:**
- Items that could not be completed (with justification)
- Deviations from standard procedures (with approval)
- Additional configurations or customizations
- Contact information for key personnel
- Any other relevant notes for future reference

---

**Date:** ___________  
**Completed by:** ________________________  
**Title:** ________________________  

---

**Deployment Status:** [ ] READY FOR PRODUCTION [ ] NOT READY (see notes)

**Next Review Date:** ___________

---

## 18. Quick Reference

### Essential Commands

```powershell
# Start system
cd c:\PROJECTS\Online_Exam_Deployment
docker compose up -d

# Check health
curl http://localhost:8000/api/health

# View logs
docker logs uai-exam-server --follow

# Stop system
docker compose down

# Backup
.\backup_exam_data.bat

# Pre-exam check
.\pre_exam_check.bat

# Emergency unlock
.\EMERGENCY_UNLOCK.bat
```

### Essential URLs

- Faculty Portal: http://localhost:8000/faculty
- Student Portal: http://localhost:8000/
- Health Check: http://localhost:8000/api/health
- API Docs: http://localhost:8000/docs

### Emergency Contacts

- IT Support: ________________  Phone: __________
- Faculty Coordinator: ________  Phone: __________
- Department Head: ___________  Phone: __________

---

**END OF CHECKLIST**

**Total Items:** 350+ verification points  
**Estimated Completion Time:** 6-8 hours (initial deployment)  
**Pre-Exam Checklist Time:** 30-45 minutes (before each exam)

---

*This checklist is based on ExamProctor v7.1 Deployment Readiness Report (January 2025). For technical support, refer to README.md and markdown_files/ documentation.*
