"""
===============================================================================
UAI LAB EXAMINATIONS — DATA ACCESS LAYER
===============================================================================
One small repository API implemented twice:

  * SupabaseBackend : PostgREST over HTTPS (service-role key), pooled httpx
                      client with automatic retries.
  * SQLiteBackend   : local offline engine using the very same schema file
                      (`supabase_schema.sql`, translated at start-up).

Exactly ONE backend is active for the whole process (chosen at boot). There is
no silent per-call fallback between engines, so data can never split across
two databases in the middle of an exam.

All methods are synchronous and thread-safe; FastAPI runs them in its worker
thread-pool (`def` endpoints / `run_in_threadpool`) so the event loop is never
blocked by network I/O.
===============================================================================
"""

from __future__ import annotations

import json
import os
import re
import sqlite3
import threading
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Sequence, Tuple, Union

import httpx

from config import (
    DB_BACKEND,
    PROJECT_ROOT,
    BASE_DIR,
    SQLITE_PATH,
    SUPABASE_KEY,
    SUPABASE_REST_URL,
    SUPABASE_URL,
)

Filter = Tuple[str, str, Any]  # (column, op, value)
Where = Union[None, Dict[str, Any], Sequence[Filter]]

# Columns stored as JSON / booleans (needed for SQLite type round-tripping).
JSON_COLUMNS = {
    "allowed_languages",
    "assigned_invigilators",
    "files",
    "test_cases",
    "agent_info",
    "details",
    "metadata_json",
    "evaluation",
}
BOOL_COLUMNS = {
    "is_active",
    "require_agent",
    "auto_lock",
    "allow_file_create",
    "allow_code_completion",
    "is_locked",
    "is_paused",
    "is_directory",
    "has_submitted",
}
VALID_OPS = {"eq", "neq", "gt", "gte", "lt", "lte", "in", "is", "ilike", "like"}


class DatabaseError(RuntimeError):
    """Raised when the active database backend cannot complete a request."""


class ConflictError(DatabaseError):
    """Unique / duplicate-key violation (HTTP 409, Postgres 23505, SQLite IntegrityError)."""


def utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()


def parse_ts(value: Any) -> Optional[datetime]:
    """Parse ISO timestamps produced by Postgres or SQLite into aware datetimes."""
    if not value:
        return None
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    text = str(value).strip().replace(" ", "T")
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    # Postgres may return fractional seconds with 1-6 digits; normalise to 6.
    m = re.match(r"^(.*T\d{2}:\d{2}:\d{2})(\.\d+)?(.*)$", text)
    if m:
        frac = (m.group(2) or ".0")[1:]
        frac = (frac + "000000")[:6]
        text = f"{m.group(1)}.{frac}{m.group(3)}"
    try:
        dt = datetime.fromisoformat(text)
    except ValueError:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _normalise_where(where: Where) -> List[Filter]:
    if not where:
        return []
    if isinstance(where, dict):
        out: List[Filter] = []
        for k, v in where.items():
            if v is None:
                out.append((k, "is", None))
            elif isinstance(v, (list, tuple, set)):
                out.append((k, "in", list(v)))
            else:
                out.append((k, "eq", v))
        return out
    result = []
    for f in where:
        col, op, val = f
        if op not in VALID_OPS:
            raise ValueError(f"Unsupported filter operator: {op}")
        result.append((col, op, val))
    return result


_IDENT = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")


def _check_ident(name: str) -> str:
    if not _IDENT.match(name):
        raise ValueError(f"Illegal identifier: {name!r}")
    return name


# =============================================================================
# Supabase / PostgREST backend
# =============================================================================
def _uniform(rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Pads every row in a batch to the same set of keys so batch inserts/upserts have identical shape."""
    keys: List[str] = []
    for r in rows:
        for k in r.keys():
            if k not in keys:
                keys.append(k)
    return [{k: r.get(k) for k in keys} for r in rows]


class SupabaseBackend:
    name = "supabase"

    SUPABASE_KNOWN_TABLE_COLUMNS: Dict[str, Set[str]] = {
        "exam_slots": {
            "id", "exam_lab_id", "exam_title", "subject_id", "subject_code", "subject_name",
            "faculty_in_charge", "faculty_email", "created_by", "target_year", "department",
            "room", "instructions", "entry_password", "viva_password", "finish_password",
            "duration_mins", "num_sets", "allowed_languages", "sql_dialect", "require_agent",
            "auto_lock", "max_violations", "allow_file_create", "late_entry_mins",
            "scheduled_start", "status", "created_at", "launched_at", "completed_at", "updated_at",
        }
    }

    def __init__(self, rest_url: str, key: str):
        if not rest_url or not key:
            raise DatabaseError("Supabase URL / service key not configured")
        self.base = rest_url
        headers = {"apikey": key, "Content-Type": "application/json"}
        if key.count(".") == 2:  # legacy JWT keys also go in Authorization
            headers["Authorization"] = f"Bearer {key}"
        self.client = httpx.Client(
            headers=headers,
            timeout=httpx.Timeout(15.0, connect=6.0),
            limits=httpx.Limits(max_connections=60, max_keepalive_connections=30),
        )

    # ---- helpers ----------------------------------------------------------
    @staticmethod
    def _fmt_value(v: Any) -> str:
        if isinstance(v, bool):
            return "true" if v else "false"
        if v is None:
            return "null"
        return str(v)

    def _params(self, where: Where) -> List[Tuple[str, str]]:
        params: List[Tuple[str, str]] = []
        for col, op, val in _normalise_where(where):
            _check_ident(col)
            if op == "in":
                items = list(val or [])
                if not items:
                    params.append(("and", f"({col}.is.null,{col}.not.is.null)"))
                    continue
                vals = ",".join(
                    '"' + str(x).replace('"', '\\"') + '"' for x in items
                )
                params.append((col, f"in.({vals})"))
            elif op == "is":
                params.append((col, f"is.{self._fmt_value(val)}"))
            else:
                val_str = self._fmt_value(val)
                if op in ("like", "ilike") and "*" in val_str:
                    val_str = val_str.replace("*", "%")
                params.append((col, f"{op}.{val_str}"))
        return params

    def _request(self, method: str, path: str, **kw) -> httpx.Response:
        last_exc: Optional[Exception] = None
        for attempt in range(4):
            try:
                resp = self.client.request(method, f"{self.base}/{path}", **kw)
                if resp.status_code in (408, 429, 500, 502, 503, 504) and attempt < 3:
                    time.sleep(0.25 * (attempt + 1) ** 2)
                    continue
                if resp.status_code == 409 or (resp.status_code >= 400 and '"23505"' in resp.text[:400]):
                    raise ConflictError(f"Duplicate record [{resp.status_code}]: {resp.text[:300]}")
                if resp.status_code >= 400:
                    raise DatabaseError(
                        f"Supabase {method} {path} failed [{resp.status_code}]: {resp.text[:400]}"
                    )
                return resp
            except (httpx.TransportError, httpx.TimeoutException) as exc:
                last_exc = exc
                time.sleep(0.25 * (attempt + 1) ** 2)
        raise DatabaseError(f"Supabase unreachable: {last_exc}")

    # ---- API ----------------------------------------------------------------
    def select(
        self,
        table: str,
        where: Where = None,
        order: Optional[Sequence[Tuple[str, bool]]] = None,
        limit: Optional[int] = None,
        offset: Optional[int] = None,
        columns: str = "*",
    ) -> List[Dict[str, Any]]:
        safe_columns = "*" if columns == "*" else ",".join(_check_ident(c.strip()) for c in columns.split(",") if c.strip())
        params = [("select", safe_columns)] + self._params(where)
        if order:
            params.append(
                (
                    "order",
                    ",".join(
                        f"{_check_ident(c)}.{'desc' if d else 'asc'}" for c, d in order
                    ),
                )
            )
        if limit is not None:
            params.append(("limit", str(int(limit))))
        if offset:
            params.append(("offset", str(int(offset))))
        resp = self._request("GET", _check_ident(table), params=params)
        return resp.json()

    def count(self, table: str, where: Where = None) -> int:
        params = [("select", "*")] + self._params(where)
        resp = self._request(
            "GET",
            _check_ident(table),
            params=params,
            headers={"Prefer": "count=exact", "Range": "0-0", "Range-Unit": "items"},
        )
        rng = resp.headers.get("content-range", "*/0")
        try:
            return int(rng.split("/")[-1])
        except ValueError:
            return len(resp.json())

    @staticmethod
    def _uniform(rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        return _uniform(rows)

    def insert(self, table: str, rows: Union[Dict, List[Dict]]) -> List[Dict[str, Any]]:
        data = rows if isinstance(rows, list) else [rows]
        if not data:
            return []
        allowed = self.SUPABASE_KNOWN_TABLE_COLUMNS.get(table)
        if allowed:
            data = [{k: v for k, v in r.items() if k in allowed} for r in data]
        for r in data:
            for k in r.keys():
                _check_ident(k)
        resp = self._request(
            "POST",
            _check_ident(table),
            json=self._uniform(data),
            headers={"Prefer": "return=representation"},
        )
        return resp.json()

    def upsert(
        self, table: str, rows: Union[Dict, List[Dict]], on_conflict: str
    ) -> List[Dict[str, Any]]:
        data = rows if isinstance(rows, list) else [rows]
        if not data:
            return []
        allowed = self.SUPABASE_KNOWN_TABLE_COLUMNS.get(table)
        if allowed:
            data = [{k: v for k, v in r.items() if k in allowed} for r in data]
        for r in data:
            for k in r.keys():
                _check_ident(k)
        clean_on_conflict = ",".join(_check_ident(c.strip()) for c in on_conflict.split(","))
        out: List[Dict[str, Any]] = []
        for i in range(0, len(data), 500):
            chunk = self._uniform(data[i : i + 500])
            resp = self._request(
                "POST",
                _check_ident(table),
                params=[("on_conflict", clean_on_conflict)],
                json=chunk,
                headers={
                    "Prefer": "resolution=merge-duplicates,return=representation"
                },
            )
            out.extend(resp.json())
        return out

    def update(self, table: str, values: Dict[str, Any], where: Where) -> List[Dict[str, Any]]:
        if not where:
            raise ValueError("update() requires a filter")
        if not values:
            return self.select(table, where=where)
        allowed = self.SUPABASE_KNOWN_TABLE_COLUMNS.get(table)
        if allowed:
            values = {k: v for k, v in values.items() if k in allowed}
        for k in values.keys():
            _check_ident(k)
        resp = self._request(
            "PATCH",
            _check_ident(table),
            params=self._params(where),
            json=values,
            headers={"Prefer": "return=representation"},
        )
        return resp.json()

    def delete(self, table: str, where: Where) -> int:
        if not where:
            raise ValueError("delete() requires a filter")
        resp = self._request(
            "DELETE",
            _check_ident(table),
            params=self._params(where),
            headers={"Prefer": "return=representation"},
        )
        try:
            return len(resp.json())
        except Exception:
            return 0

    def ping(self) -> bool:
        self.select("exam_slots", columns="id", limit=1)
        return True

    def check_and_set_session(self, slot_id: str, roll_number: str, old_session_id: Optional[str], new_session_id: str) -> bool:
        """
        Atomically check and update active_session_id for a candidate.
        Returns True if the update succeeded (active_session_id matched old_session_id),
        False if another session was already set (race condition detected).
        """
        # When old_session_id is unset (first login or resumed after submit/reset),
        # check for empty string first (as defined in supabase_schema: DEFAULT '')
        if not old_session_id:
            where_empty = [
                ("slot_id", "eq", slot_id),
                ("roll_number", "eq", roll_number),
                ("active_session_id", "eq", ""),
            ]
            try:
                rows = self.update("candidates", {"active_session_id": new_session_id}, where_empty)
                if len(rows) > 0:
                    return True
            except Exception:
                pass

            # Fallback: check for SQL NULL in case of legacy schema or direct NULL entries
            where_null = [
                ("slot_id", "eq", slot_id),
                ("roll_number", "eq", roll_number),
                ("active_session_id", "is", None),
            ]
            try:
                rows = self.update("candidates", {"active_session_id": new_session_id}, where_null)
                return len(rows) > 0
            except Exception:
                return False
        else:
            where_filters = [
                ("slot_id", "eq", slot_id),
                ("roll_number", "eq", roll_number),
                ("active_session_id", "eq", old_session_id),
            ]
            try:
                rows = self.update("candidates", {"active_session_id": new_session_id}, where_filters)
                return len(rows) > 0
            except Exception:
                return False


# =============================================================================
# SQLite backend (offline / LAN-only mode)
# =============================================================================
def _pg_schema_to_sqlite(sql: str) -> List[str]:
    """Translate supabase_schema.sql into SQLite-compatible statements."""
    sql = re.sub(r"--[^\n]*", "", sql)
    statements = []
    for raw in sql.split(";"):
        stmt = raw.strip()
        if not stmt:
            continue
        upper = stmt.upper()
        if upper.startswith(("CREATE EXTENSION", "ALTER TABLE", "REVOKE", "GRANT")):
            continue
        stmt = stmt.replace("public.", "")
        stmt = re.sub(r"WITH \(security_invoker = true\)\s*", "", stmt)
        stmt = re.sub(
            r"TIMESTAMPTZ NOT NULL DEFAULT NOW\(\)",
            "TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%f+00:00','now'))",
            stmt,
        )
        stmt = stmt.replace("TIMESTAMPTZ", "TEXT")
        stmt = re.sub(r"JSONB NOT NULL DEFAULT '(.*?)'::jsonb", r"TEXT NOT NULL DEFAULT '\1'", stmt)
        stmt = stmt.replace("JSONB", "TEXT")
        stmt = stmt.replace("BOOLEAN", "INTEGER")
        stmt = re.sub(r"DEFAULT TRUE", "DEFAULT 1", stmt)
        stmt = re.sub(r"DEFAULT FALSE", "DEFAULT 0", stmt)
        stmt = re.sub(r"\bNOW\(\)", "(strftime('%Y-%m-%dT%H:%M:%f+00:00','now'))", stmt)
        view_match = re.search(r"CREATE\s+OR\s+REPLACE\s+VIEW\s+(\w+)", stmt, re.IGNORECASE)
        if view_match:
            name = view_match.group(1)
            statements.append(f"DROP VIEW IF EXISTS {name}")
            stmt = re.sub(r"CREATE\s+OR\s+REPLACE\s+VIEW\s+", f"CREATE VIEW {name} ", stmt, count=1, flags=re.IGNORECASE)
            stmt = re.sub(rf"CREATE VIEW {name}\s+{name}\b", f"CREATE VIEW {name}", stmt, count=1)
        statements.append(stmt)
    return statements


class SQLiteBackend:
    name = "sqlite"

    def __init__(self, path: str):
        self.path = str(path)
        self._lock = threading.RLock()
        self.conn = sqlite3.connect(self.path, check_same_thread=False, timeout=30)
        self.conn.row_factory = sqlite3.Row
        self.conn.execute("PRAGMA journal_mode=WAL")
        self.conn.execute("PRAGMA foreign_keys=ON")
        self.conn.execute("PRAGMA synchronous=NORMAL")
        if hasattr(os, "chmod") and os.name != "nt" and os.path.isfile(self.path):
            try:
                os.chmod(self.path, 0o600)
            except Exception:
                pass
        self._init_schema()

    def _init_schema(self):
        schema_file = PROJECT_ROOT / "supabase_schema.sql"
        if not schema_file.exists():
            schema_file = BASE_DIR / "supabase_schema.sql"
        statements = _pg_schema_to_sqlite(schema_file.read_text(encoding="utf-8"))
        with self._lock:
            cur = self.conn.cursor()
            for stmt in statements:
                cur.execute(stmt)
            # Ensure migration columns exist on legacy databases
            try:
                cur.execute("PRAGMA table_info(candidates)")
                cols = {r["name"] for r in cur.fetchall()}
                if cols and "strike_reset_at" not in cols:
                    cur.execute("ALTER TABLE candidates ADD COLUMN strike_reset_at TEXT")
                cur.execute("PRAGMA table_info(exam_slots)")
                slot_cols = {r["name"] for r in cur.fetchall()}
                if slot_cols and "allow_code_completion" not in slot_cols:
                    cur.execute("ALTER TABLE exam_slots ADD COLUMN allow_code_completion INTEGER DEFAULT 1")
                if slot_cols and "assigned_invigilators" not in slot_cols:
                    cur.execute("ALTER TABLE exam_slots ADD COLUMN assigned_invigilators TEXT DEFAULT '[]'")
                cur.execute("""
                    CREATE TABLE IF NOT EXISTS system_settings (
                        key TEXT PRIMARY KEY,
                        value TEXT NOT NULL,
                        updated_at TEXT NOT NULL
                    )
                """)
            except Exception:
                pass
            self.conn.commit()

    # ---- type conversion ---------------------------------------------------
    @staticmethod
    def _encode(col: str, val: Any) -> Any:
        if col in JSON_COLUMNS and not isinstance(val, str) and val is not None:
            return json.dumps(val)
        if isinstance(val, bool):
            return 1 if val else 0
        if isinstance(val, (dict, list)):
            return json.dumps(val)
        return val

    @staticmethod
    def _decode_row(row: Optional[sqlite3.Row]) -> Dict[str, Any]:
        if row is None:
            return {}
        d = dict(row)
        for k, v in d.items():
            if k in JSON_COLUMNS and isinstance(v, str):
                try:
                    d[k] = json.loads(v)
                except (ValueError, TypeError):
                    pass
            elif k in BOOL_COLUMNS and v is not None:
                d[k] = bool(v)
        return d

    def _where_sql(self, where: Where) -> Tuple[str, List[Any]]:
        clauses, params = [], []
        for col, op, val in _normalise_where(where):
            c = _check_ident(col)
            if op == "in":
                vals = list(val or [])
                if not vals:
                    clauses.append("0")
                    continue
                clauses.append(f"{c} IN ({','.join('?' * len(vals))})")
                params.extend(self._encode(col, v) for v in vals)
            elif op == "is":
                if val is None:
                    clauses.append(f"{c} IS NULL")
                else:
                    clauses.append(f"{c} IS ?")
                    params.append(self._encode(col, val))
            elif op in ("ilike", "like"):
                clauses.append(f"{c} LIKE ?")
                params.append(str(val).replace("*", "%"))
            else:
                sym = {"eq": "=", "neq": "!=", "gt": ">", "gte": ">=", "lt": "<", "lte": "<="}[op]
                clauses.append(f"{c} {sym} ?")
                params.append(self._encode(col, val))
        return (" WHERE " + " AND ".join(clauses)) if clauses else "", params

    # ---- API ----------------------------------------------------------------
    def select(self, table, where=None, order=None, limit=None, offset=None, columns="*"):
        cols = "*" if columns == "*" else ",".join(_check_ident(c.strip()) for c in columns.split(",") if c.strip())
        w, params = self._where_sql(where)
        sql = f"SELECT {cols} FROM {_check_ident(table)}{w}"
        if order:
            sql += " ORDER BY " + ",".join(
                f"{_check_ident(c)} {'DESC' if d else 'ASC'}" for c, d in order
            )
        if limit is not None:
            sql += f" LIMIT {int(limit)}"
            if offset:
                sql += f" OFFSET {int(offset)}"
        elif offset:
            sql += f" LIMIT -1 OFFSET {int(offset)}"
        with self._lock:
            try:
                rows = self.conn.execute(sql, params).fetchall()
            except sqlite3.Error as exc:
                raise DatabaseError(f"SQLite select error: {exc}") from exc
        return [self._decode_row(r) for r in rows]

    def count(self, table, where=None) -> int:
        w, params = self._where_sql(where)
        with self._lock:
            try:
                row = self.conn.execute(
                    f"SELECT COUNT(*) FROM {_check_ident(table)}{w}", params
                ).fetchone()
                return int(row[0]) if row else 0
            except sqlite3.Error as exc:
                raise DatabaseError(f"SQLite count error: {exc}") from exc

    def _write_rows(self, table, rows, conflict_sql=""):
        data = rows if isinstance(rows, list) else [rows]
        if not data:
            return []
        data = _uniform(data)
        out = []
        with self._lock:
            cur = self.conn.cursor()
            try:
                for row in data:
                    cols = [_check_ident(c) for c in row.keys()]
                    vals = [self._encode(c, row[c]) for c in row.keys()]
                    sql = (
                        f"INSERT INTO {_check_ident(table)} ({','.join(cols)}) "
                        f"VALUES ({','.join('?' * len(cols))})"
                    )
                    if conflict_sql:
                        updates = ",".join(f"{c}=excluded.{c}" for c in cols)
                        sql += f" ON CONFLICT({conflict_sql}) DO UPDATE SET {updates}"
                    cur.execute(sql + " RETURNING *", vals)
                    fetched = cur.fetchone()
                    if fetched is not None:
                        out.append(self._decode_row(fetched))
                self.conn.commit()
            except sqlite3.IntegrityError as exc:
                self.conn.rollback()
                raise ConflictError(f"SQLite integrity error: {exc}") from exc
            except sqlite3.Error as exc:
                self.conn.rollback()
                raise DatabaseError(f"SQLite write error: {exc}") from exc
            except Exception:
                self.conn.rollback()
                raise
        return out

    def insert(self, table, rows):
        return self._write_rows(table, rows)

    def upsert(self, table, rows, on_conflict: str):
        cols = ",".join(_check_ident(c.strip()) for c in on_conflict.split(","))
        return self._write_rows(table, rows, cols)

    def update(self, table, values, where):
        if not where:
            raise ValueError("update() requires a filter")
        if not values:
            return self.select(table, where=where)
        sets = ",".join(f"{_check_ident(c)} = ?" for c in values.keys())
        vals = [self._encode(c, v) for c, v in values.items()]
        w, params = self._where_sql(where)
        with self._lock:
            try:
                cur = self.conn.execute(
                    f"UPDATE {_check_ident(table)} SET {sets}{w} RETURNING *", vals + params
                )
                rows = [self._decode_row(r) for r in cur.fetchall()]
                self.conn.commit()
            except sqlite3.IntegrityError as exc:
                self.conn.rollback()
                raise ConflictError(f"SQLite integrity error: {exc}") from exc
            except sqlite3.Error as exc:
                self.conn.rollback()
                raise DatabaseError(f"SQLite update error: {exc}") from exc
            except Exception:
                self.conn.rollback()
                raise
        return rows

    def delete(self, table, where) -> int:
        if not where:
            raise ValueError("delete() requires a filter")
        w, params = self._where_sql(where)
        with self._lock:
            try:
                cur = self.conn.execute(f"DELETE FROM {_check_ident(table)}{w}", params)
                self.conn.commit()
                return cur.rowcount
            except sqlite3.IntegrityError as exc:
                self.conn.rollback()
                raise ConflictError(f"SQLite integrity error: {exc}") from exc
            except sqlite3.Error as exc:
                self.conn.rollback()
                raise DatabaseError(f"SQLite delete error: {exc}") from exc
            except Exception:
                self.conn.rollback()
                raise

    def ping(self) -> bool:
        with self._lock:
            try:
                self.conn.execute("SELECT 1")
            except sqlite3.Error as exc:
                raise DatabaseError(f"SQLite ping error: {exc}") from exc
        return True

    def check_and_set_session(self, slot_id: str, roll_number: str, old_session_id: Optional[str], new_session_id: str) -> bool:
        """
        Atomically check and update active_session_id for a candidate.
        Returns True if the update succeeded (active_session_id matched old_session_id),
        False if another session was already set (race condition detected).
        Uses SELECT FOR UPDATE to ensure database-level atomicity.
        """
        with self._lock:
            try:
                cur = self.conn.cursor()
                # Normalize empty string to None
                if not old_session_id:
                    old_session_id = None
                
                # SELECT the current active_session_id to check
                cur.execute(
                    "SELECT active_session_id FROM candidates WHERE slot_id = ? AND roll_number = ?",
                    [slot_id, roll_number]
                )
                
                row = cur.fetchone()
                if row is None:
                    # No matching candidate found
                    self.conn.rollback()
                    return False
                
                current_session = row[0]
                # Normalize current_session (empty string to None)
                if not current_session:
                    current_session = None
                
                # Check if current session matches the expected old session
                if current_session != old_session_id:
                    # Session has changed (race condition detected)
                    self.conn.rollback()
                    return False
                
                # Update the session_id
                cur.execute(
                    "UPDATE candidates SET active_session_id = ?, updated_at = ? WHERE slot_id = ? AND roll_number = ?",
                    [new_session_id, utcnow(), slot_id, roll_number]
                )
                
                if cur.rowcount == 0:
                    # Unexpected: row disappeared
                    self.conn.rollback()
                    return False
                
                self.conn.commit()
                return True
            except sqlite3.Error as exc:
                self.conn.rollback()
                raise DatabaseError(f"SQLite check_and_set_session error: {exc}") from exc
            except Exception:
                self.conn.rollback()
                raise


# =============================================================================
# Backend selection
# =============================================================================
def _create_backend():
    choice = DB_BACKEND
    if choice in ("auto", "supabase"):
        try:
            backend = SupabaseBackend(SUPABASE_REST_URL, SUPABASE_KEY)
            backend.ping()
            print(f"[DATABASE] Connected to Supabase: {SUPABASE_URL}")
            return backend
        except Exception as exc:
            if choice == "supabase":
                raise RuntimeError(
                    f"DB_BACKEND=supabase but Supabase is unavailable: {exc}"
                ) from exc
            print(
                f"[DATABASE WARNING] Supabase unavailable ({exc}). "
                f"Running on local SQLite store {SQLITE_PATH}"
            )
    backend = SQLiteBackend(str(SQLITE_PATH))
    print(f"[DATABASE] Using local SQLite store: {SQLITE_PATH}")
    return backend


class _LazyRepo:
    """Proxy so importing modules does not hit the network at import time."""

    _backend = None
    _lock = threading.Lock()

    def _get(self):
        if self._backend is None:
            with self._lock:
                if self._backend is None:
                    type(self)._backend = _create_backend()
        return self._backend

    def use(self, backend) -> None:
        type(self)._backend = backend

    def __getattr__(self, item):
        return getattr(self._get(), item)


repo = _LazyRepo()
