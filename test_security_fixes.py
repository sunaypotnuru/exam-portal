"""
Test script to verify security fixes are working correctly.
"""
import sys
sys.path.insert(0, 'backend')

from security import validate_password_strength, validate_upload_file


def run_tests():
    print("=" * 70)
    print("ExamProctor v7.1 - Security Fixes Verification")
    print("=" * 70)
    print()

    # Test 1: Password Validation
    print("TEST 1: Password Validation")
    print("-" * 70)

    test_passwords = [
        ("Secure123!", True, "Strong password with uppercase, lowercase, digit, special"),
        ("MyP@ssw0rd", True, "Strong password with all requirements"),
        ("weak", False, "Too short (< 8 chars)"),
        ("password123", False, "No uppercase letter"),
        ("PASSWORD123", False, "No lowercase letter"),
        ("PasswordOnly", False, "No digit or special character"),
        ("Password123", False, "Common password"),
        ("Passssword1!", False, "Repeated characters (ssss)"),
        ("Abcd1234!", False, "Sequential characters (1234)"),
    ]

    passed = 0
    failed = 0

    for pwd, should_pass, reason in test_passwords:
        is_valid, error_msg = validate_password_strength(pwd)
        
        if should_pass == is_valid:
            status = "✅ PASS"
            passed += 1
        else:
            status = "❌ FAIL"
            failed += 1
        
        print(f"{status} | {pwd:20s} | Expected: {'PASS' if should_pass else 'FAIL':4s} | {reason}")
        if not is_valid:
            print(f"       Error: {error_msg}")

    print()
    print(f"Password Validation: {passed} passed, {failed} failed")
    print()

    # Test 2: File Upload Validation
    print("TEST 2: File Upload Validation")
    print("-" * 70)

    test_files = [
        # Allowed files
        ("solution.py", "def solve(): return 42", 512, True, "Python file (allowed)"),
        ("Main.java", "public class Main {}", 512, True, "Java file (allowed)"),
        ("test.cpp", "#include <iostream>", 512, True, "C++ file (allowed)"),
        ("app.js", "console.log('test');", 512, True, "JavaScript file (allowed)"),
        ("query.sql", "SELECT * FROM users;", 512, True, "SQL file (allowed)"),
        
        # Blocked files
        ("malware.exe", "MZ...", 512, False, "Executable file (blocked)"),
        ("script.bat", "@echo off", 512, False, "Batch file (blocked)"),
        ("script.cmd", "echo test", 512, False, "CMD file (blocked)"),
        ("library.dll", "binary", 512, False, "DLL file (blocked)"),
        
        # Security attacks
        ("../../etc/passwd", "root:x:0:0", 512, False, "Path traversal (Unix)"),
        ("..\\..\\windows\\system32", "data", 512, False, "Path traversal (Windows)"),
        ("test\x00.py", "content", 512, False, "Null byte injection (filename)"),
        ("test.py", "content\x00data", 512, False, "Null byte injection (content)"),
        ("CON.py", "content", 512, False, "Windows reserved name (CON)"),
        ("NUL.txt", "content", 512, False, "Windows reserved name (NUL)"),
        ("huge.py", "x" * 600000, 512, False, "File too large (> 512 KB)"),
        ("test\x1b.py", "content", 512, False, "Control character in filename"),
        ("a" * 300 + ".py", "content", 512, False, "Filename too long (> 255 chars)"),
    ]

    file_passed = 0
    file_failed = 0

    for filename, content, max_size, should_pass, reason in test_files:
        try:
            validate_upload_file(filename, content, max_size)
            is_valid = True
            error_msg = ""
        except ValueError as e:
            is_valid = False
            error_msg = str(e)
        
        if should_pass == is_valid:
            status = "✅ PASS"
            file_passed += 1
        else:
            status = "❌ FAIL"
            file_failed += 1
        
        display_name = filename[:30] + "..." if len(filename) > 30 else filename
        print(f"{status} | {display_name:35s} | Expected: {'PASS' if should_pass else 'FAIL':4s} | {reason}")
        if not is_valid:
            print(f"       Error: {error_msg}")

    print()
    print(f"File Validation: {file_passed} passed, {file_failed} failed")
    print()

    # Summary
    print("=" * 70)
    print("SUMMARY")
    print("=" * 70)
    total_passed = passed + file_passed
    total_failed = failed + file_failed
    total_tests = total_passed + total_failed

    print(f"Total Tests: {total_tests}")
    print(f"Passed: {total_passed} ✅")
    print(f"Failed: {total_failed} ❌")
    print()

    if total_failed == 0:
        print("🎉 ALL TESTS PASSED! Security fixes are working correctly.")
        return 0
    else:
        print("⚠️  SOME TESTS FAILED. Please review the implementation.")
        return 1


if __name__ == "__main__":
    sys.exit(run_tests())
