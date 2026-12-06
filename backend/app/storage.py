"""SQLite persistence layer for Budget Guard logs and anonymous inspection telemetry."""

from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
import sqlite3
from typing import Any, Iterator


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def utc_today_str() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


class Storage:
    """Thread-safe lightweight SQLite wrapper with WAL, safe migration, and atomic reservation."""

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
        except Exception:
            conn.rollback()
            raise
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

                CREATE TABLE IF NOT EXISTS telemetry_rate_limits (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    created_at TEXT NOT NULL,
                    ip_hash TEXT NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_telemetry_rl_ip ON telemetry_rate_limits(ip_hash, created_at);
                """
            )
            # Deduplicate any legacy bl_issued duplicates from d88be8f before creating unique index.
            conn.execute(
                """
                DELETE FROM telemetry_events
                WHERE event_type = 'bl_issued'
                  AND id NOT IN (
                    SELECT MIN(id)
                    FROM telemetry_events
                    WHERE event_type = 'bl_issued'
                    GROUP BY session_id
                  );
                """
            )
            conn.execute(
                """
                CREATE UNIQUE INDEX IF NOT EXISTS idx_telemetry_bl_unique
                    ON telemetry_events(session_id)
                    WHERE event_type = 'bl_issued';
                """
            )

    def _query_daily_usage(self, conn: sqlite3.Connection, day_utc: str) -> dict[str, float | int]:
        row = conn.execute(
            """
            SELECT
                COUNT(*) AS calls_today,
                COALESCE(SUM(input_tokens + output_tokens), 0) AS tokens_today,
                COALESCE(SUM(cost_usd), 0.0) AS cost_today_usd
            FROM llm_calls
            WHERE day_utc = ?
            """,
            (day_utc,),
        ).fetchone()
        return {
            "calls_today": int(row["calls_today"]),
            "tokens_today": int(row["tokens_today"]),
            "cost_today_usd": round(float(row["cost_today_usd"]), 6),
        }

    def get_daily_usage(self, day_utc: str | None = None) -> dict[str, float | int]:
        day = day_utc or utc_today_str()
        with self._connect() as conn:
            return self._query_daily_usage(conn, day)

    def reserve_llm_call(
        self,
        *,
        ip_hash: str,
        since_iso: str,
        ip_hourly_limit: int,
        daily_max_calls: int,
        daily_budget_usd: float,
        kill_switch: bool,
        model: str,
        mode: str,
        reserve_input_tokens: int,
        reserve_output_tokens: int,
        reserve_cost_usd: float,
    ) -> tuple[str, int | None, dict[str, float | int]]:
        """
        Atomically check IP rate limit + Budget Guard and reserve a slot in llm_calls
        using BEGIN IMMEDIATE so concurrent requests cannot overspend limits.
        """
        day = utc_today_str()
        conn = sqlite3.connect(self.db_path, timeout=10.0, isolation_level=None)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA busy_timeout = 5000;")
        try:
            conn.execute("BEGIN IMMEDIATE;")
            usage = self._query_daily_usage(conn, day)

            recent_row = conn.execute(
                """
                SELECT COUNT(*) AS cnt
                FROM llm_calls
                WHERE ip_hash = ? AND created_at >= ?
                """,
                (ip_hash, since_iso),
            ).fetchone()
            recent_calls = int(recent_row["cnt"])

            if recent_calls >= ip_hourly_limit:
                conn.execute("ROLLBACK;")
                return "rate_limited", None, usage

            if kill_switch:
                conn.execute("ROLLBACK;")
                return "demurrage", None, usage

            calls_today = int(usage["calls_today"])
            cost_today = float(usage["cost_today_usd"])
            if (
                calls_today >= daily_max_calls
                or cost_today >= daily_budget_usd
                or (cost_today + reserve_cost_usd) > daily_budget_usd
            ):
                conn.execute("ROLLBACK;")
                return "demurrage", None, usage

            cur = conn.execute(
                """
                INSERT INTO llm_calls (
                    created_at, day_utc, ip_hash, model, mode,
                    input_tokens, output_tokens, cost_usd, confidence, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    utc_now_iso(),
                    day,
                    ip_hash,
                    model,
                    mode,
                    reserve_input_tokens,
                    reserve_output_tokens,
                    round(reserve_cost_usd, 6),
                    0.0,
                    "reserved",
                ),
            )
            row_id = int(cur.lastrowid)
            usage_after = self._query_daily_usage(conn, day)
            conn.execute("COMMIT;")
            return "allowed", row_id, usage_after
        except Exception:
            try:
                conn.execute("ROLLBACK;")
            except sqlite3.Error:
                pass
            raise
        finally:
            conn.close()

    def finalize_llm_call(
        self,
        row_id: int,
        *,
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
                UPDATE llm_calls
                SET model = ?, mode = ?, input_tokens = ?, output_tokens = ?,
                    cost_usd = ?, confidence = ?, status = ?
                WHERE id = ?
                """,
                (
                    model,
                    mode,
                    input_tokens,
                    output_tokens,
                    round(cost_usd, 6),
                    confidence,
                    status,
                    row_id,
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
        ip_hash: str | None = None,
        telemetry_hourly_limit: int = 120,
    ) -> tuple[str, dict[str, Any]]:
        one_hour_ago = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
        conn = sqlite3.connect(self.db_path, timeout=10.0, isolation_level=None)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA busy_timeout = 5000;")
        try:
            conn.execute("BEGIN IMMEDIATE;")
            if ip_hash:
                conn.execute(
                    "DELETE FROM telemetry_rate_limits WHERE created_at < ?",
                    (one_hour_ago,),
                )
                cnt_row = conn.execute(
                    """
                    SELECT COUNT(*) AS cnt
                    FROM telemetry_rate_limits
                    WHERE ip_hash = ? AND created_at >= ?
                    """,
                    (ip_hash, one_hour_ago),
                ).fetchone()
                if int(cnt_row["cnt"]) >= telemetry_hourly_limit:
                    conn.execute("ROLLBACK;")
                    return "rate_limited", {}

                conn.execute(
                    """
                    INSERT INTO telemetry_rate_limits (created_at, ip_hash)
                    VALUES (?, ?)
                    """,
                    (utc_now_iso(), ip_hash),
                )

            if event_type == "bl_issued":
                cur = conn.execute(
                    """
                    INSERT OR IGNORE INTO telemetry_events (
                        created_at, session_id, event_type, clause_id, score, max_score, verdict
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (utc_now_iso(), session_id, event_type, clause_id, score, max_score, verdict),
                )
                row = conn.execute(
                    """
                    SELECT verdict, created_at
                    FROM telemetry_events
                    WHERE session_id = ? AND event_type = 'bl_issued'
                    LIMIT 1
                    """,
                    (session_id,),
                ).fetchone()
                conn.execute("COMMIT;")
                return "ok", {
                    "already_issued": cur.rowcount == 0,
                    "verdict": str(row["verdict"]) if row else verdict,
                    "created_at": str(row["created_at"]) if row else utc_now_iso(),
                }

            conn.execute(
                """
                INSERT INTO telemetry_events (
                    created_at, session_id, event_type, clause_id, score, max_score, verdict
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (utc_now_iso(), session_id, event_type, clause_id, score, max_score, verdict),
            )
            conn.execute("COMMIT;")
            return "ok", {"already_issued": False}
        except Exception:
            try:
                conn.execute("ROLLBACK;")
            except sqlite3.Error:
                pass
            raise
        finally:
            conn.close()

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
