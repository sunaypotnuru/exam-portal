# Universal AI University — Faculty Examination Portal User Manual & Visual Guide
**Platform Version:** ExamProctor Cloud v7.0.0 (High-Concurrency Edition)  
**Target Audience:** Deans, Exam Superintendents, Faculty Members, and Lab Invigilators  
**Last Updated:** October 2026  

---

## Table of Contents
1. [Introduction & System Architecture](#introduction--system-architecture)
2. [Exam Lifecycle Overview](#exam-lifecycle-overview)
3. [Visual Walkthrough of Faculty Portal Views (Screenshots 01 – 44)](#visual-walkthrough)
   - [Part 1: Authentication & Global Dashboard (01 – 06)](#part-1-authentication--global-dashboard)
   - [Part 2: Slot Creation & Examination Configuration (07 – 09)](#part-2-slot-creation--examination-configuration)
   - [Part 3: Live Exam Management & Invigilation (10 – 19)](#part-3-live-exam-management--invigilation)
   - [Part 4: Question Sets, Starters & Dataset Attachments (20 – 24)](#part-4-question-sets-starters--dataset-attachments)
   - [Part 5: Live Monitoring, Anti-Cheat Anomalies & Results (25 – 30)](#part-5-live-monitoring-anti-cheat-anomalies--results)
   - [Part 6: Post-Exam Evidence Preservation & Safe Deletion (31 – 32)](#part-6-post-exam-evidence-preservation--safe-deletion)
   - [Part 7: Academic Registry — Students & Subjects (33 – 37)](#part-7-academic-registry--students--subjects)
   - [Part 8: Security Settings, Evidence Verification & System Health (38 – 44)](#part-8-security-settings-evidence-verification--system-health)
4. [Offline Laboratory Execution & Toolchains](#offline-laboratory-execution--toolchains)
5. [Summary Checklist for Exam Day](#summary-checklist-for-exam-day)

---

## Introduction & System Architecture

The **UAI Faculty Examination Portal** provides an end-to-end, bank-grade secure environment for administering high-stakes university laboratory examinations across hundreds of concurrent student workstations.

### Core Safeguards:
- **Zero-Internet Dependency:** All code execution engines (C++, Java, Python, Go, Rust, Node.js, SQL MariaDB/PostgreSQL/SQLite) run locally inside Docker sandboxes on the lab server. Examinations proceed without interruption even during complete campus Internet outages.
- **Dual-Layer Anti-Cheat Architecture:** Combines native Windows Client Agent hooks (Win32 low-level keyboard intercepts, dual-monitor suppression, devtools blocking, process scanners) with browser-based heuristic telemetry.
- **HMAC SHA-256 Dual-Layer Sealed Evidence:** Final submissions are cryptographically sealed with an SHA-256 HMAC container preserving the student's exact code snapshots, keystroke velocity, violation logs, and test results for university audit boards.
- **Mandatory 24-Hour Evidence Preservation:** When deleting an exam slot, faculty are guided through a mandatory archive download prompt ensuring evidence packs are backed up before database storage is freed.

---

## Exam Lifecycle Overview

```
 ┌───────────────┐        Launch         ┌───────────────┐        Complete       ┌───────────────┐
 │  DRAFT STAGE  │ ────────────────────> │  LIVE STAGE   │ ────────────────────> │COMPLETED STAGE│
 └───────────────┘                       └───────────────┘                       └───────────────┘
   • Configure Slot                        • Real-time Proctoring                  • Auto-grading
   • Attach Datasets                       • Violation Radar                       • Viva Evaluation
   • Enroll Candidates                     • Pause / Unlock / Broadcast            • Download Evidence ZIP
   • Dry-run Testcases                     • Code Timeline Replay                  • 24h Prune Safeguard
```

---

## Visual Walkthrough

### Part 1: Authentication & Global Dashboard

#### Screenshot 01: Faculty Authentication (`01_faculty_login.png`)
![01_faculty_login.png](01_faculty_login.png)
- **View Name:** Universal AI University — Faculty & Invigilator Portal Sign-In
- **Purpose:** Secure single sign-on for accredited faculty members, exam superintendents, and lab assistants.
- **How to Use:**
  1. Open `http://<server-ip>:8000/faculty` in any standard modern browser.
  2. Enter your university email address (`@universalai.in`) and designated account password.
  3. Click **Sign In**.
- **Key Safeguards:** Passwords are verified against salted PBKDF2-SHA256 hashes (120,000 iterations). Failed login attempts are logged in the immutable audit trail.

---

#### Screenshot 02: Global Dashboard (`02_dashboard_overview.png`)
![02_dashboard_overview.png](02_dashboard_overview.png)
- **View Name:** Master Exam Operations Dashboard
- **Purpose:** At-a-glance high-level overview of all scheduled, live, and past examinations.
- **How to Use:**
  - View aggregate KPI cards: **Active Exam Slots**, **Enrolled Students**, **Submissions Sealed**, and **Live Proctor Alerts**.
  - Review the **Recent Exam Slots** list and jump directly into active slots with one click.
  - Review the **System Health Banner** showing active database synchronization (Supabase Cloud / Offline SQLite failover).

---

#### Screenshot 03: All Slots Directory (`03_slots_all.png`)
![03_slots_all.png](03_slots_all.png)
- **View Name:** Exam Slots Management Directory
- **Purpose:** Unified index of all laboratory examination slots across all academic departments.
- **How to Use:**
  - Search slots by exam code, subject name, or faculty in charge.
  - View slot status tags: `DRAFT` (slate grey), `LIVE` (pulsing emerald green), `COMPLETED` (royal blue).
  - Click **Create Exam Slot** to set up a new lab exam.

---

#### Screenshots 04 – 06: Slot Status Filters
![04_slots_live_filter.png](04_slots_live_filter.png)
![05_slots_draft_filter.png](05_slots_draft_filter.png)
![06_slots_completed_filter.png](06_slots_completed_filter.png)
- **04_slots_live_filter.png:** Isolates currently running exams requiring real-time invigilator attention.
- **05_slots_draft_filter.png:** Filters upcoming exams still in preparation (question paper authoring, candidate enrollment).
- **06_slots_completed_filter.png:** Shows concluded exams ready for evaluation, grade exports, and evidence archive generation.

---

### Part 2: Slot Creation & Examination Configuration

#### Screenshot 07: Create Slot — Basic Information (`07_create_slot_modal_basic.png`)
![07_create_slot_modal_basic.png](07_create_slot_modal_basic.png)
- **View Name:** New Exam Slot — Basic Details Modal
- **Purpose:** Establishes the administrative and timing parameters of the exam session.
- **Configuration Fields:**
  - **Exam Lab ID:** Unique code (e.g., `UAIEXAM-2026-CS101`).
  - **Exam Title:** Descriptive title (e.g., *Data Structures & Algorithms End-Semester Practical*).
  - **Subject / Department:** Academic course linkage from university catalog.
  - **Scheduled Start & Duration:** Configurable in minutes (5 to 1,440 mins).
  - **Number of Question Sets:** 1 to 8 sets (automatic round-robin distribution to prevent adjacent screen peeking).

---

#### Screenshot 08: Create Slot — Security & Passwords (`08_create_slot_modal_security.png`)
![08_create_slot_modal_security.png](08_create_slot_modal_security.png)
- **View Name:** New Exam Slot — Security Passwords & Auto-Lock Policies
- **Purpose:** Configures three-tier access gates and lockdown thresholds.
- **Configuration Fields:**
  - **Entry Password:** Revealed on the lab chalkboard right when the exam commences.
  - **Viva Password:** Used by the external/internal examiner to unlock the candidate for oral defense.
  - **Finish Password:** Handed to the student upon completing their viva to allow final submission seal.
  - **Auto-Lock Violation Threshold:** Number of infraction points (e.g., 10) before candidate is automatically locked out.
  - **Require Client Agent:** Enforces native desktop lockdown kiosk (`uai-exam-agent.exe`).

---

#### Screenshot 09: Create Slot — Language Toolchains & Dialects (`09_create_slot_modal_languages.png`)
![09_create_slot_modal_languages.png](09_create_slot_modal_languages.png)
- **View Name:** New Exam Slot — Allowed Language Runtimes & Database Engines
- **Purpose:** Selects which language compilers and SQL databases are activated for students.
- **Options:**
  - **Programming Languages:** Python 3.12, C++ (GCC 12), C, Java 17, Node.js / TypeScript, Go, Rust, PHP, Ruby, R, Bash.
  - **SQL Dialects:** MariaDB / MySQL, PostgreSQL 16, SQLite 3.
  - **Allow File Creation:** Toggle whether students can create custom auxiliary files or must strictly use provided templates.

---

### Part 3: Live Exam Management & Invigilation

#### Screenshot 10: Slot Overview — Live Dashboard (`10_slot_detail_live_overview.png`)
![10_slot_detail_live_overview.png](10_slot_detail_live_overview.png)
- **View Name:** Live Exam Slot Control Center
- **Purpose:** Primary command center during the active 3-hour examination window.
- **Key Indicators:**
  - **Status Pill:** Flashing `LIVE` with elapsed and remaining countdown timer.
  - **Live Counters:** Logged In, Active Coding, Locked / Paused, and Submitted totals.
  - **Emergency Action Buttons:** Broadcast Announcement, Pause All, Extend Time, and Conclude Slot.

---

#### Screenshot 11: Revealed Master Passwords Drawer (`11_slot_passwords_revealed.png`)
![11_slot_passwords_revealed.png](11_slot_passwords_revealed.png)
- **View Name:** Master Passwords Disclosure Panel
- **Purpose:** Allows the faculty in charge to view and copy the three passwords (Entry, Viva, Finish) with quick-copy clipboard buttons.
- **Security:** Hidden behind an explicit eye icon toggle so projection screens in lecture halls do not accidentally reveal them to students.

---

#### Screenshot 12: Real-Time Invigilation Matrix (`12_slot_tab_monitor.png`)
![12_slot_tab_monitor.png](12_slot_tab_monitor.png)
- **View Name:** Live Student Grid & Presence Monitor
- **Purpose:** High-density visual matrix of all students in the laboratory room.
- **Visual Status Coding:**
  - **Green Card:** Active, healthy heartbeat, typing normally.
  - **Amber Card:** Idle / no heartbeat for >30 seconds, or elevated violation strikes.
  - **Red Flashing Card:** Locked out due to security infractions (e.g., Alt+Tab, multiple monitors).
  - **Blue Card:** Submission sealed and verified.

---

#### Screenshot 13: Candidates Management Tab (`13_slot_tab_candidates.png`)
![13_slot_tab_candidates.png](13_slot_tab_candidates.png)
- **View Name:** Enrolled Candidates Roster
- **Purpose:** Detailed list of enrolled students showing assigned set (A/B/C/D), login counts, IP address, and individual actions.

---

#### Screenshots 14 & 15: Candidate Enrollment Modals
![14_add_candidate_modal.png](14_add_candidate_modal.png)
![15_enroll_candidates_modal.png](15_enroll_candidates_modal.png)
- **14_add_candidate_modal.png:** Manual single-student enrollment with roll number, name, and initial password.
- **15_enroll_candidates_modal.png:** Bulk batch enrollment from registered academic years (e.g., enroll all 3rd Year AI students with one click).

---

#### Screenshots 16 – 19: Candidate Deep-Dive Drawer
![16_candidate_drawer_overview.png](16_candidate_drawer_overview.png)
![17_candidate_drawer_files.png](17_candidate_drawer_files.png)
![18_candidate_drawer_timeline.png](18_candidate_drawer_timeline.png)
![19_candidate_drawer_telemetry.png](19_candidate_drawer_telemetry.png)
- **16_candidate_drawer_overview.png:** Student profile, IP, browser fingerprint, client agent version, active session ID, and Unlock/Pause buttons.
- **17_candidate_drawer_files.png:** Live mirror of student's current workspace files and line counts updated via WebSocket.
- **18_candidate_drawer_timeline.png:** Scrubbable timeline slider allowing faculty to replay the student's exact code modifications keystroke-by-keystroke over time.
- **19_candidate_drawer_telemetry.png:** Immutable timestamped log of all detected security events (Tab Switch, Window Blur, DevTools Attempt, Blacklisted Process).

---

### Part 4: Question Sets, Starters & Dataset Attachments

#### Screenshots 20 – 23: Question Paper Sets (A, B, C, D)
![20_slot_tab_papers_set_a.png](20_slot_tab_papers_set_a.png)
![21_slot_tab_papers_set_b.png](21_slot_tab_papers_set_b.png)
![22_slot_tab_papers_set_c.png](22_slot_tab_papers_set_c.png)
![23_slot_tab_papers_set_d.png](23_slot_tab_papers_set_d.png)
- **View Name:** Multi-Set Question Paper Studio
- **Purpose:** Author distinct problem statements, code skeletons, and attached datasets for each set.
- **Key Features:**
  - **Monaco Code Editor:** Full syntax highlighting for all languages.
  - **Upload Dataset / Resource Button:** Directly attaches `.csv`, `.json`, `.txt`, `.sql`, or `.dat` files. Uploaded datasets are automatically tagged `read-only for students` so students cannot accidentally delete or corrupt the data during analysis.
  - **Student Access in Code:** Students can directly read attached files in Python (`pd.read_csv('dataset.csv')`), C++ (`ifstream("data.txt")`), or SQL (`SOURCE schema.sql`).

---

#### Screenshot 24: Test Case Configuration & Starter Dry-Run (`24_slot_tab_papers_test_cases.png`)
![24_slot_tab_papers_test_cases.png](24_slot_tab_papers_test_cases.png)
- **View Name:** Automated Grading Test Case Builder
- **Purpose:** Configures input/output test suites for automated real-time and post-exam grading.
- **How to Use:**
  - Set entry file, standard input (stdin), expected standard output, and marks weightage.
  - Toggle **Hidden** checkbox: Hidden test cases are never revealed to students during the exam.
  - Click **Dry-run tests on starter code** to verify whether test cases correctly execute before students receive the paper.

---

### Part 5: Live Monitoring, Anti-Cheat Anomalies & Results

#### Screenshot 25: Slot Anomalies Tab (`25_slot_tab_anomalies.png`)
![25_slot_tab_anomalies.png](25_slot_tab_anomalies.png)
- **View Name:** Per-Slot Heuristic Violation Feed
- **Purpose:** Shows severity-rated alerts (INFO, LOW, MEDIUM, HIGH, CRITICAL) for this specific exam slot.
- **Features:** Shows exact student roll number, timestamp, infraction category, and strike penalty.

---

#### Screenshot 26: Results, Grading & Viva Marks (`26_slot_tab_results.png`)
![26_slot_tab_results.png](26_slot_tab_results.png)
- **View Name:** Exam Results, Auto-Grades & Viva Scoring
- **Purpose:** Consolidates automated test case scores with manual faculty viva marks.
- **Actions:**
  - **Evaluate All:** Runs the server-side test harness over all candidate submissions.
  - **Viva Marks Input:** Allows examiners to enter oral exam score (0–100) and qualitative examiner remarks.
  - **Export Spreadsheet:** Downloads complete grades as formatted CSV / Excel (`.xlsx`).

---

#### Screenshot 27: University Global Anomalies Radar (`27_global_anomalies_radar.png`)
![27_global_anomalies_radar.png](27_global_anomalies_radar.png)
- **View Name:** Institution-Wide Anti-Cheat Telemetry Radar
- **Purpose:** Real-time stream of all security violations across all concurrent exam halls on campus.

---

#### Screenshot 28: Code Similarity & Plagiarism Detector (`28_slot_tab_similarity.png`)
![28_slot_tab_similarity.png](28_slot_tab_similarity.png)
- **View Name:** AST & Tokenized Code Similarity Matrix
- **Purpose:** Pairwise cross-comparison of all student submissions within the slot. Flags abnormally high token similarity percentages to detect peer-to-peer collusion.

---

#### Screenshot 29: Student Activity Timeline (`29_slot_tab_activity.png`)
![29_slot_tab_activity.png](29_slot_tab_activity.png)
- **View Name:** Keystroke Velocity & Activity Log
- **Purpose:** Plots typing cadence, paste volume bursts, and file switch events over the duration of the exam.

---

#### Screenshot 30: Concluded Exam Slot Overview (`30_slot_detail_completed_overview.png`)
![30_slot_detail_completed_overview.png](30_slot_detail_completed_overview.png)
- **View Name:** Slot Concluded Summary
- **Purpose:** Displays final submission counts, average class scores, seal verification status, and archive download shortcuts.

---

### Part 6: Post-Exam Evidence Preservation & Safe Deletion

#### Screenshot 31: Delete Slot Step 1 — Mandatory Evidence Archive Prompt (`31_delete_slot_step1_download_archive.png`)
![31_delete_slot_step1_download_archive.png](31_delete_slot_step1_download_archive.png)
- **View Name:** Mandatory Exam Archive Preservation Dialog (Step 1 of 2)
- **Purpose:** Protects against accidental data loss. Ensures that faculty retain a complete offline ZIP containing all submissions, telemetry, keystroke logs, and test results before deleting a slot.
- **How to Use:**
  1. Click **Delete Slot** from the completed slot page.
  2. The system warns: *"Before this slot is purged from the database, please download the Complete Exam Evidence Archive (.ZIP)."*
  3. Click **Download Complete Evidence ZIP**. The browser downloads the tamper-evident ZIP archive.
  4. Once downloaded (or acknowledged), click **Proceed to Deletion Confirmation**.

---

#### Screenshot 32: Delete Slot Step 2 — Explicit Safety Confirmation (`32_delete_slot_step2_confirmation.png`)
![32_delete_slot_step2_confirmation.png](32_delete_slot_step2_confirmation.png)
- **View Name:** Irreversible Slot Deletion Confirmation (Step 2 of 2)
- **Purpose:** Final confirmation requiring typing the exact Slot Lab ID to prevent accidental clicks.
- **How to Use:**
  1. Type the confirmation text (the exact `UAIEXAM-...` ID).
  2. Click **Permanently Delete Slot**.
  3. The database removes the slot and cascades to drafts, freeing Supabase storage while the downloaded ZIP remains safely preserved offline for university accreditation audits.

---

### Part 7: Academic Registry — Students & Subjects

#### Screenshots 33 – 35: Student Directory & Roster Import
![33_students_directory.png](33_students_directory.png)
![34_student_add_modal.png](34_student_add_modal.png)
![35_student_import_roster_modal.png](35_student_import_roster_modal.png)
- **33_students_directory.png:** Master directory of all university students with filtering by year, section, and roll number.
- **34_student_add_modal.png:** Form to register an individual student.
- **35_student_import_roster_modal.png:** Bulk CSV / Excel roster upload. Automatically parses `Roll Number`, `Full Name`, `Year`, `Section`, and `Email`.

---

#### Screenshots 36 & 37: Subjects Directory & Course Addition
![36_subjects_directory.png](36_subjects_directory.png)
![37_subject_add_modal.png](37_subject_add_modal.png)
- **36_subjects_directory.png:** Index of departmental laboratory courses (DBMS, DSA, Java, Web Tech, OS, ML, Advanced Python).
- **37_subject_add_modal.png:** Add a new laboratory subject with subject code, official course title, and department.

---

### Part 8: Security Settings, Evidence Verification & System Health

#### Screenshots 38 & 39: Faculty Profile & Password Security
![38_settings_profile.png](38_settings_profile.png)
![39_settings_password.png](39_settings_password.png)
- **38_settings_profile.png:** View account details, email, and designated role (`SUPER_ADMIN`, `FACULTY`, `INVIGILATOR`).
- **39_settings_password.png:** Secure password change form with current password validation.

---

#### Screenshot 40: Proctoring Alert Sensitivity Settings (`40_settings_alerts.png`)
![40_settings_alerts.png](40_settings_alerts.png)
- **View Name:** Anti-Cheat Alert & Heuristics Tuning
- **Purpose:** Configure severity weights for different infractions (Alt+Tab, window defocus, USB insertion, forbidden shortcuts).

---

#### Screenshot 41: Faculty Access Management (`41_settings_faculty_access.png`)
![41_settings_faculty_access.png](41_settings_faculty_access.png)
- **View Name:** Faculty & Invigilator Role Administration
- **Purpose:** Super-admins can create new faculty accounts, assign roles, or revoke access.

---

#### Screenshot 42: Cryptographic Evidence Verifier (`42_settings_verify_evidence.png`)
![42_settings_verify_evidence.png](42_settings_verify_evidence.png)
- **View Name:** HMAC SHA-256 Submission Integrity Verifier
- **Purpose:** Standalone verification tool for external examiners or academic dispute committees.
- **How to Use:**
  1. Upload any student evidence container (`.json` or `.zip`).
  2. The tool recalculates the SHA-256 HMAC against the secret key.
  3. Displays a green badge **"VERIFIED — Authentic and Unmodified"** or a red alert **"TAMPERED"** if even a single byte was altered post-submission.

---

#### Screenshot 43: System Health & Infrastructure Diagnostics (`43_settings_system_health.png`)
![43_settings_system_health.png](43_settings_system_health.png)
- **View Name:** Platform Diagnostics & Sandbox Resource Status
- **Purpose:** Displays Docker sandbox pool capacity (max concurrent executions), MariaDB/PostgreSQL connection health, memory utilization, and active database mode (`SupabaseBackend` or `SQLiteBackend`).

---

#### Screenshot 44: Immutable Global Audit Trail (`44_global_audit_trail.png`)
![44_global_audit_trail.png](44_global_audit_trail.png)
- **View Name:** System-Wide Audit Log
- **Purpose:** Tamper-evident ledger recording all administrative operations: slot creation, password views, student unlocks, grade modifications, and data deletions with actor email, timestamp, and IP address.

---

## Offline Laboratory Execution & Toolchains

The Docker server hosts complete offline compilers, interpreters, and libraries. No internet access is required during exams:

| Language / Domain | Pre-Installed Version & Toolchain | Pre-Installed Offline Packages & Libraries |
| :--- | :--- | :--- |
| **C / C++** | GCC 12.2.0 (`gcc`, `g++`, `gdb`, `make`) | STL, iostream, vector, map, algorithm, string, cmath, pthread |
| **Python** | Python 3.12.15 64-bit | `numpy`, `pandas`, `scipy`, `matplotlib`, `seaborn`, `scikit-learn`, `requests`, `beautifulsoup4`, `flask`, `pymysql`, `mysql.connector`, `sqlite3` |
| **Java** | OpenJDK 17.0.20 LTS (`javac`, `java`) | Full Java SE Runtime, java.util, java.io, java.math |
| **SQL Engines** | MariaDB 11.4 LTS & PostgreSQL 16 | Native SQL daemons isolated on internal Docker network |
| **Node / TS** | Node.js v18.20 LTS + TypeScript 5.x | `tsc`, standard library, file I/O |
| **Go & Rust** | Go 1.19.8 & Rust 1.63.0 | Standard distribution libraries |
| **PHP, Ruby, R** | PHP 8.2, Ruby 3.1, R 4.2.2 | Full standard library distributions |

---

## Summary Checklist for Exam Day

1. **Before Students Enter:**
   - [ ] Boot the server via `docker compose up -d` or `run_server.bat`.
   - [ ] Faculty logs in at `http://localhost:8000/faculty` with `potnuru.sunay@universalai.in`.
   - [ ] Create the slot, author/attach datasets in Question Sets, and enroll students.
   - [ ] Click **Launch Slot**.
2. **When Exam Begins:**
   - [ ] Write the **Entry Password** on the chalkboard. Students start the exam.
3. **During the Exam:**
   - [ ] Monitor the **Live Monitor Grid** (Screenshot 12) for any lock alerts.
   - [ ] Conduct oral viva, enter **Viva Password** to verify oral component, and assign marks.
4. **At the End of the Exam:**
   - [ ] Provide the **Finish Password** to let students seal their submissions.
   - [ ] Run **Evaluate All** on the Results tab to compute automated test marks.
   - [ ] Export grade sheets via CSV/Excel.
   - [ ] When ready to archive and clean up, click **Delete Slot**, download the complete evidence ZIP, and confirm deletion.
