"""Unit and API contract tests for Clean Bill of Lading backend."""

import asyncio
import json
from pathlib import Path
import sqlite3

from fastapi.testclient import TestClient
import httpx
import pytest

from app.config import Settings, parse_confidence_threshold, parse_strict_bool
from app.main import create_app


def make_test_settings(tmp_path: Path, **overrides) -> Settings:
    defaults = dict(
        app_env="test",
        db_path=str(tmp_path / "test_clean_bl.db"),
        allowed_origins=["http://localhost:5173"],
        llm_provider="openai_compatible",
        llm_base_url="https://api.openai.com/v1",
        llm_api_key="super-secret-test-key-never-leak",
        llm_model="gpt-4o-mini",
        daily_budget_usd=1.00,
        daily_max_calls=10,
        confidence_threshold=0.95,
        kill_switch=False,
        ip_hourly_limit=20,
        telemetry_hourly_limit=120,
    )
    defaults.update(overrides)
    return Settings(**defaults)


def test_health_and_budget(tmp_path: Path) -> None:
    app = create_app(make_test_settings(tmp_path))
    client = TestClient(app)

    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["ok"] is True
    assert body["container_no"] == "GENU 202601 6"
    assert body["demurrage_active"] is False

    budget_res = client.get("/api/budget")
    assert budget_res.status_code == 200
    assert budget_res.json()["allowed"] is True
    assert budget_res.json()["calls_today"] == 0


def test_legacy_d88be8f_db_migration_deduplicates_bl_issued(tmp_path: Path) -> None:
    db_file = tmp_path / "legacy.db"
    conn = sqlite3.connect(db_file)
    conn.executescript(
        """
        CREATE TABLE llm_calls (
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
        CREATE TABLE telemetry_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            created_at TEXT NOT NULL,
            session_id TEXT NOT NULL,
            event_type TEXT NOT NULL,
            clause_id TEXT,
            score INTEGER,
            max_score INTEGER,
            verdict TEXT
        );
        INSERT INTO telemetry_events (created_at, session_id, event_type, verdict)
        VALUES
            ('2026-12-05T10:00:00+00:00', 'sess-legacy', 'bl_issued', 'with_reservations'),
            ('2026-12-05T10:05:00+00:00', 'sess-legacy', 'bl_issued', 'clean');
        """
    )
    conn.commit()
    conn.close()

    app = create_app(make_test_settings(tmp_path, db_path=str(db_file)))
    client = TestClient(app)
    stats = client.get("/api/stats").json()
    assert stats["total_inspections"] == 1
    assert stats["verdicts"] == {"with_reservations": 1}


def test_custom_inspect_covered_facts_clears_above_95(tmp_path: Path) -> None:
    app = create_app(make_test_settings(tmp_path, llm_api_key=""))
    client = TestClient(app)

    res = client.post(
        "/api/inspect/custom",
        json={"question": "Какой опыт с Docker, Python, FastAPI и VPS в продакшн-проекте?"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "cleared"
    assert data["stamp"] == "ФРАХТ ОПЛАЧЕН"
    assert data["confidence"] >= 0.95
    assert data["budget"]["calls_today"] == 1
    assert data["cost_usd"] == 0.0
    assert "super-secret" not in res.text


def test_unsupported_attribute_with_known_tech_triggers_needs_call(tmp_path: Path) -> None:
    # 1) Local fallback mode
    local_app = create_app(make_test_settings(tmp_path / "local", llm_api_key=""))
    local_client = TestClient(local_app)

    for q in [
        "Какая зарплата?",
        "Какую зарплату вы хотите за работу с Python и Docker?",
        "Какой пиковый RPS выдерживает ваш проект на FastAPI и Docker?",
        "Есть ли у вас опыт программирования драйверов ядра Linux на Rust?",
    ]:
        resp = local_client.post("/api/inspect/custom", json={"question": q})
        assert resp.status_code == 200
        assert resp.json()["status"] == "needs_call"
        assert resp.json()["confidence"] < 0.95

    # 2) External LLM mode even if model wrongly claims high confidence on salary+Python
    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(
                                {
                                    "answer": "Ожидание 5000 USD.",
                                    "confidence": 0.99,
                                    "matched_facts": ["F5_STACK_AND_FORMAT"],
                                }
                            )
                        }
                    }
                ],
                "usage": {"prompt_tokens": 200, "completion_tokens": 30},
            },
        )

    llm_app = create_app(
        make_test_settings(tmp_path / "llm"),
        http_transport=httpx.MockTransport(handler),
    )
    llm_client = TestClient(llm_app)
    for q in [
        "Какую зарплату вы хотите за работу с Python и Docker?",
        "Какой пиковый RPS выдерживает ваш проект на FastAPI и Docker?",
    ]:
        r_llm = llm_client.post("/api/inspect/custom", json={"question": q})
        assert r_llm.status_code == 200
        assert r_llm.json()["status"] == "needs_call"
        assert "5000" not in r_llm.json()["answer"]


def test_real_llm_mode_grounded_in_verified_facts(tmp_path: Path) -> None:
    seen_calls = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal seen_calls
        seen_calls += 1
        assert request.headers["Authorization"] == "Bearer super-secret-test-key-never-leak"
        payload = json.loads(request.content.decode("utf-8"))
        assert "ПРОВЕРЕННЫЕ ФАКТЫ" in payload["messages"][0]["content"]
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(
                                {
                                    # Attempted unverified claim in raw answer must not be echoed verbatim
                                    "answer": "Работал 10 лет в Google с Docker.",
                                    "confidence": 0.97,
                                    "matched_facts": ["F2_PROD_ARCHITECTURE", "F5_STACK_AND_FORMAT"],
                                }
                            )
                        }
                    }
                ],
                "usage": {"prompt_tokens": 500, "completion_tokens": 100},
            },
        )

    app = create_app(make_test_settings(tmp_path), http_transport=httpx.MockTransport(handler))
    client = TestClient(app)

    res = client.post(
        "/api/inspect/custom",
        json={"question": "Какой реальный стек и опыт с Docker и VPS?"},
    )
    assert res.status_code == 200
    data = res.json()
    assert seen_calls == 1
    assert data["mode"] == "llm"
    assert data["status"] == "cleared"
    assert data["stamp"] == "ФРАХТ ОПЛАЧЕН"
    assert data["tokens_used"] == 600
    assert data["cost_usd"] > 0.0
    assert data["matched_facts"] == ["F2_PROD_ARCHITECTURE", "F5_STACK_AND_FORMAT"]
    assert "Google" not in data["answer"]
    assert "Docker Compose" in data["answer"]
    assert "super-secret" not in res.text


def test_llm_confidence_boundaries_and_unknown_fact_id(tmp_path: Path) -> None:
    responses = [
        {
            "answer": "Предположительно знает Erlang.",
            "confidence": 0.9499,
            "matched_facts": ["F5_STACK_AND_FORMAT"],
        },
        {
            "answer": "Уверен на 99%, что знает всё.",
            "confidence": 0.99,
            "matched_facts": ["F99_INVENTED"],
        },
        {
            "answer": "Работает с Python, FastAPI и Docker.",
            "confidence": 0.95,
            "matched_facts": ["F5_STACK_AND_FORMAT"],
        },
    ]

    def handler(_request: httpx.Request) -> httpx.Response:
        item = responses.pop(0)
        return httpx.Response(
            200,
            json={
                "choices": [{"message": {"content": json.dumps(item)}}],
                "usage": {"prompt_tokens": 120, "completion_tokens": 40},
            },
        )

    app = create_app(make_test_settings(tmp_path), http_transport=httpx.MockTransport(handler))
    client = TestClient(app)

    r1 = client.post("/api/inspect/custom", json={"question": "Расскажите про опыт с интеграциями"}).json()
    assert r1["status"] == "needs_call"
    assert r1["confidence"] < 0.95
    assert "Erlang" not in r1["answer"]

    r2 = client.post("/api/inspect/custom", json={"question": "Вопрос с вымышленным ID факта"}).json()
    assert r2["status"] == "needs_call"
    assert r2["matched_facts"] == []

    r3 = client.post("/api/inspect/custom", json={"question": "Какой основной стек Python?"}).json()
    assert r3["status"] == "cleared"
    assert r3["confidence"] == 0.95


def test_llm_provider_errors_null_list_and_bad_json(tmp_path: Path) -> None:
    def bad_handler(request: httpx.Request) -> httpx.Response:
        body_text = request.content.decode("utf-8")
        if "json-null" in body_text:
            return httpx.Response(200, json=None)
        if "json-list" in body_text:
            return httpx.Response(200, json=["unexpected"])
        if "broken-json" in body_text:
            return httpx.Response(200, json={"choices": [{"message": {"content": "not json { broken }"}}]})
        return httpx.Response(500, json={"error": "upstream super-secret-test-key-never-leak"})

    app = create_app(make_test_settings(tmp_path), http_transport=httpx.MockTransport(bad_handler))
    client = TestClient(app)

    for idx, q in enumerate(
        [
            "Тест json-null ответа от модели",
            "Тест json-list ответа от модели",
            "Тест broken-json ответа от модели",
            "Тест падения 500 внешнего API",
        ],
        start=1,
    ):
        res = client.post("/api/inspect/custom", json={"question": q})
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "needs_call"
        assert data["mode"] == "llm_error_fallback"
        assert data["cost_usd"] > 0.0
        assert data["budget"]["calls_today"] == idx
        assert "super-secret" not in res.text


def test_usd_budget_ceiling_and_unknown_model_fail_closed(tmp_path: Path) -> None:
    called = 0

    def handler(_request: httpx.Request) -> httpx.Response:
        nonlocal called
        called += 1
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(
                                {
                                    "answer": "FastAPI + Docker.",
                                    "confidence": 0.96,
                                    "matched_facts": ["F5_STACK_AND_FORMAT"],
                                }
                            )
                        }
                    }
                ],
                "usage": {"prompt_tokens": 1500, "completion_tokens": 300},
            },
        )

    # 1) Unknown model must be blocked without invoking provider
    unknown_app = create_app(
        make_test_settings(tmp_path / "unk", llm_model="unknown-expensive-model"),
        http_transport=httpx.MockTransport(handler),
    )
    r_unk = TestClient(unknown_app).post("/api/inspect/custom", json={"question": "Опыт Python?"}).json()
    assert r_unk["status"] == "demurrage"
    assert r_unk["budget"]["allowed"] is False
    assert called == 0

    # 2) Tiny USD budget insufficient even for 1 call -> demurrage AND budget.allowed == False
    tiny_app = create_app(
        make_test_settings(tmp_path / "tiny", daily_budget_usd=0.0001),
        http_transport=httpx.MockTransport(handler),
    )
    r_tiny = TestClient(tiny_app).post("/api/inspect/custom", json={"question": "Опыт Python?"}).json()
    assert r_tiny["status"] == "demurrage"
    assert r_tiny["budget"]["allowed"] is False
    assert r_tiny["budget"]["demurrage_active"] is True
    assert "недостаточно" in r_tiny["budget"]["reason"]
    assert called == 0

    # 3) Budget large enough for 1 call (~0.00083 USD UTF-8 reserve) blocks 2nd call on USD remainder
    one_usd_app = create_app(
        make_test_settings(tmp_path / "one", daily_budget_usd=0.001, daily_max_calls=10),
        http_transport=httpx.MockTransport(handler),
    )
    c_one = TestClient(one_usd_app)
    first = c_one.post("/api/inspect/custom", json={"question": "Опыт Python и Docker?"}).json()
    assert first["status"] == "cleared"
    second = c_one.post("/api/inspect/custom", json={"question": "Опыт FastAPI и VPS?"}).json()
    assert second["status"] == "demurrage"
    assert second["budget"]["allowed"] is False
    assert called == 1


def test_concurrent_budget_reservation_enforces_single_slot(tmp_path: Path) -> None:
    provider_calls = 0

    async def slow_handler(_request: httpx.Request) -> httpx.Response:
        nonlocal provider_calls
        provider_calls += 1
        await asyncio.sleep(0.05)
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(
                                {
                                    "answer": "FastAPI + Docker.",
                                    "confidence": 0.96,
                                    "matched_facts": ["F5_STACK_AND_FORMAT"],
                                }
                            )
                        }
                    }
                ],
                "usage": {"prompt_tokens": 100, "completion_tokens": 20},
            },
        )

    app = create_app(
        make_test_settings(tmp_path, daily_max_calls=1),
        http_transport=httpx.MockTransport(slow_handler),
    )

    async def run_concurrent() -> list[dict]:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as ac:
            res1, res2 = await asyncio.gather(
                ac.post("/api/inspect/custom", json={"question": "Опыт Python и Docker?"}),
                ac.post("/api/inspect/custom", json={"question": "Опыт FastAPI и VPS?"}),
            )
            return [res1.json(), res2.json()]

    results = asyncio.run(run_concurrent())
    statuses = sorted(item["status"] for item in results)
    assert provider_calls == 1
    assert statuses == ["cleared", "demurrage"]


def test_kill_switch_and_daily_call_limit(tmp_path: Path) -> None:
    app_ks = create_app(make_test_settings(tmp_path / "ks", kill_switch=True))
    res_ks = TestClient(app_ks).post(
        "/api/inspect/custom",
        json={"question": "Расскажите про опыт в логистике и Python"},
    ).json()
    assert res_ks["status"] == "demurrage"
    assert res_ks["stamp"] == "ДЕМЕРЕДЖ"
    assert res_ks["budget"]["demurrage_active"] is True
    assert "super-secret" not in json.dumps(res_ks)

    app_lim = create_app(make_test_settings(tmp_path / "lim", llm_api_key="", daily_max_calls=1))
    client_lim = TestClient(app_lim)
    assert client_lim.post("/api/inspect/custom", json={"question": "Опыт Python и Docker?"}).json()["status"] == "cleared"
    second = client_lim.post("/api/inspect/custom", json={"question": "Опыт FastAPI и VPS?"}).json()
    assert second["status"] == "demurrage"
    assert second["budget"]["allowed"] is False


def test_trusted_proxy_ip_isolation_and_rate_limit(tmp_path: Path) -> None:
    app = create_app(make_test_settings(tmp_path, llm_api_key="", ip_hourly_limit=1))
    client = TestClient(app, client=("127.0.0.1", 50000))

    r1 = client.post(
        "/api/inspect/custom",
        headers={"X-Real-IP": "198.51.100.10"},
        json={"question": "Опыт Python и Docker?"},
    )
    assert r1.status_code == 200
    assert r1.json()["status"] == "cleared"

    r1_again = client.post(
        "/api/inspect/custom",
        headers={"X-Real-IP": "198.51.100.10"},
        json={"question": "Опыт FastAPI и VPS?"},
    )
    assert r1_again.json()["status"] == "rate_limited"

    r2 = client.post(
        "/api/inspect/custom",
        headers={"X-Real-IP": "198.51.100.20"},
        json={"question": "Опыт FastAPI и VPS?"},
    )
    assert r2.json()["status"] == "cleared"

    # Untrusted direct peer IP cannot spoof X-Real-IP
    public_client = TestClient(app, client=("203.0.113.5", 50000))
    p1 = public_client.post(
        "/api/inspect/custom",
        headers={"X-Real-IP": "10.0.0.1"},
        json={"question": "Опыт Python и Docker?"},
    )
    assert p1.json()["status"] == "cleared"
    p2 = public_client.post(
        "/api/inspect/custom",
        headers={"X-Real-IP": "10.0.0.2"},
        json={"question": "Опыт FastAPI и VPS?"},
    )
    assert p2.json()["status"] == "rate_limited"


def test_telemetry_validation_canonical_bl_and_rate_limit(tmp_path: Path) -> None:
    app = create_app(make_test_settings(tmp_path, telemetry_hourly_limit=6))
    client = TestClient(app)

    assert client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-001", "event_type": "clause_inspected", "clause_id": "clause-3"},
    ).status_code == 200

    assert client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-001", "event_type": "defects_completed", "score": 5, "max_score": 6},
    ).status_code == 200

    assert client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-001", "event_type": "defects_completed", "score": 7, "max_score": 6},
    ).status_code == 422
    assert client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-001", "event_type": "clause_inspected", "clause_id": "clause-99"},
    ).status_code == 422

    # First bl_issued establishes canonical verdict; second returns already_issued=True and first verdict
    b1 = client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-001", "event_type": "bl_issued", "verdict": "with_reservations"},
    )
    assert b1.status_code == 200
    assert b1.json()["already_issued"] is False
    assert b1.json()["verdict"] == "with_reservations"

    b2 = client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-001", "event_type": "bl_issued", "verdict": "clean"},
    )
    assert b2.status_code == 200
    assert b2.json()["already_issued"] is True
    assert b2.json()["verdict"] == "with_reservations"

    stats = client.get("/api/stats").json()
    assert stats["total_inspections"] == 1
    assert stats["verdicts"] == {"with_reservations": 1}

    # Exceeding telemetry_hourly_limit (6) returns 429
    for _ in range(2):
        client.post(
            "/api/telemetry/event",
            json={"session_id": "sess-002", "event_type": "clause_inspected", "clause_id": "clause-1"},
        )
    limited = client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-002", "event_type": "clause_inspected", "clause_id": "clause-2"},
    )
    assert limited.status_code == 429


def test_utf8_multilingual_upper_bound_and_ceil_rounding(tmp_path: Path) -> None:
    from app.budget_guard import estimate_cost_usd, estimate_upper_bound_input_tokens

    # Multi-byte UTF-8 characters (Cyrillic + CJK + emoji) must scale upper bound by UTF-8 bytes, not len()
    ascii_q = "a" * 100
    multi_q = "🚀" * 25 + "漢字" * 25 + "Опыт " * 10
    assert estimate_upper_bound_input_tokens("", multi_q) > estimate_upper_bound_input_tokens("", ascii_q)

    # Tiny non-zero cost must round UP to 1e-6, never down to 0.0
    assert estimate_cost_usd("gpt-4o-mini", 1, 0) == 0.000001

    # On tight USD limit for multilingual prompt, 2nd call must be blocked cleanly before provider call
    called = 0

    def handler(_request: httpx.Request) -> httpx.Response:
        nonlocal called
        called += 1
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(
                                {
                                    "answer": "FastAPI + Docker.",
                                    "confidence": 0.96,
                                    "matched_facts": ["F5_STACK_AND_FORMAT"],
                                }
                            )
                        }
                    }
                ],
                "usage": {"prompt_tokens": 1200, "completion_tokens": 40},
            },
        )

    app = create_app(
        make_test_settings(tmp_path, daily_budget_usd=0.001, daily_max_calls=10),
        http_transport=httpx.MockTransport(handler),
    )
    c = TestClient(app)
    r1 = c.post("/api/inspect/custom", json={"question": "Какой стек Python, Docker, FastAPI?"}).json()
    assert r1["status"] == "cleared"
    r2 = c.post("/api/inspect/custom", json={"question": "Опыт Python и Docker? 🚀漢字"}).json()
    assert r2["status"] == "demurrage"
    assert r2["budget"]["allowed"] is False
    assert called == 1


def test_concurrent_telemetry_rate_limit_enforces_single_slot(tmp_path: Path) -> None:
    app = create_app(make_test_settings(tmp_path, telemetry_hourly_limit=1))

    async def run_concurrent() -> list[int]:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as ac:
            r1, r2 = await asyncio.gather(
                ac.post(
                    "/api/telemetry/event",
                    json={"session_id": "sess-conc", "event_type": "clause_inspected", "clause_id": "clause-1"},
                ),
                ac.post(
                    "/api/telemetry/event",
                    json={"session_id": "sess-conc", "event_type": "clause_inspected", "clause_id": "clause-2"},
                ),
            )
            return sorted([r1.status_code, r2.status_code])

    assert asyncio.run(run_concurrent()) == [200, 429]


def test_validation_rejects_short_or_whitespace_question(tmp_path: Path) -> None:
    app = create_app(make_test_settings(tmp_path))
    client = TestClient(app)

    assert client.post("/api/inspect/custom", json={"question": "hi"}).status_code == 422
    assert client.post("/api/inspect/custom", json={"question": "     "}).status_code == 422


def test_config_strict_validation() -> None:
    with pytest.raises(ValueError):
        parse_strict_bool("maybe", name="KILL_SWITCH")
    with pytest.raises(ValueError):
        parse_confidence_threshold("0.50")
    assert parse_strict_bool("true", name="KILL_SWITCH") is True
    assert parse_confidence_threshold("0.95") == 0.95


def test_base_url_with_full_chat_completions_path_and_ds_model(tmp_path: Path) -> None:
    seen_urls: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen_urls.append(str(request.url))
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(
                                {
                                    "answer": "Verified facts.",
                                    "confidence": 0.96,
                                    "matched_facts": ["F5_STACK_AND_FORMAT"],
                                }
                            )
                        }
                    }
                ],
                "usage": {"prompt_tokens": 120, "completion_tokens": 30},
            },
        )

    app = create_app(
        make_test_settings(
            tmp_path,
            llm_base_url="https://provider.example/v1/chat/completions/",
            llm_model="ds/deepseek-v4.1-flash",
        ),
        http_transport=httpx.MockTransport(handler),
    )
    client = TestClient(app)
    res = client.post("/api/inspect/custom", json={"question": "Какой реальный стек и формат работы?"})
    assert res.status_code == 200
    data = res.json()
    assert data["mode"] == "llm"
    assert data["status"] == "cleared"
    assert seen_urls == ["https://provider.example/v1/chat/completions"]


def test_live_llm_preserves_grounded_tailored_answers_and_model_field(tmp_path: Path) -> None:
    tailored_cleared = "Основной стек включает Python (FastAPI, pytest), TypeScript/React 19, Docker Compose и PostgreSQL на VPS."
    tailored_needs_call = (
        "В подтверждённых фактах указаны FastAPI и Docker Compose на VPS, но отсутствуют замеры пикового RPS — "
        "этот пункт выносится на созвон."
    )
    replies = [
        {
            "answer": tailored_cleared,
            "confidence": 0.97,
            "matched_facts": ["F2_PROD_ARCHITECTURE", "F5_STACK_AND_FORMAT"],
        },
        {
            "answer": tailored_needs_call,
            "confidence": 0.65,
            "matched_facts": ["F2_PROD_ARCHITECTURE", "F5_STACK_AND_FORMAT"],
        },
    ]

    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "choices": [{"message": {"content": json.dumps(replies.pop(0))}}],
                "usage": {"prompt_tokens": 200, "completion_tokens": 45},
            },
        )

    app = create_app(
        make_test_settings(tmp_path, llm_model="ds/deepseek-v4.1-flash"),
        http_transport=httpx.MockTransport(handler),
    )
    client = TestClient(app)

    r1 = client.post("/api/inspect/custom", json={"question": "Какой реальный стек и опыт с FastAPI и Docker?"}).json()
    assert r1["status"] == "cleared"
    assert r1["model"] == "ds/deepseek-v4.1-flash"
    assert r1["answer"] == tailored_cleared

    r2 = client.post("/api/inspect/custom", json={"question": "Какой пиковый RPS выдерживает ваш проект на FastAPI и Docker?"}).json()
    assert r2["status"] == "needs_call"
    assert r2["model"] == "ds/deepseek-v4.1-flash"
    assert r2["answer"] == tailored_needs_call


def test_live_llm_sanitizer_blocks_hallucinated_numbers_and_speculation(tmp_path: Path) -> None:
    replies = [
        {
            "answer": "В системе работают 99 сервисов на Kubernetes и Docker.",
            "confidence": 0.98,
            "matched_facts": ["F2_PROD_ARCHITECTURE"],
        },
        {
            "answer": "Вероятно выдерживает около 1200 RPS в продакшне.",
            "confidence": 0.70,
            "matched_facts": ["F2_PROD_ARCHITECTURE"],
        },
    ]

    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "choices": [{"message": {"content": json.dumps(replies.pop(0))}}],
                "usage": {"prompt_tokens": 180, "completion_tokens": 35},
            },
        )

    app = create_app(make_test_settings(tmp_path), http_transport=httpx.MockTransport(handler))
    client = TestClient(app)

    r1 = client.post("/api/inspect/custom", json={"question": "Расскажите про прод и Docker на VPS"}).json()
    assert r1["status"] == "cleared"
    assert "99" not in r1["answer"]
    assert "Kubernetes" not in r1["answer"]
    assert "Ubuntu 24.04" in r1["answer"]

    r2 = client.post("/api/inspect/custom", json={"question": "Какой пиковый RPS выдерживает система?"}).json()
    assert r2["status"] == "needs_call"
    assert "1200" not in r2["answer"]


def test_informal_ty_question_covered_while_unsupported_still_needs_call(tmp_path: Path) -> None:
    app = create_app(make_test_settings(tmp_path, llm_api_key=""))
    client = TestClient(app)

    res_ty = client.post(
        "/api/inspect/custom",
        json={"question": "Расскажи подробнее, какой у тебя опыт с Python и Docker?"},
    )
    assert res_ty.status_code == 200
    data_ty = res_ty.json()
    assert data_ty["status"] == "cleared"
    assert data_ty["confidence"] >= 0.95

    res_salary = client.post(
        "/api/inspect/custom",
        json={"question": "Какую зарплату ты хочешь за работу на Python и Docker?"},
    )
    assert res_salary.status_code == 200
    assert res_salary.json()["status"] == "needs_call"


def test_visits_recording_and_admin_log_protection(tmp_path: Path) -> None:
    app = create_app(make_test_settings(tmp_path, admin_log_token="secret-admin-42"))
    client = TestClient(app)

    # 1) Public access without token or with wrong token must be denied (403)
    assert client.get("/api/visits/log").status_code == 403
    assert client.get("/api/visits/log", headers={"X-Admin-Token": "wrong"}).status_code == 403

    # 2) Record visit with company name & sanitize HTML tags
    r_visit = client.post(
        "/api/visits",
        json={
            "session_id": "sess-visit-1",
            "company_name": "  <script>Avito Tech</script>  ",
            "source": "intro_form",
            "referrer_domain": "t.me",
        },
    )
    assert r_visit.status_code == 200
    assert r_visit.json()["ok"] is True
    assert "<" not in (r_visit.json()["company_name"] or "")
    assert "Avito Tech" in (r_visit.json()["company_name"] or "")

    # 3) Record bay_viewed, clause_inspected, defects_completed, bl_issued
    assert client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-visit-1", "event_type": "bay_viewed", "clause_id": "clause-1"},
    ).status_code == 200
    assert client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-visit-1", "event_type": "clause_inspected", "clause_id": "clause-1"},
    ).status_code == 200
    assert client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-visit-1", "event_type": "defects_completed", "score": 5, "max_score": 6},
    ).status_code == 200
    assert client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-visit-1", "event_type": "bl_issued", "verdict": "with_reservations"},
    ).status_code == 200

    # 4) Public stats must expose anonymous counts and recent_runs WITHOUT leaking company_name
    stats = client.get("/api/stats").json()
    assert stats["total_visits"] == 1
    assert stats["total_inspections"] == 1
    assert len(stats["recent_runs"]) == 1
    assert stats["recent_runs"][0]["bays_cleared"] == 1
    assert "Avito" not in json.dumps(stats, ensure_ascii=False)

    # 5) Admin endpoint returns full visit details when token matches
    log_res = client.get("/api/visits/log", headers={"X-Admin-Token": "secret-admin-42"})
    assert log_res.status_code == 200
    log_data = log_res.json()
    assert log_data["total"] == 1
    item = log_data["items"][0]
    assert item["session_id"] == "sess-visit-1"
    assert item["source"] == "intro_form"
    assert item["referrer_domain"] == "t.me"
    assert item["bays_viewed"] == 1
    assert item["bays_cleared"] == 1
    assert item["defect_score"] == 5
    assert item["verdict"] == "with_reservations"


def test_visits_log_closed_when_token_unconfigured(tmp_path: Path) -> None:
    app = create_app(make_test_settings(tmp_path, admin_log_token=""))
    client = TestClient(app)
    assert client.get("/api/visits/log", headers={"X-Admin-Token": ""}).status_code == 403
    assert client.get("/api/visits/log", headers={"X-Admin-Token": "anything"}).status_code == 403


def test_iso_6346_container_check_digit() -> None:
    iso_values = {
        "A": 10, "B": 12, "C": 13, "D": 14, "E": 15, "F": 16, "G": 17, "H": 18, "I": 19,
        "J": 20, "K": 21, "L": 23, "M": 24, "N": 25, "O": 26, "P": 27, "Q": 28, "R": 29,
        "S": 30, "T": 31, "U": 32, "V": 34, "W": 35, "X": 36, "Y": 37, "Z": 38,
    }
    code = "GENU202601"
    total = sum(
        (iso_values[ch] if ch.isalpha() else int(ch)) * (2 ** idx)
        for idx, ch in enumerate(code)
    )
    check_digit = (total % 11) % 10
    assert check_digit == 6
