"""SQLite persistence layer for Budget Guard logs and anonymous inspection telemetry."""

from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
import sqlite3
from typing import Iterator


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def utc_today_str() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


class Storage:
    """Thread-safe lightweight SQLite wrapper."""

    def __init__(self, db_path: str) -> None:
        self.db_path = db_path
        Path(db_path).parent.mkdir(parents=True, exist_ok=True)
        self.init_db()

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        conn = sqlite3.connect(self.db_path, timeout=10.0)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA busy_timeout = 5000;")
        try:
            yield conn
            conn.commit()
        finally:
            conn.close()

    def init_db(self) -> None:
        with self._connect() as conn:
            conn.execute("PRAGMA journal_mode = WAL;")
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS llm_calls (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    created_at TEXT NOT NULL,
                    day_utc TEXT NOT NULL,
                    ip_hash TEXT NOT NULL,
                    model TEXT NOT NULL,
                    mode TEXT NOT NULL,
                    input_tokens INTEGER NOT NULL,
                    output_tokens INTEGER NOT NULL,
                    cost_usd REAL NOT NULL,
                    confidence REAL NOT NULL,
                    status TEXT NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_llm_calls_day ON llm_calls(day_utc);
                CREATE INDEX IF NOT EXISTS idx_llm_calls_ip_created ON llm_calls(ip_hash, created_at);

                CREATE TABLE IF NOT EXISTS telemetry_events (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    created_at TEXT NOT NULL,
                    session_id TEXT NOT NULL,
                    event_type TEXT NOT NULL,
                    clause_id TEXT,
                    score INTEGER,
                    max_score INTEGER,
                    verdict TEXT
                );

                CREATE INDEX IF NOT EXISTS idx_telemetry_type ON telemetry_events(event_type);
                """
            )

    def get_daily_usage(self, day_utc: str | None = None) -> dict[str, float | int]:
        day = day_utc or utc_today_str()
        with self._connect() as conn:
            row = conn.execute(
                """
                SELECT
                    COUNT(*) AS calls_today,
                    COALESCE(SUM(input_tokens + output_tokens), 0) AS tokens_today,
                    COALESCE(SUM(cost_usd), 0.0) AS cost_today_usd
                FROM llm_calls
                WHERE day_utc = ?
                """,
                (day,),
            ).fetchone()
        return {
            "calls_today": int(row["calls_today"]),
            "tokens_today": int(row["tokens_today"]),
            "cost_today_usd": round(float(row["cost_today_usd"]), 6),
        }

    def count_recent_ip_calls(self, ip_hash: str, since_iso: str) -> int:
        with self._connect() as conn:
            row = conn.execute(
                """
                SELECT COUNT(*) AS cnt
                FROM llm_calls
                WHERE ip_hash = ? AND created_at >= ?
                """,
                (ip_hash, since_iso),
            ).fetchone()
        return int(row["cnt"])

    def log_llm_call(
        self,
        *,
        ip_hash: str,
        model: str,
        mode: str,
        input_tokens: int,
        output_tokens: int,
        cost_usd: float,
        confidence: float,
        status: str,
    ) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO llm_calls (
                    created_at, day_utc, ip_hash, model, mode,
                    input_tokens, output_tokens, cost_usd, confidence, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    utc_now_iso(),
                    utc_today_str(),
                    ip_hash,
                    model,
                    mode,
                    input_tokens,
                    output_tokens,
                    round(cost_usd, 6),
                    confidence,
                    status,
                ),
            )

    def record_event(
        self,
        *,
        session_id: str,
        event_type: str,
        clause_id: str | None = None,
        score: int | None = None,
        max_score: int | None = None,
        verdict: str | None = None,
    ) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO telemetry_events (
                    created_at, session_id, event_type, clause_id, score, max_score, verdict
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (utc_now_iso(), session_id, event_type, clause_id, score, max_score, verdict),
            )

    def get_stats(self) -> dict:
        with self._connect() as conn:
            clause_rows = conn.execute(
                """
                SELECT clause_id, COUNT(*) AS cnt
                FROM telemetry_events
                WHERE event_type = 'clause_inspected' AND clause_id IS NOT NULL
                GROUP BY clause_id
                ORDER BY cnt DESC
                """
            ).fetchall()

            defect_row = conn.execute(
                """
                SELECT
                    COUNT(*) AS games_completed,
                    COALESCE(AVG(CAST(score AS REAL)), 0.0) AS avg_score
                FROM telemetry_events
                WHERE event_type = 'defects_completed' AND score IS NOT NULL
                """
            ).fetchone()

            verdict_rows = conn.execute(
                """
                SELECT verdict, COUNT(*) AS cnt
                FROM telemetry_events
                WHERE event_type = 'bl_issued' AND verdict IS NOT NULL
                GROUP BY verdict
                """
            ).fetchall()

            custom_row = conn.execute(
                """
                SELECT
                    COUNT(*) AS total_custom,
                    SUM(CASE WHEN status = 'needs_call' THEN 1 ELSE 0 END) AS escalated_to_call
                FROM llm_calls
                """
            ).fetchone()

        clause_counts = {row["clause_id"]: int(row["cnt"]) for row in clause_rows}
        top_clause = clause_rows[0]["clause_id"] if clause_rows else None
        verdicts = {row["verdict"]: int(row["cnt"]) for row in verdict_rows}

        return {
            "total_inspections": sum(verdicts.values()),
            "top_clause": top_clause,
            "clause_counts": clause_counts,
            "defects_games_completed": int(defect_row["games_completed"]),
            "defects_avg_score": round(float(defect_row["avg_score"]), 2),
            "custom_queries_total": int(custom_row["total_custom"] or 0),
            "custom_escalated_to_call": int(custom_row["escalated_to_call"] or 0),
            "verdicts": verdicts,
        }
