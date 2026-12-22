import json
import sqlite3
from datetime import datetime, timedelta
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "marketsense.db"


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS api_cache (
                cache_key TEXT PRIMARY KEY,
                payload   TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def get_cache(key: str, max_age_minutes: int = 30) -> dict | list | None:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT payload, updated_at FROM api_cache WHERE cache_key = ?",
            (key,),
        ).fetchone()
    if not row:
        return None
    updated = datetime.fromisoformat(row["updated_at"])
    if datetime.utcnow() - updated > timedelta(minutes=max_age_minutes):
        return None
    return json.loads(row["payload"])


def set_cache(key: str, data: dict | list) -> None:
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO api_cache (cache_key, payload, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(cache_key) DO UPDATE SET
                payload = excluded.payload,
                updated_at = excluded.updated_at
            """,
            (key, json.dumps(data), datetime.utcnow().isoformat()),
        )
        conn.commit()