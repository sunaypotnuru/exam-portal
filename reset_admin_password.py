#!/usr/bin/env python3
"""Reset admin password to match .env file"""
import sys
sys.path.insert(0, 'backend')

from database import repo
from security import hash_password
import os
from dotenv import load_dotenv

load_dotenv()

SUPER_ADMIN_EMAIL = os.getenv("SUPER_ADMIN_EMAIL", "potnuru.sunay@universalai.in")
NEW_PASSWORD = os.getenv("SUPER_ADMIN_PASSWORD", "4kTSzWVd6M8AbJEr")

print(f"\n=== Resetting Admin Password ===")
print(f"Email: {SUPER_ADMIN_EMAIL}")
print(f"New Password: {NEW_PASSWORD}")

# Update password
new_hash = hash_password(NEW_PASSWORD)

# Get current admin
admin = repo.select("faculty_users", {"email": SUPER_ADMIN_EMAIL}, limit=1)
if admin:
    print(f"\nFound existing admin user")
    # Use repo.update with proper filter
    updated = repo.update(
        "faculty_users",
        {"password_hash": new_hash},
        [("email", "eq", SUPER_ADMIN_EMAIL)]
    )
    
    if updated:
        print(f"\n✅ SUCCESS! Admin password updated")
        print(f"\nYou can now login at http://10.0.22.246:8000/")
        print(f"Email: {SUPER_ADMIN_EMAIL}")
        print(f"Password: {NEW_PASSWORD}")
    else:
        print(f"\n❌ ERROR: Update returned no rows")
else:
    print(f"\n❌ ERROR: Admin user not found")

