# Invigilator Role — Portal Visual Guide & Feature Manual

**Role:** `INVIGILATOR` (Lab Assistant / Exam Hall Proctor)  
**Access Scope:** Real-time proctoring, student monitoring, and anti-cheat enforcement. Read-only on exam configuration.

---

## What Invigilators Can Access

Invigilators are responsible for maintaining order and discipline in the computer lab during the active exam:

1. **Dashboard (`01_invigilator_dashboard.png`):**
   - High-level KPIs and real-time alert counters.
   - **Protection:** Noticeably absent is the *"+ Create Exam Slot"* button. Invigilators monitor exams scheduled by course professors.

2. **Slots Directory (`02_invigilator_slots_directory.png` & `03_invigilator_slot_overview.png`):**
   - View assigned exam slots.
   - **Protection:** Cannot edit slot configurations, cannot change passwords, and cannot delete exam slots.

3. **Live Monitor Grid (`04_invigilator_slot_monitor.png`):**
   - **Full Active Proctoring Authority:**
     - High-density matrix of all student terminals.
     - Real-time online/offline presence indicators.
     - Anti-cheat violation points counter (e.g., Tab switch, dual screen, window blur).
     - Single-click **Quick Lock** to immediately lock a misbehaving terminal.
     - Broadcast announcements to all students in the room.

4. **Candidate Drawer & Proctoring Actions (`05_invigilator_candidate_drawer.png`):**
   - Click any student card to open the inspection drawer:
     - **Lock Terminal:** Lock a candidate with custom reason (e.g., *"Looking at neighbor's screen"*).
     - **Unlock Terminal:** Restore the student's exam workspace once warned.
     - **Viva Pause / Resume:** Freeze a candidate's exam timer while the external examiner asks oral questions.
     - **Direct Message:** Send an instant alert message directly to the student's screen.
     - **Inspection:** View live code files, code modification history timeline, and detailed violation logs.

5. **Read-Only / Protected Areas (`06_invigilator_slot_papers_readonly.png` – `10_invigilator_subjects_readonly.png`):**
   - **Papers Tab (`06`):** Question statements, starter files, and test cases are strictly read-only. Invigilators can verify what students are asked, but cannot alter the paper.
   - **Candidates Tab (`07`):** Can view enrolled candidates, but cannot add, bulk-enroll, or remove candidates.
   - **Results Tab (`08`):** Submissions and scores are visible, but the *"Evaluate All"* and test configuration buttons are disabled.
   - **Registry (`09` & `10`):** Student and subject rosters are view-only; cannot add, modify, or delete students/subjects.

6. **Settings & Password (`11_invigilator_settings_profile.png` – `13_invigilator_settings_password.png`):**
   - Profile clearly states Role: `INVIGILATOR`.
   - Invigilators can change their own password in `Settings → Password`.
   - Access to add or manage other staff accounts in `Settings → Access` is restricted.
