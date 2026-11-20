#!/usr/bin/env python3
"""
Automated Backup Script for ExamProctor v7
Backs up Docker volumes, databases, and configuration
"""
import subprocess
import sys
from datetime import datetime
from pathlib import Path

def run(cmd, check=True):
    """Execute command and handle errors based on check flag"""
    result = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    if check and result.returncode != 0:
        print(f"ERROR: Command failed with code {result.returncode}")
        print(f"Command: {cmd}")
        print(f"Error: {result.stderr}")
        sys.exit(1)  # Fail fast for critical errors
    return result.stdout if result.returncode == 0 else None

def main():
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_dir = Path(f"backups/{timestamp}")
    backup_dir.mkdir(parents=True, exist_ok=True)
    
    print(f"Creating backup in {backup_dir}...")
    backup_success = True
    
    # Backup SQLite
    print("[1/4] Backing up SQLite...")
    if not run(f"docker cp uai-exam-server:/app/data/local_exam_store_v7.sqlite3 {backup_dir}/exam_data.sqlite3", check=False):
        print("WARNING: SQLite backup failed (container may not be running)")
        backup_success = False
    
    # Backup exam data
    print("[2/4] Backing up exam files...")
    if not run(f"docker cp uai-exam-server:/app/data {backup_dir}/data", check=False):
        print("WARNING: Exam data backup failed")
        backup_success = False
    
    # Backup MySQL
    print("[3/4] Backing up MySQL...")
    mysql_pw = run("docker exec uai-exam-mysql printenv MYSQL_ROOT_PASSWORD", check=False)
    if mysql_pw:
        if not run(f'docker exec uai-exam-mysql mysqldump -u root -p{mysql_pw.strip()} --all-databases > {backup_dir}/mysql_backup.sql', check=False):
            print("WARNING: MySQL backup failed")
            backup_success = False
    else:
        print("WARNING: Could not retrieve MySQL password (container may not be running)")
        backup_success = False
    
    # Backup PostgreSQL
    print("[4/4] Backing up PostgreSQL...")
    if not run(f"docker exec uai-exam-postgres pg_dumpall -U examadmin > {backup_dir}/postgres_backup.sql", check=False):
        print("WARNING: PostgreSQL backup failed")
        backup_success = False
    
    print()
    if backup_success:
        print(f"✓ Backup complete: {backup_dir}")
        try:
            size_mb = sum(f.stat().st_size for f in backup_dir.rglob('*') if f.is_file()) / 1024 / 1024
            print(f"Size: {size_mb:.1f} MB")
        except Exception as e:
            print(f"Could not calculate backup size: {e}")
        sys.exit(0)
    else:
        print(f"✗ Backup INCOMPLETE: {backup_dir}")
        print("Some backups failed! Check warnings above.")
        print("Ensure Docker containers are running: docker compose ps")
        sys.exit(1)

if __name__ == "__main__":
    main()
