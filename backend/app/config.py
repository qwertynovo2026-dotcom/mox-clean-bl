"""Application configuration loaded strictly from environment variables."""

from dataclasses import dataclass
import os
from pathlib import Path


def _parse_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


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


def load_settings() -> Settings:
    """Read runtime settings from environment variables with safe defaults."""
    default_db = str(Path(__file__).resolve().parent.parent / "data" / "clean_bl.db")
    origins_raw = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000")
    origins = [item.strip() for item in origins_raw.split(",") if item.strip()]

    return Settings(
        app_env=os.getenv("APP_ENV", "development"),
        db_path=os.getenv("DB_PATH", default_db),
        allowed_origins=origins,
        llm_provider=os.getenv("LLM_PROVIDER", "openai_compatible"),
        llm_base_url=os.getenv("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/"),
        llm_api_key=os.getenv("LLM_API_KEY", "").strip(),
        llm_model=os.getenv("LLM_MODEL", "gpt-4o-mini"),
        daily_budget_usd=float(os.getenv("DAILY_BUDGET_USD", "1.00")),
        daily_max_calls=int(os.getenv("DAILY_MAX_CALLS", "60")),
        confidence_threshold=float(os.getenv("CONFIDENCE_THRESHOLD", "0.95")),
        kill_switch=_parse_bool(os.getenv("KILL_SWITCH"), default=False),
        ip_hourly_limit=int(os.getenv("IP_HOURLY_LIMIT", "20")),
    )
