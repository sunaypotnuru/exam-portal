# Running a Laptop as the Exam Server (small-scale testing)

This guide turns one faculty laptop into the exam server for a lab of up to about 40 students on the same Wi-Fi or LAN. Use it for dry runs and pilot exams.

---

## 1. What you need

| Item | Recommended |
|---|---|
| Server laptop | Windows 10/11, **16 GB RAM**, 4+ CPU cores, 30 GB free disk, **plugged in** |
| Software | **Docker Desktop** (WSL 2 backend) and **Git for Windows** |
| Network | Server and student laptops on the **same** Wi-Fi/LAN. A dedicated router or phone hotspot works best, because campus Wi-Fi often blocks laptop-to-laptop traffic ("client isolation"). |
| Student laptops | Google Chrome or Microsoft Edge. **Python 3** only if you test the security agent / kiosk launcher. |
| Internet | Needed for the Supabase cloud database. With no internet, use **offline mode** (section 6). |

---

## 2. One-time setup on the server laptop

1. Install **Docker Desktop**, start it, and wait for *"Engine running"*.
2. Copy the `Online_Exam_Deployment` folder to the laptop (e.g. `C:\UAIExam\Online_Exam_Deployment`). It must contain the `.env` file.
3. **Open the firewall on the server laptop.** Right-click *Windows PowerShell* → *Run as administrator*:
   - **For HTTP mode (`deploy_server.bat` on port 8000):**
     ```powershell
     netsh advfirewall firewall add rule name="UAI Exam Server HTTP 8000" dir=in action=allow protocol=TCP localport=8000
     ```
   - **For HTTPS mode (`deploy_server_https.bat` with Caddy on ports 443 & 80):**
     *(In HTTPS mode, students connect to Caddy on port 443/80, while port 8000 is internal only)*
     ```powershell
     netsh advfirewall firewall add rule name="UAI Exam Server HTTPS 443" dir=in action=allow protocol=TCP localport=443
     netsh advfirewall firewall add rule name="UAI Exam Server HTTP 80" dir=in action=allow protocol=TCP localport=80
     ```
4. Set the Wi-Fi network to **Private**: *Settings → Network & Internet → Wi-Fi → (your network) → Private network*.
5. Stop the laptop from sleeping during the exam (also in the admin PowerShell):
   ```powershell
   powercfg /change standby-timeout-ac 0
   powercfg /change monitor-timeout-ac 0
   ```

---

## 3. Start / rebuild the server

Double-click **`deploy_server.bat`** in the project folder. It runs:

```powershell
docker compose down
docker rm -f uai-exam-server        # removes an old v6 container if one exists
docker compose up -d --build        # first build takes 10–20 min (downloads compilers)
```

Then it opens the health page. Check that `http://localhost:8000/api/health` shows `"status":"ok"`.

After signing in as faculty, open **Settings → System health**. All SQL engines and languages should be green.

| Useful command | Purpose |
|---|---|
| `docker compose ps` | Shows the 3 containers (`uai-exam-server`, `uai-exam-mysql`, `uai-exam-postgres`) |
| `docker compose logs -f uai-exam-server` | Live server log |
| `docker compose restart uai-exam-server` | Restart only the app (data is kept) |
| `docker compose down` | Stop everything (data is kept in Docker volumes) |
| `docker compose down -v` | ⚠️ Stop **and delete** local data (SQL lab databases, offline store) |
| `docker exec -it uai-exam-server python -m pytest /app/tests -q` | Run the built-in test suite inside the container |

---

## 4. Find the address students must open

In PowerShell on the server laptop:
```powershell
ipconfig
```
Look for the **IPv4 Address** of the Wi-Fi adapter, e.g. `192.168.1.25`. Then:

| Who | URL |
|---|---|
| Students | `http://192.168.1.25:8000/` |
| Faculty / invigilators (any laptop on the same network) | `http://192.168.1.25:8000/faculty` |
| On the server laptop itself | `http://localhost:8000/faculty` |

Tips:
* Give the server laptop a **fixed IP** (a DHCP reservation in the router, or a static IP) so the address doesn't change between tests.
* From a student laptop, test reachability first: open `http://192.168.1.25:8000/api/health` in Chrome.

---

## 5. Credentials for testing

> Change these before any real exam (Settings → Password, and edit the slot passwords).

### Faculty portal
| Role | Email | Password |
|---|---|---|
| Super admin | `potnuru.sunay@universalai.in` | the value of `SUPER_ADMIN_PASSWORD` in `.env` (or `data/.initial_admin_password` if unset in `.env`) |

To add invigilators for the test, go to *Settings → Faculty access → Grant access*. Choose the **Invigilator** role: they can monitor, lock, pause and message, but cannot edit papers.

### Demo exam (created automatically)
| Field | Value |
|---|---|
| Exam Lab ID | `UAIEXAM-2026-CS101` (slot id `slot-default`, already LIVE) |
| Entry password | `exam2026` |
| Viva password (lab assistant) | `viva2026` |
| Finish password (invigilator) | `finish2026` |
| Student | `UAI05BT12500` / `exam2026` |

### Test students for a multi-laptop dry run
Import **`testing/test_students.csv`**: *Student Directory → year "3rd Year" → Import Excel / CSV*. It contains 20 students:

| Roll numbers | Password |
|---|---|
| `UAITEST001` … `UAITEST020` | `test1234` |

Then create a slot with **Target year = 3rd Year**. All 20 are enrolled and spread across the sets automatically. To add them to the demo slot instead: *Candidates & Sets → Enroll from directory → 3rd Year*.

---

## 6. Offline mode (no internet at the test venue)

Supabase needs internet. To keep all data on the laptop, edit `.env`:
```
DB_BACKEND=sqlite
```
Then run `deploy_server.bat` again. Everything works the same, and data is stored in the Docker volume `exam_data`.

Switch back to `DB_BACKEND=auto` (or `supabase`) for cloud mode. Offline data is **not** copied to Supabase, so download the **Archive ZIP** of each test exam before switching.

> In `auto` mode the server picks Supabase if it is reachable **at start-up**. If the internet drops later, it does **not** switch databases mid-exam. Start the server after the internet is up.

---

## 7. Using several laptops as servers

* Every student and invigilator in a given exam slot must use **the same server laptop**. Live presence, the real-time anomaly feed and the agent heartbeats are held in that server's memory.
* Two server laptops in **cloud mode** share the Supabase database, so each sees all slots. Run each slot on one laptop only, e.g. Lab A → laptop 1 → `UAIEXAM-…-A`, Lab B → laptop 2 → `UAIEXAM-…-B`.
* In **offline mode** each laptop has its own separate database.

---

## 8. Dry-run checklist (about 30 minutes)

1. Server: `deploy_server.bat` → health OK → System health all green.
2. Faculty: sign in → **Exam Slots → Create exam slot**. Pick a subject, enter the faculty in charge, set Target year 3rd Year and a 30-minute duration.
3. **Question Papers**: edit Set A/B, add a test case, click *Dry-run tests*, then **Launch exam**.
4. On 3–5 student laptops: open `http://<server-ip>:8000/` and sign in with the Lab ID, the entry password and `UAITEST0xx / test1234` → *Begin*.
5. Students write code, press **Run** (type input into the terminal), run the sample tests, and try a `.sql` file.
6. Students try to cheat: leave fullscreen, Alt+Tab, paste, open DevTools (F12). Check that each one appears in **Live Anomalies** within a second.
7. Faculty: open a candidate card → **Lock**, then **Unlock**. Send a **Message**. Use **Time +5**.
8. Lab assistant: on a student laptop, *Pause for viva* → `viva2026` (or the slot's viva password), then resume.
9. Student closes the browser → the card turns **Disconnected** and HEARTBEAT_LOST is logged. Sign in again → SESSION_RESUMED is logged.
10. One student submits with the finish password. Then click **Conclude exam**; the remaining students are sealed automatically.
11. **Submissions & Results** → *Evaluate all* → *Excel* and *Archive ZIP*. Verify one evidence file with *Verify evidence file*. *(Note: Evidence files are cryptographically signed with the server's `HMAC_SECRET_KEY`. To verify evidence on a separate machine, copy the source server's `data/.hmac_secret` or configure matching `EXAM_HMAC_SECRET` in `.env`).*
12. Optional, agent test: on one Windows student laptop, download the launcher from the briefing screen and run it as Administrator. Confirm *Agent online* on the faculty card. Close the agent window and confirm AGENT_OFFLINE appears.

---

## 9. Troubleshooting

| Symptom | Fix |
|---|---|
| Students can't open the site | Same network? Firewall rule added (section 2.3)? Network set to Private? Campus Wi-Fi client isolation → use your own router or hotspot. |
| `port is already allocated` | Another program uses 8000: `netstat -ano | findstr :8000`, or change `"8000:8000"` to `"8080:8000"` in `docker-compose.yml` and use port 8080. |
| Health page says `database: sqlite` but you expected Supabase | No internet at start-up → fix the network, then `docker compose restart uai-exam-server`. |
| SQL engine red in System health | `docker compose ps`. MySQL needs ~30 s on first start; then restart the server container. |
| Build fails while downloading | Check the internet connection, then rerun `deploy_server.bat`. |
| Student sees "Session closed" | They signed in on another laptop or tab, or the invigilator reset the session. Sign in again on one device only. |
| Very slow runs | Close other heavy apps on the server; give Docker Desktop more CPU/RAM (Settings → Resources). |

---

## 10. After testing

* Download the **Archive ZIP** for every test slot (*Exam Slots → slot → Archive ZIP*).
* Delete test slots you don't need. Concluded slots can be deleted from the slot page.
* `docker compose down` when done. The data stays until you run `down -v`.

---

## 11. HTTPS (optional, recommended beyond a closed lab network)

On an isolated exam LAN, HTTP is acceptable. Use HTTPS when students reach the server over a shared or campus network.

1. Make sure Docker Desktop is up to date (Compose 2.24 or newer).
2. Double-click **`deploy_server_https.bat`** and type the server's IP or DNS name (the address students will type, e.g. `192.168.1.25`).
3. It starts the normal stack plus a **Caddy** front door and writes **`server_ca.crt`** next to the project.
4. Copy `server_ca.crt` next to `UAI_Exam_Kiosk.bat` on each lab PC. The launcher installs it as a trusted root certificate automatically (it already runs as Administrator). On a PC where the launcher is not used, double-click the file and install it into *Trusted Root Certification Authorities*.
5. Students open `https://<server-ip>/`, faculty open `https://<server-ip>/faculty`. Port 8000 is then reachable only from the server laptop itself, and the server reads real student IPs from the proxy.

To go back to plain HTTP, run `deploy_server.bat` again.

## 12. Security agent as a single `.exe` (no Python on student PCs)

1. On **one** Windows PC that has Python 3, double-click **`build_agent_exe.bat`**. It creates `client_agent\dist\uai_proctor_agent.exe`.
2. Nothing else is needed: the folder is mounted into the server, so the exe is served immediately (no Docker rebuild).
3. The kiosk launcher downloads the exe first; if the server has none, it falls back to Python plus the script as before.

## 13. Capacity (measured)

In-process load test: all students log in, start, autosave, run code, send events and submit at the same time, on the offline SQLite database.

| Students | Total time | Slowest student |
|---|---|---|
| 60 | 14 s | about 5 s |
| 150 | 19 s | 6.5 s |
| 300 | 39 s | 6.9 s |

All sealed correctly with unique signatures and correct violation counts. This does **not** include real network latency, Supabase round trips or live WebSocket traffic, so keep a 2x margin and confirm with a dry run on your hardware. To repeat inside the container: `docker exec -e STRESS_STUDENTS=100 -it uai-exam-server python -m pytest /app/tests/test_stress_concurrency.py -q`.

## 14. Mandatory kiosk launcher, volume and window lock

* **New exam slots require the security agent by default** (`REQUIRE_AGENT_DEFAULT=true`). A student can sign in and read the briefing, but the *Begin* button stays on "WAITING FOR SECURITY AGENT" and the server refuses to start the exam (HTTP 412) until the launcher (`UAI_Exam_Kiosk.bat`, downloaded from the briefing page and run as Administrator) has started the agent on that PC. If the agent stops mid-exam, the exam locks again.
* **Existing slots keep their old setting.** Open the slot, choose *Edit* and switch on *Require Windows security agent*. For a test on a non-Windows laptop, switch it off for that slot.
* **Volume:** the agent forces the system volume to 100 % and unmutes it every second, and swallows the keyboard volume keys. Each restore is logged as VOLUME_RESTORED (no penalty points).
* **No minimising:** the Windows key (so Win+D, Win+M, Win+Tab), Alt+Tab, Alt+Space, Ctrl+Tab, Ctrl+T/N/W, F11 and Task Manager shortcuts are blocked at keyboard level, Task Manager is disabled by policy for the exam, and if the exam window is minimised by any other means the agent restores it within 1.5 seconds (WINDOW_MINIMIZED, 2 strike points).
* Ctrl+Alt+Del cannot be blocked by any program; with Task Manager disabled it only offers lock / sign out / switch user, and the agent restores the window afterwards. Physical invigilation still applies.
