"""Regression tests for the codebase-audit fixes (platform-independent helpers)."""
import os
import time

import pytest

import polyglot_sandbox as ps
from database import ConflictError, DatabaseError
from security import RateLimiter


def test_normalize_stdin_no_doubling():
    assert ps.normalize_stdin("5\r\n") == "5\n"
    assert ps.normalize_stdin("5\r") == "5\n"
    assert ps.normalize_stdin("a\r\nb\rc\n") == "a\nb\nc\n"


def test_posix_rel_path():
    assert ps._posix_rel("sub\\run.sh") == "sub/run.sh"


def test_c_std_flag_probe_falls_back(tmp_path):
    fake = tmp_path / "cc.py"
    fake.write_text("#!/usr/bin/env python3\nimport sys\nsys.exit(1 if any(a in ('-std=c17',) for a in sys.argv) else 0)\n")
    fake.chmod(0o755)
    ps._C_STD_CACHE.pop(str(fake), None)
    assert ps._c_std_flags(str(fake)) == ["-std=c11"]
    broken = tmp_path / "none.py"
    broken.write_text("#!/usr/bin/env python3\nimport sys\nsys.exit(1 if any(a.startswith('-std=') for a in sys.argv) else 0)\n")
    broken.chmod(0o755)
    assert ps._c_std_flags(str(broken)) == []


def test_java_sibling_lookup(tmp_path):
    (tmp_path / "javac").write_text("")
    (tmp_path / "java").write_text("")
    assert ps._sibling_binary(str(tmp_path / "javac"), "java") == str(tmp_path / "java")


def test_rate_limiter_prunes_keys():
    rl = RateLimiter(limit=2, window=0.05)
    for i in range(300):
        assert rl.hit(f"ip{i}")
    time.sleep(0.1)
    for i in range(200):
        rl.hit("x")
    assert len(rl._hits) < 50
    assert rl.hit("a") and rl.hit("a") and not rl.hit("a")


def test_conflict_error_is_database_error():
    assert issubclass(ConflictError, DatabaseError)


def test_duplicate_maps_to_409():
    import asyncio, main
    resp = asyncio.run(main._conflict_error(None, ConflictError("dup")))
    assert resp.status_code == 409
    resp = asyncio.run(main._db_error(None, DatabaseError("down")))
    assert resp.status_code == 503


def test_dump_env_has_real_path():
    from sql_engines import _tool_env
    env = _tool_env({"X": "1"})
    assert env["PATH"] == os.environ.get("PATH", os.defpath) and env["X"] == "1"
