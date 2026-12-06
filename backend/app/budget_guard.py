"""Budget Guard and token/cost accounting with strict known-model tariffs and UTF-8 upper bounds."""

from dataclasses import dataclass
import math
import re

from app.config import Settings
from app.storage import Storage

CYRILLIC_RE = re.compile(r"[а-яА-ЯёЁ]")

# USD per 1M tokens: (input_usd_per_1m, output_usd_per_1m)
MODEL_PRICING: dict[str, tuple[float, float]] = {
    "gpt-4o-mini": (0.15, 0.60),
    "gemini-2.0-flash": (0.075, 0.30),
    "gemini-2.5-flash": (0.15, 0.60),
    "deepseek-chat": (0.14, 0.28),
    "deepseek-v4.1-flash": (0.30, 1.20),
    "ds/deepseek-v4.1-flash": (0.30, 1.20),
    "claude-3-5-haiku": (0.80, 4.00),
    "local-facts-guard": (0.0, 0.0),
}

PAID_MODEL_PRICING: dict[str, tuple[float, float]] = {
    k: v for k, v in MODEL_PRICING.items() if k != "local-facts-guard"
}


def is_known_paid_model(model: str) -> bool:
    return model in PAID_MODEL_PRICING


def _ceil_usd_6(amount: float) -> float:
    """Round USD upward to 6 decimal places so limits never under-count."""
    if amount <= 0.0:
        return 0.0
    return math.ceil(amount * 1_000_000 - 1e-12) / 1_000_000


def estimate_tokens(text: str) -> int:
    """Estimate tokens for local fallback reporting."""
    if not text:
        return 0
    cyr_count = len(CYRILLIC_RE.findall(text))
    other_count = max(0, len(text) - cyr_count)
    tokens = int(round((cyr_count / 2.0) + (other_count / 4.0)))
    return max(1, tokens)


def estimate_upper_bound_input_tokens(system_prompt: str, question: str) -> int:
    """
    Mathematically airtight upper bound for BPE prompt tokens:
    byte-level BPE produces at most 1 token per UTF-8 byte, plus 128 JSON/role overhead tokens.
    """
    prompt_bytes = len(system_prompt.encode("utf-8")) + len(question.encode("utf-8"))
    return max(1, prompt_bytes + 128)


def estimate_cost_usd(model: str, input_tokens: int, output_tokens: int) -> float:
    """Calculate call cost in USD strictly from known model pricing table, rounded up."""
    if model not in MODEL_PRICING:
        raise ValueError(f"Unknown model pricing for {model!r}")
    in_price, out_price = MODEL_PRICING[model]
    raw_cost = (input_tokens / 1_000_000) * in_price + (output_tokens / 1_000_000) * out_price
    return _ceil_usd_6(raw_cost)


def estimate_reserve_cost_usd(model: str, input_tokens: int, max_output_tokens: int = 350) -> float:
    """Conservative ceiling cost reserved before calling an external LLM."""
    return estimate_cost_usd(model, input_tokens, max_output_tokens)


@dataclass(frozen=True)
class BudgetSnapshot:
    allowed: bool
    kill_switch: bool
    demurrage_active: bool
    reason: str
    calls_today: int
    daily_max_calls: int
    tokens_today: int
    cost_today_usd: float
    daily_budget_usd: float

    def to_dict(self) -> dict:
        return {
            "allowed": self.allowed,
            "kill_switch": self.kill_switch,
            "demurrage_active": self.demurrage_active,
            "reason": self.reason,
            "calls_today": self.calls_today,
            "daily_max_calls": self.daily_max_calls,
            "tokens_today": self.tokens_today,
            "cost_today_usd": self.cost_today_usd,
            "daily_budget_usd": self.daily_budget_usd,
        }


def evaluate_budget_snapshot(
    settings: Settings,
    *,
    calls_today: int,
    tokens_today: int,
    cost_today: float,
    pending_cost_usd: float = 0.0,
) -> BudgetSnapshot:
    """Evaluate Budget Guard gates against current usage and optional reservation cost."""
    if settings.kill_switch:
        return BudgetSnapshot(
            allowed=False,
            kill_switch=True,
            demurrage_active=True,
            reason="Kill Switch активирован администратором (KILL_SWITCH=true).",
            calls_today=calls_today,
            daily_max_calls=settings.daily_max_calls,
            tokens_today=tokens_today,
            cost_today_usd=cost_today,
            daily_budget_usd=settings.daily_budget_usd,
        )

    if calls_today >= settings.daily_max_calls:
        return BudgetSnapshot(
            allowed=False,
            kill_switch=False,
            demurrage_active=True,
            reason=f"Достигнут дневной лимит запросов ({calls_today}/{settings.daily_max_calls}).",
            calls_today=calls_today,
            daily_max_calls=settings.daily_max_calls,
            tokens_today=tokens_today,
            cost_today_usd=cost_today,
            daily_budget_usd=settings.daily_budget_usd,
        )

    if cost_today >= settings.daily_budget_usd:
        return BudgetSnapshot(
            allowed=False,
            kill_switch=False,
            demurrage_active=True,
            reason=f"Исчерпан дневной бюджет токенов (${cost_today:.4f} / ${settings.daily_budget_usd:.2f}).",
            calls_today=calls_today,
            daily_max_calls=settings.daily_max_calls,
            tokens_today=tokens_today,
            cost_today_usd=cost_today,
            daily_budget_usd=settings.daily_budget_usd,
        )

    if (cost_today + pending_cost_usd) > settings.daily_budget_usd:
        return BudgetSnapshot(
            allowed=False,
            kill_switch=False,
            demurrage_active=True,
            reason=(
                f"Остатка дневного бюджета недостаточно для резерва запроса "
                f"(${cost_today:.4f} + ${pending_cost_usd:.4f} > ${settings.daily_budget_usd:.2f})."
            ),
            calls_today=calls_today,
            daily_max_calls=settings.daily_max_calls,
            tokens_today=tokens_today,
            cost_today_usd=cost_today,
            daily_budget_usd=settings.daily_budget_usd,
        )

    return BudgetSnapshot(
        allowed=True,
        kill_switch=False,
        demurrage_active=False,
        reason="Фрахт в пределах лимита",
        calls_today=calls_today,
        daily_max_calls=settings.daily_max_calls,
        tokens_today=tokens_today,
        cost_today_usd=cost_today,
        daily_budget_usd=settings.daily_budget_usd,
    )


def check_budget(settings: Settings, storage: Storage) -> BudgetSnapshot:
    """Verify whether Budget Guard permits another server AI call today."""
    usage = storage.get_daily_usage()
    return evaluate_budget_snapshot(
        settings,
        calls_today=int(usage["calls_today"]),
        tokens_today=int(usage["tokens_today"]),
        cost_today=float(usage["cost_today_usd"]),
    )
