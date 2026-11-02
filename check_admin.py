#!/usr/bin/env python3
"""Quick script to check admin user in database"""
import sys
sys.path.insert(0, 'backend')

from database import repo
from security import verify_password

# Check all faculty users
users = repo.select("faculty_users")
print(f"\n=== Faculty Users in Database ({len(users)}) ===\n")
for user in users:
    print(f"Email: {user['email']}")
    print(f"Role: {user.get('role', 'N/A')}")
    print(f"Full Name: {user.get('full_name', 'N/A')}")
    print(f"Active: {user.get('is_active', False)}")
    print(f"Created: {user.get('created_at', 'N/A')}")
    
    # Test password
    pw_hash = user.get('password_hash', '')
    if pw_hash:
        test_password = "4kTSzWVd6M8AbJEr"
        matches = verify_password(test_password, pw_hash)
        print(f"Password matches '4kTSzWVd6M8AbJEr': {matches}")
    print("-" * 60)
