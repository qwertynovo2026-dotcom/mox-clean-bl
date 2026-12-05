"""Verified fact base about the candidate. Strict RAG-lite source of truth."""

from dataclasses import dataclass


@dataclass(frozen=True)
class FactEntry:
    id: str
    keywords: tuple[str, ...]
    title: str
    fact: str


CANDIDATE_FACTS: tuple[FactEntry, ...] = (
    FactEntry(
        id="F1_EXPERIENCE_HONESTY",
        keywords=(
            "опыт", "найм", "стаж", "джун", "junior", "middle", "мидл",
            "коммерческ", "работал", "программист", "логистик",
        ),
        title="Честный статус опыта и перехода из логистики",
        fact=(
            "За плечами Геннадия большой практический опыт в портовой/мультимодальной логистике и B2B-продажах "
            "(Новороссийск). Формального стажа по найму на должности программиста в IT-компании нет. "
            "Практический технический опыт получен при создании и запуске собственного "
            "B2B-проекта AI-автоматизации и инженерных инструментов."
        ),
    ),
    FactEntry(
        id="F2_PROD_ARCHITECTURE",
        keywords=(
            "прод", "production", "vps", "docker", "nginx", "n8n",
            "postgres", "postgresql", "сервер", "проект", "деплой", "ssl", "база",
        ),
        title="Обезличенный продакшн-опыт на собственном VPS",
        fact=(
            "Собственный B2B-проект развёрнут на VPS (Ubuntu 24.04) в Docker Compose за Nginx с HTTPS (Let's Encrypt). "
            "В системе работают 4 оркестрируемых агента (закупка, КП, коммуникации, CRM), "
            "PostgreSQL, React 19 + TypeScript Web UI и Telegram-бот."
        ),
    ),
    FactEntry(
        id="F3_AI_CONTROL",
        keywords=(
            "ai", "ии", "llm", "claude", "cursor", "агент", "вайб", "код",
            "баг", "галлюцин", "ошибк", "проверк", "безопасн", "ключ", "секрет",
            "guardrail", "бюджет", "лимит", "hmac", "вебхук", "webhook",
        ),
        title="Системный контроль AI, безопасность и проверки",
        fact=(
            "В репозиториях внедрены единые правила .agent/AGENTS.md и ADR-документация: "
            "запрет на прямые вызовы LLM в обход шлюза, обязательная HMAC-подпись "
            "вебхуков, параметризованный SQL, секреты только в .env, Budget Guard с kill switch в БД, "
            "порог уверенности 95% / Human-in-the-Loop и CI/smoke-тесты перед деплоем."
        ),
    ),
    FactEntry(
        id="F4_BUSINESS_B2B",
        keywords=(
            "бизнес", "клиент", "продаж", "руковод", "команд", "коммуник",
            "тз", "бриф", "маржа", "затрат", "себестоим", "английск", "b2",
        ),
        title="B2B-практика и работа в команде",
        fact=(
            "В B2B-логистической практике (2024–2025) за счёт оптимизации маршрутов и пула "
            "перевозчиков снизил логистические затраты компании на 25% и себестоимость на 15%. "
            "В переходе в IT нацелен именно на руки и практику (AI-автоматизация, API, боты), без "
            "амбиций «управлять вместо исполнения». Английский — B2 (деловая переписка)."
        ),
    ),
    FactEntry(
        id="F5_STACK_AND_FORMAT",
        keywords=(
            "стек", "python", "fastapi", "typescript", "react", "api", "json", "git",
            "telegram", "бот", "парсинг", "удален", "удалён", "график", "full",
            "фулл", "новороссийск", "мск", "время",
        ),
        title="Стек, локация и формат работы",
        fact=(
            "Практический стек: Python (FastAPI, скрипты, парсинг, pytest), TypeScript / React 19 / Vite, "
            "SQL (PostgreSQL / SQLite), REST API, webhooks, Telegram Bot API, n8n, Docker Compose, Git, "
            "AI coding tools (Claude Code, Cursor, Antigravity). Локация: Новороссийск (часовой пояс МСК), "
            "ищет 100% удалённую работу на full-time."
        ),
    ),
)

VALID_FACT_IDS: frozenset[str] = frozenset(entry.id for entry in CANDIDATE_FACTS)
FACTS_BY_ID: dict[str, FactEntry] = {entry.id: entry for entry in CANDIDATE_FACTS}


def build_facts_prompt_block() -> str:
    """Format verified facts into a strict system prompt block."""
    lines = [f"- [{item.id}] {item.title}: {item.fact}" for item in CANDIDATE_FACTS]
    return "\n".join(lines)


def match_facts_deterministically(question: str) -> tuple[str, float, list[str]]:
    """
    Deterministic RAG-lite matcher used when LLM API key is absent or unavailable.
    Never invents facts outside CANDIDATE_FACTS; requires >= 2 distinct keyword hits to clear >= 0.95.
    """
    q = question.lower().strip()
    scored: list[tuple[int, FactEntry]] = []
    matched_keywords: set[str] = set()
    for entry in CANDIDATE_FACTS:
        entry_hits = [kw for kw in entry.keywords if kw in q]
        if entry_hits:
            scored.append((len(entry_hits), entry))
            matched_keywords.update(entry_hits)

    scored.sort(key=lambda pair: pair[0], reverse=True)

    if not scored:
        return (
            "Этот вопрос выходит за пределы зафиксированной базы фактов в коносаменте. "
            "Чтобы не додумывать, переношу пункт в повестку созвона.",
            0.42,
            [],
        )

    top_hits, top_entry = scored[0]
    matched_ids = [entry.id for _, entry in scored[:2]]
    if top_hits >= 2 or len(matched_keywords) >= 2:
        combined = " ".join(entry.fact for _, entry in scored[:2])
        return combined, 0.96, matched_ids

    # Single keyword match -> below 95% threshold to trigger Human-in-the-Loop
    return (
        f"Частичное совпадение с темой «{top_entry.title}», но для точного ответа без домыслов "
        "уверенность ниже порога 95%. Выношу пункт на созвон.",
        0.78,
        matched_ids,
    )
