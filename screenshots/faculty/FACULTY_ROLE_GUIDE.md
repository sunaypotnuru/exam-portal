# Faculty Role — Portal Visual Guide & Feature Manual

**Role:** `FACULTY` (Course Instructor / Professor / Lead Examiner)  
**Access Scope:** Full examination lifecycle management (Create, Author, Launch, Grade, Export). Cannot manage other faculty accounts.

---

## What Faculty Members Can Access

Faculty members have full operational authority over their assigned course examinations:

1. **Dashboard (`01_faculty_dashboard.png`):**
   - High-level KPIs: Active slots, enrolled students, sealed submissions, live alerts.
   - Quick **"+ Create Exam Slot"** action button.
   - Active examination overview list.

2. **Slots Directory (`02_faculty_slots_directory.png` & `03_faculty_create_slot_modal.png`):**
   - Create new exam slots with 3-tier password gates (Entry, Viva, Finish).
   - Configure language runtimes (Python, C++, Java, Node.js, SQL MariaDB/Postgres/SQLite).
   - Edit, Clone, Reopen, and Delete slots.

3. **Question Paper Studio (`05_faculty_slot_papers_editor.png`):**
   - Full authoring rights for Question Sets A, B, C, D.
   - **Upload Dataset / Resource Button:** Attach `.csv`, `.json`, `.sql`, `.txt` datasets directly into question sets (auto-marked read-only for students).
   - **Monaco Code Editor:** Author starter code skeletons.
   - **Auto-Grading Test Suites:** Add visible and hidden test cases with stdin/stdout matching and marks weightage.
   - **Dry-run:** Test starter code against test suites before releasing to students.

4. **Candidate Enrollment (`06_faculty_slot_candidates.png`):**
   - Add individual candidates or bulk-enroll from registered academic years.
   - Reassign question sets (Set A/B/C/D) or shuffle sets across the room.
   - Remove candidates prior to slot launch.

5. **Live Invigilation & Proctoring (`07_faculty_slot_monitor.png`):**
   - Live visual grid with real-time student heartbeats, typing activity, and violation scores.
   - Broadcast announcements to all students or specific candidates.
   - Lock / Unlock students, and Pause / Resume timers during oral viva.

6. **Results & Evaluation (`08_faculty_slot_results.png`):**
   - Trigger **"Evaluate All"** automated test suite execution.
   - Enter oral viva marks (0–100) and qualitative examiner remarks.
   - Export grade sheets to formatted CSV or Excel (`.xlsx`).
   - Download complete evidence ZIP archives.

7. **Registry Management (`09_faculty_students_directory.png` & `10_faculty_subjects_directory.png`):**
   - Add new students and upload roster CSV files.
   - Add and manage laboratory subjects.

8. **Settings & Password (`11_faculty_settings_profile.png`, `12_faculty_settings_access_restricted.png`, `13_faculty_settings_password.png`):**
   - View faculty profile (Role: `FACULTY`).
   - Change account password at any time.
   - **Access Restricted Notice:** `Settings → Access` displays: *"Only the Super Administrator can manage accounts"*, preventing faculty from adding or deleting colleagues.
