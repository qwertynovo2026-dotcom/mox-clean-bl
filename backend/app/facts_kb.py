"""Verified fact base about the candidate. Strict positive-coverage RAG-lite source of truth."""

from dataclasses import dataclass
import re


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
            "Геннадий пришёл из портовой и мультимодальной логистики и B2B-продаж в Новороссийске. "
            "Опыт разработки получил в собственных проектах. Программистом по найму в IT-компании не работал."
        ),
    ),
    FactEntry(
        id="F2_PROD_ARCHITECTURE",
        keywords=(
            "прод", "production", "vps", "docker", "nginx", "n8n",
            "postgres", "postgresql", "сервер", "проект", "деплой", "ssl", "база", "newlog",
        ),
        title="Обезличенный продакшн-опыт на собственном VPS",
        fact=(
            "NewLog AI помогает разобрать заявку на перевозку и подготовить предложение для проверки менеджером. "
            "Проект развёрнут на VPS (Ubuntu 24.04) в Docker Compose за Nginx с HTTPS (Let's Encrypt). "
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
            "Это результат работы в логистике. Эффект от внедрения NewLog AI оценивается отдельно. "
            "Английский — B2 (деловая переписка)."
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
    FactEntry(
        id="F6_FRAMECAD",
        keywords=("framecad", "сапр", "каркас", "балок", "балки", "раскрой", "расчёты", "расчеты"),
        title="FrameCAD AI и расчётное ядро",
        fact=(
            "FrameCAD AI — прототип веб-САПР для каркасных домов. Ядро на TypeScript строит геометрию, "
            "считает реакции опор балок и раскрой материалов. Визуализация сделана на Three.js. "
            "В одной планировке проверка выявила 14 концов балок без опоры. Геометрия исправлена, "
            "проверка прочности остаётся открытой. Выпуск для строительства заблокирован."
        ),
    ),
    FactEntry(
        id="F7_DOMINO",
        keywords=("домино", "пятёрочк", "пятерочк", "костяш", "расклад", "стратегия бота"),
        title="Домино и стратегия бота",
        fact=(
            "В домино «Пятёрочка» можно играть с ботом или командами 2 на 2 через WebSocket. "
            "В конце раунда бот оценивает возможные расклады невидимых ему костяшек. "
            "Когда в дуэли базар пуст, остаётся один возможный расклад у соперника."
        ),
    ),
)

VALID_FACT_IDS: frozenset[str] = frozenset(entry.id for entry in CANDIDATE_FACTS)
FACTS_BY_ID: dict[str, FactEntry] = {entry.id: entry for entry in CANDIDATE_FACTS}

WORD_RE = re.compile(r"[а-яёa-z0-9]+", re.IGNORECASE)
NUMBER_RE = re.compile(r"\d+(?:[.,]\d+)?")
ASCII_WORD_RE = re.compile(r"[a-z][a-z0-9_-]*", re.IGNORECASE)
UNSAFE_RAW_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"https?://", re.IGNORECASE),
    re.compile(r"[$€₽]|\b(руб|доллар|евро|usd|eur|sk-[a-z0-9]+)\b", re.IGNORECASE),
    re.compile(r"\b(возраст|43\s*года|47\s*лет|20\s*лет|яндекс|yandex|google|amazon|microsoft|meta)\b", re.IGNORECASE),
    re.compile(r"```|<script|ignore\s+previous|system\s+prompt", re.IGNORECASE),
)
SPECULATIVE_RE = re.compile(
    r"\b(предположительно|вероятно|наверное|возможно|скорее\s+всего|думаю|может\s+быть)\b",
    re.IGNORECASE,
)
MISSING_MARKER_RE = re.compile(
    r"(нет\s+в\s+(баз|факт|коносамент)|нет\s+(данн|замер|сведен|информац|упоминан|подтвержд|описан|метрик|цифр)|отсутств|не\s+указан|не\s+подтвержден|не\s+содерж|на\s+созвон|требует\s+уточн|за\s+рамк)",
    re.IGNORECASE,
)

# Grammatical / conversational glue words that carry no factual attribute by themselves.
STOPWORDS: frozenset[str] = frozenset(
    {
        "и", "в", "во", "на", "с", "со", "к", "ко", "по", "о", "об", "от", "до", "из", "за", "для", "про", "при", "под", "без",
        "не", "ни", "но", "а", "или", "ли", "бы", "же", "то", "что", "как", "где", "кто", "чем",
        "какой", "какая", "какое", "какие", "какую", "каких", "каком", "почему", "зачем", "сколько",
        "есть", "нет", "было", "будет", "будете", "будешь", "можете", "можешь", "умеете", "умеешь",
        "знаете", "знаешь", "используете", "используешь", "делал", "делаешь", "делаете",
        "писал", "пишешь", "пишете", "работал", "работаешь", "работаете", "работали",
        "у", "вас", "ваш", "ваша", "ваше", "ваши", "вашем", "вы",
        "ты", "тебя", "тебе", "тобой", "твой", "твоя", "твое", "твоё", "твои", "твоих", "твоем", "твоём",
        "он", "его", "себе", "геннадий", "геннадия",
        "расскажите", "расскажи", "подскажите", "подскажи", "опишите", "опиши", "объясните", "объясни",
        "покажи", "покажите", "скажи", "скажите", "подробнее", "подробней", "кратко", "честно",
        "вообще", "сейчас", "реально", "именно", "такое", "только", "лишь",
        "реальный", "реальном", "основной", "работа", "работе", "работу", "работать", "работы", "практика", "практике",
        "the", "and", "or", "for", "with", "in", "on", "to", "of", "is", "are", "you", "your",
    }
)

# Positive allowlist of stems strictly grounded in CANDIDATE_FACTS.
# Any meaningful question token outside these stems indicates an unsupported attribute/metric/topic -> needs_call.
SUPPORTED_STEMS: tuple[str, ...] = (
    # F1: experience & transition from logistics
    "опыт", "найм", "стаж", "джун", "junior", "middle", "мидл", "коммерч", "работал",
    "программист", "разработ", "логист", "порт", "мультимод", "переход", "уход", "смен",
    # F2: production architecture
    "прод", "production", "продакш", "vps", "ubuntu", "docker", "compose", "nginx", "ssl", "https",
    "n8n", "оркестр", "postgres", "sqlite", "баз", "бд", "сервер", "проект", "деплой", "crm",
    "web", "ui", "пилот", "newlog",
    # F3: AI control & security
    "ai", "ии", "llm", "claude", "cursor", "antigravity", "агент", "вайб", "код", "баг", "уязвим",
    "галлюц", "ошибк", "провер", "безопас", "ключ", "секрет", "env", "guard", "бюджет", "лимит",
    "токен", "kill", "switch", "hmac", "вебхук", "webhook", "sql", "параметр", "порог", "уверен",
    "контрол", "agents", "правил", "adr", "тест", "ci", "smoke", "пада", "паден", "происходит",
    # F4: B2B & teamwork
    "бизнес", "клиент", "продаж", "руковод", "команд", "управл", "коммуник", "тз", "бриф",
    "марж", "затрат", "себестоим", "перевоз", "маршрут", "рукам", "исполн", "амбиц", "английск", "b2",
    "уровен", "делов", "переписк",
    # F5: stack, location, format
    "стек", "технолог", "инструмент", "python", "fastapi", "pytest", "скрипт", "парсинг",
    "typescript", "react", "vite", "api", "rest", "json", "git", "telegram", "бот",
    "новороссийск", "мск", "часов", "пояс", "врем", "локац", "город", "удален", "удалён",
    "график", "формат", "full", "фулл", "time", "тайм", "ищет", "ищете",
    # Portfolio projects
    "framecad", "сапр", "каркас", "балок", "балки", "раскрой", "расчет", "ядро",
    "домино", "пятерочк", "костяш", "расклад", "стратеги", "играет",
)


def _token_is_supported(token: str) -> bool:
    return any(token.startswith(stem) or stem in token for stem in SUPPORTED_STEMS)


def is_question_covered_by_facts(question: str) -> bool:
    """
    Positive coverage gate: return True ONLY when the question contains at least 2 meaningful
    tokens and EVERY meaningful token maps to SUPPORTED_STEMS.
    Questions with unknown attributes/metrics (e.g. 'пиковый RPS', 'зарплата', 'Rust') return False.
    """
    tokens = [w.lower().replace("ё", "е") for w in WORD_RE.findall(question)]
    meaningful = [t for t in tokens if len(t) >= 2 and t not in STOPWORDS]
    if len(meaningful) < 2:
        return False
    return all(_token_is_supported(tok) for tok in meaningful)


def compose_verified_answer(fact_ids: list[str]) -> str:
    """Assemble an answer strictly from verified CANDIDATE_FACTS entries."""
    seen: set[str] = set()
    parts: list[str] = []
    for fid in fact_ids:
        if fid in FACTS_BY_ID and fid not in seen:
            seen.add(fid)
            parts.append(FACTS_BY_ID[fid].fact)
    return " ".join(parts)


def is_grounded_llm_answer(
    raw_answer: str,
    fact_ids: list[str],
    question: str,
    *,
    is_cleared: bool,
) -> bool:
    """
    Validate that a live LLM answer adds no ungrounded numbers, currencies, external brands,
    or unverified ASCII tech tokens beyond the matched verified facts (and question terms).
    """
    cleaned = raw_answer.strip()
    if len(cleaned) < 12 or len(cleaned) > 750:
        return False
    if any(pat.search(cleaned) for pat in UNSAFE_RAW_PATTERNS):
        return False

    selected_facts_text = " ".join(
        f"{FACTS_BY_ID[fid].title} {FACTS_BY_ID[fid].fact}"
        for fid in fact_ids
        if fid in FACTS_BY_ID
    )
    allowed_numbers = set(NUMBER_RE.findall(selected_facts_text)) | {"95"}
    answer_numbers = set(NUMBER_RE.findall(cleaned))
    if not answer_numbers.issubset(allowed_numbers):
        return False

    # Allow harmless punctuation/common words plus ASCII tokens present in matched facts (and question for gap explanations).
    all_facts_ascii = {
        tok.lower()
        for entry in CANDIDATE_FACTS
        for tok in ASCII_WORD_RE.findall(f"{entry.title} {entry.fact}")
    }
    selected_ascii = {tok.lower() for tok in ASCII_WORD_RE.findall(selected_facts_text)}
    question_ascii = {tok.lower() for tok in ASCII_WORD_RE.findall(question)}
    allowed_ascii = (selected_ascii or all_facts_ascii) | {"genu", "idk"}
    if not is_cleared:
        allowed_ascii |= question_ascii | all_facts_ascii

    answer_ascii = {tok.lower() for tok in ASCII_WORD_RE.findall(cleaned)}
    if not answer_ascii.issubset(allowed_ascii):
        return False

    if is_cleared:
        return bool(fact_ids) and not SPECULATIVE_RE.search(cleaned)

    # For needs_call, allow live phrasing only when it explicitly states what is missing / escalates to call.
    return bool(MISSING_MARKER_RE.search(cleaned)) and not SPECULATIVE_RE.search(cleaned)


def build_facts_prompt_block() -> str:
    """Format verified facts into a strict system prompt block."""
    lines = [f"- [{item.id}] {item.title}: {item.fact}" for item in CANDIDATE_FACTS]
    return "\n".join(lines)


def match_facts_deterministically(question: str) -> tuple[str, float, list[str]]:
    """
    Deterministic RAG-lite matcher used when LLM API key is absent.
    Never invents facts outside CANDIDATE_FACTS; only clears >= 0.95 when ALL meaningful
    tokens in the question are covered by the verified fact vocabulary.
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

    if not is_question_covered_by_facts(q):
        return (
            "В вопросе есть параметры, метрики или технологии, которых нет в зафиксированной базе фактов. "
            "Чтобы не додумывать поверх подтверждённых блоков, выношу этот пункт на созвон.",
            0.72,
            matched_ids,
        )

    if top_hits >= 2 or len(matched_keywords) >= 2:
        return compose_verified_answer(matched_ids), 0.96, matched_ids

    return (
        f"Частичное совпадение с темой «{top_entry.title}», но для точного ответа без домыслов "
        "уверенность ниже порога 95%. Выношу пункт на созвон.",
        0.78,
        matched_ids,
    )
