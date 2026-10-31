"""
===============================================================================
UAI LAB EXAMINATIONS — SECURITY PRIMITIVES
===============================================================================
  * PBKDF2-SHA256 password hashing (stdlib only)
  * Compact HMAC-signed session tokens for students, faculty and agents
  * Sliding-window rate limiter for login endpoints
===============================================================================
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import threading
import time
from collections import defaultdict, deque
from typing import Any, Dict, Optional

from config import APP_SECRET_KEY

try:
    _PBKDF2_ITERATIONS = int(os.environ.get("PBKDF2_ITERATIONS", "120000"))
except (TypeError, ValueError):
    _PBKDF2_ITERATIONS = 120_000


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt.encode("ascii"), _PBKDF2_ITERATIONS
    ).hex()
    return f"pbkdf2_sha256${_PBKDF2_ITERATIONS}${salt}${digest}"


def verify_password(password: str, stored: str) -> bool:
    if not stored or password is None:
        return False
    try:
        algo, iters, salt, digest = stored.split("$", 3)
        if algo != "pbkdf2_sha256":
            return False
        calc = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), salt.encode("ascii"), int(iters)
        ).hex()
        return hmac.compare_digest(calc, digest)
    except ValueError:
        return False


def _b64e(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64d(text: str) -> bytes:
    pad = "=" * (-len(text) % 4)
    return base64.urlsafe_b64decode(text + pad)


def sign_token(kind: str, payload: Dict[str, Any], ttl_seconds: int) -> str:
    body = dict(payload)
    body["k"] = kind
    body["exp"] = int(time.time()) + int(ttl_seconds)
    body["n"] = secrets.token_hex(4)
    raw = _b64e(json.dumps(body, separators=(",", ":")).encode("utf-8"))
    sig = _b64e(hmac.new(APP_SECRET_KEY, raw.encode("ascii"), hashlib.sha256).digest())
    return f"{raw}.{sig}"


def verify_token(token: Optional[str], kind: str) -> Optional[Dict[str, Any]]:
    if not token or not isinstance(token, str) or "." not in token:
        return None
    try:
        raw, sig = token.rsplit(".", 1)
        expected = _b64e(hmac.new(APP_SECRET_KEY, raw.encode("ascii"), hashlib.sha256).digest())
        if not hmac.compare_digest(expected, sig):
            return None
        body = json.loads(_b64d(raw))
        if not isinstance(body, dict):
            return None
        if body.get("k") != kind or int(body.get("exp", 0)) < time.time():
            return None
        return body
    except (ValueError, TypeError, AttributeError, json.JSONDecodeError, UnicodeEncodeError, UnicodeDecodeError):
        return None


def agent_key(slot_id: str, roll_number: str) -> str:
    """Deterministic per-candidate key embedded in the kiosk launcher."""
    msg = f"agent|{slot_id}|{roll_number.upper()}".encode("utf-8")
    return _b64e(hmac.new(APP_SECRET_KEY, msg, hashlib.sha256).digest())[:32]


def derive_secret(*parts: str, length: int = 24) -> str:
    """Deterministic secret (e.g. per-student SQL password). Uses hex encoding for uniform distribution."""
    msg = "|".join(parts).encode("utf-8")
    return hmac.new(APP_SECRET_KEY, msg, hashlib.sha256).hexdigest()[:length]


class RateLimiter:
    """Sliding-window limiter: at most `limit` hits per `window` seconds per key."""

    def __init__(self, limit: int, window: float = 300.0, window_seconds: Optional[float] = None):
        self.limit = limit
        self.window = window_seconds if window_seconds is not None else window
        self._hits: Dict[str, deque] = {}
        self._lock = threading.Lock()
        self._calls = 0

    def _sweep(self, now: float) -> None:
        for k in [k for k, q in self._hits.items() if not q or now - q[-1] > self.window]:
            del self._hits[k]

    def hit(self, key: str) -> bool:
        now = time.time()
        with self._lock:
            self._calls += 1
            if self._calls % 200 == 0:
                self._sweep(now)
                if len(self._hits) > 100_000:
                    self._hits.clear()
            q = self._hits.get(key)
            if q is not None:
                while q and now - q[0] > self.window:
                    q.popleft()
                if not q:
                    del self._hits[key]
                    q = None
            if q is not None and len(q) >= self.limit:
                return False
            if q is None:
                q = self._hits[key] = deque()
            q.append(now)
            return True

    def peek(self, key: str) -> bool:
        """Returns True if the key is within limit without recording a hit."""
        now = time.time()
        with self._lock:
            q = self._hits.get(key)
            if q is not None:
                while q and now - q[0] > self.window:
                    q.popleft()
                if not q:
                    del self._hits[key]
                    return True
                return len(q) < self.limit
            return True

    def reset(self, key: str) -> None:
        with self._lock:
            self._hits.pop(key, None)

    def get_count(self, key: str) -> int:
        """Get current number of hits for a key within the sliding window."""
        now = time.time()
        with self._lock:
            q = self._hits.get(key)
            if q is None:
                return 0
            # Clean expired hits
            while q and now - q[0] > self.window:
                q.popleft()
            return len(q)

    def clear(self, key: str) -> None:
        """Clear all recorded hits for a key."""
        with self._lock:
            self._hits.pop(key, None)


class AccountLockout:
    """Track failed login attempts and lock accounts after repeated failures."""

    def __init__(self, max_failures: int = 5, lockout_minutes: int = 15):
        """
        Initialize account lockout tracker.
        
        Args:
            max_failures: Number of consecutive failures before lockout
            lockout_minutes: Duration of lockout in minutes
        """
        self.max_failures = max_failures
        self.lockout_seconds = lockout_minutes * 60
        self._failures: Dict[str, list] = defaultdict(list)
        self._lockout_until: Dict[str, float] = {}
        self._lock = threading.Lock()

    def _clean_expired(self, now: float) -> None:
        """Remove expired lockouts and old failure records."""
        # Remove expired lockouts
        expired_lockouts = [k for k, until in self._lockout_until.items() if now >= until]
        for k in expired_lockouts:
            del self._lockout_until[k]
            self._failures.pop(k, None)
        
        # Clean old failure timestamps (older than lockout period)
        for key, timestamps in list(self._failures.items()):
            if key not in self._lockout_until:
                # Keep only recent failures
                self._failures[key] = [t for t in timestamps if now - t < self.lockout_seconds]
                if not self._failures[key]:
                    del self._failures[key]

    def record_failure(self, roll_number: str) -> None:
        """Record a failed login attempt for a roll number."""
        now = time.time()
        roll = roll_number.strip().upper()
        
        with self._lock:
            self._clean_expired(now)
            
            # Add failure timestamp
            self._failures[roll].append(now)
            
            # Check if lockout threshold reached
            if len(self._failures[roll]) >= self.max_failures:
                self._lockout_until[roll] = now + self.lockout_seconds

    def is_locked(self, roll_number: str) -> bool:
        """Check if an account is currently locked."""
        now = time.time()
        roll = roll_number.strip().upper()
        
        with self._lock:
            self._clean_expired(now)
            
            if roll in self._lockout_until:
                return now < self._lockout_until[roll]
            return False

    def get_remaining_lockout_seconds(self, roll_number: str) -> int:
        """Get remaining lockout time in seconds, or 0 if not locked."""
        now = time.time()
        roll = roll_number.strip().upper()
        
        with self._lock:
            if roll in self._lockout_until:
                remaining = self._lockout_until[roll] - now
                return max(0, int(remaining))
            return 0

    def clear_lockout(self, roll_number: str) -> None:
        """Clear failed attempts and lockout for a roll number (on successful login)."""
        roll = roll_number.strip().upper()
        with self._lock:
            self._failures.pop(roll, None)
            self._lockout_until.pop(roll, None)

    def get_failure_count(self, roll_number: str) -> int:
        """Get current number of failed attempts for a roll number."""
        now = time.time()
        roll = roll_number.strip().upper()
        
        with self._lock:
            self._clean_expired(now)
            return len(self._failures.get(roll, []))
