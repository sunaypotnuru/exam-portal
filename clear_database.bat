@echo off
setlocal EnableExtensions EnableDelayedExpansion
title UAI Lab Examinations - Complete Database Reset
color 0c
cd /d "%~dp0"

echo ===============================================================================
echo     UAI LAB EXAMINATIONS - COMPLETE DATABASE PURGE & RESET
echo ===============================================================================
echo.
echo   WARNING: This script will completely clear all exam data from the database!
echo.
echo   - All test exam slots will be permanently removed.
echo   - All test candidates, telemetry logs, and submissions will be removed.
echo   - All audit logs will be cleared.
echo   - All non-admin accounts will be removed.
echo.
echo   [PRESERVED] Super Admin access (potnuru.sunay@universalai.in) is RETAINED.
echo.
echo ===============================================================================
echo.

if /i not "%~1"=="--force" (
    set /p "CONFIRM=Type CONFIRM to proceed with database purge: "
    if /i not "!CONFIRM!"=="CONFIRM" (
        echo [CANCELLED] Database purge cancelled.
        pause
        exit /b 0
    )
)

echo.
echo [EXECUTING] Running database purge via Docker container...
docker exec -e PYTHONPATH=/app/backend uai-exam-server python -c "
import sys
sys.path.insert(0, '/app/backend')
from database import repo

print('[1/4] Verifying SUPER_ADMIN account...')
admins = repo.select('faculty_users', [('role', 'eq', 'SUPER_ADMIN')])
if not admins:
    print('[ERROR] No SUPER_ADMIN user found in database! Aborting.')
    sys.exit(1)
admin = admins[0]
print(f'      Found admin: {admin.get(\"email\")}')

print('[2/4] Purging child and candidate records...')
for t in ['final_submissions', 'code_drafts', 'code_snapshots', 'security_telemetry', 'broadcast_messages', 'question_sets', 'candidates']:
    try:
        n = repo.delete(t, [('id', 'neq', '_never_match_')])
        print(f'      Cleared {t}: {n} rows')
    except Exception as e:
        print(f'      Note on {t}: {e}')

print('[3/4] Purging slots, audit log and non-admin users...')
try:
    n = repo.delete('exam_slots', [('id', 'neq', '_never_match_')])
    print(f'      Cleared exam_slots: {n} rows')
except Exception as e:
    print(f'      Note on exam_slots: {e}')

try:
    n = repo.delete('audit_log', [('id', 'neq', '_never_match_')])
    print(f'      Cleared audit_log: {n} rows')
except Exception as e:
    print(f'      Note on audit_log: {e}')

try:
    n = repo.delete('faculty_users', [('role', 'neq', 'SUPER_ADMIN')])
    print(f'      Cleared non-admin faculty: {n} rows')
except Exception as e:
    print(f'      Note on faculty_users: {e}')

print('[4/4] Verifying admin integrity...')
admins_after = repo.select('faculty_users', [('role', 'eq', 'SUPER_ADMIN')])
if not admins_after:
    repo.insert('faculty_users', [admin])
    print('      Restored admin account.')
else:
    print(f'      Verified SUPER_ADMIN active: {admins_after[0].get(\"email\")}')

print('===============================================================================')
print('[SUCCESS] Database completely cleared! Only SUPER_ADMIN account is preserved.')
print('===============================================================================')
"

echo.
if /i not "%~1"=="--force" pause
endlocal
