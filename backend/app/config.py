"""Application configuration loaded strictly from environment variables."""

from dataclasses import dataclass
import math
import os
from pathlib import Path


def parse_strict_bool(value: str | None, *, default: bool = False, name: str = "FLAG") -> bool:
    if value is None or not value.strip():
        return default
    normalized = value.strip().lower()
    if normalized in {"1", "true", "yes", "on"}:
        return True
    if normalized in {"0", "false", "no", "off"}:
        return False
    raise ValueError(f"Invalid boolean value for {name}: {value!r}")


def parse_confidence_threshold(value: str | None, *, default: float = 0.95) -> float:
    raw = float(value) if value is not None and value.strip() else default
    if not math.isfinite(raw) or raw < 0.95 or raw > 1.0:
        raise ValueError(f"CONFIDENCE_THRESHOLD must be within [0.95, 1.0], got {raw!r}")
    return raw


@dataclass(frozen=True)
class Settings:
    app_env: str
    db_path: str
    allowed_origins: list[str]
    llm_provider: str
    llm_base_url: str
    llm_api_key: str
    llm_model: str
    daily_budget_usd: float
    daily_max_calls: int
    confidence_threshold: float
    kill_switch: bool
    ip_hourly_limit: int
    telemetry_hourly_limit: int = 120
    admin_log_token: str = ""


def load_settings() -> Settings:
    """Read runtime settings from environment variables with strict validation."""
    default_db = str(Path(__file__).resolve().parent.parent / "data" / "clean_bl.db")
    origins_raw = os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://localhost:8080",
    )
    origins = [item.strip() for item in origins_raw.split(",") if item.strip()]

    daily_budget_usd = float(os.getenv("DAILY_BUDGET_USD", "1.00"))
    if not math.isfinite(daily_budget_usd) or daily_budget_usd <= 0:
        raise ValueError(f"DAILY_BUDGET_USD must be positive, got {daily_budget_usd!r}")

    daily_max_calls = int(os.getenv("DAILY_MAX_CALLS", "60"))
    if daily_max_calls < 1:
        raise ValueError(f"DAILY_MAX_CALLS must be >= 1, got {daily_max_calls!r}")

    ip_hourly_limit = int(os.getenv("IP_HOURLY_LIMIT", "20"))
    if ip_hourly_limit < 1:
        raise ValueError(f"IP_HOURLY_LIMIT must be >= 1, got {ip_hourly_limit!r}")

    telemetry_hourly_limit = int(os.getenv("TELEMETRY_HOURLY_LIMIT", "120"))
    if telemetry_hourly_limit < 1:
        raise ValueError(f"TELEMETRY_HOURLY_LIMIT must be >= 1, got {telemetry_hourly_limit!r}")

    return Settings(
        app_env=os.getenv("APP_ENV", "development"),
        db_path=os.getenv("DB_PATH", default_db),
        allowed_origins=origins,
        llm_provider=os.getenv("LLM_PROVIDER", "openai_compatible"),
        llm_base_url=os.getenv("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/"),
        llm_api_key=os.getenv("LLM_API_KEY", "").strip(),
        llm_model=os.getenv("LLM_MODEL", "gpt-4o-mini").strip(),
        daily_budget_usd=daily_budget_usd,
        daily_max_calls=daily_max_calls,
        confidence_threshold=parse_confidence_threshold(os.getenv("CONFIDENCE_THRESHOLD")),
        kill_switch=parse_strict_bool(os.getenv("KILL_SWITCH"), default=False, name="KILL_SWITCH"),
        ip_hourly_limit=ip_hourly_limit,
        telemetry_hourly_limit=telemetry_hourly_limit,
        admin_log_token=os.getenv("ADMIN_LOG_TOKEN", "").strip(),
    )
