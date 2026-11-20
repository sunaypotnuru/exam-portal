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
    result = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    if check and result.returncode != 0:
        print(f"ERROR: {result.stderr}")
        return None
    return result.stdout

def main():
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_dir = Path(f"backups/{timestamp}")
    backup_dir.mkdir(parents=True, exist_ok=True)
    
    print(f"Creating backup in {backup_dir}...")
    
    # Backup SQLite
    print("[1/4] Backing up SQLite...")
    run(f"docker cp uai-exam-server:/app/data/local_exam_store_v7.sqlite3 {backup_dir}/exam_data.sqlite3", check=False)
    
    # Backup exam data
    print("[2/4] Backing up exam files...")
    run(f"docker cp uai-exam-server:/app/data {backup_dir}/data", check=False)
    
    # Backup MySQL
    print("[3/4] Backing up MySQL...")
    mysql_pw = run("docker exec uai-exam-mysql printenv MYSQL_ROOT_PASSWORD", check=False)
    if mysql_pw:
        run(f'docker exec uai-exam-mysql mysqldump -u root -p{mysql_pw.strip()} --all-databases > {backup_dir}/mysql_backup.sql')
    
    # Backup PostgreSQL
    print("[4/4] Backing up PostgreSQL...")
    run(f"docker exec uai-exam-postgres pg_dumpall -U examadmin > {backup_dir}/postgres_backup.sql", check=False)
    
    print(f"\nBackup complete: {backup_dir}")
    print(f"Size: {sum(f.stat().st_size for f in backup_dir.rglob('*') if f.is_file()) / 1024 / 1024:.1f} MB")

if __name__ == "__main__":
    main()
