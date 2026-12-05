"""Unit and API contract tests for Clean Bill of Lading backend."""

import asyncio
import json
from pathlib import Path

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
    assert body["container_no"] == "MOXU 202612 0"
    assert body["demurrage_active"] is False

    budget_res = client.get("/api/budget")
    assert budget_res.status_code == 200
    assert budget_res.json()["allowed"] is True
    assert budget_res.json()["calls_today"] == 0


def test_custom_inspect_covered_facts_clears_above_95(tmp_path: Path) -> None:
    # Empty api key exercises deterministic facts-guard fallback directly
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


def test_custom_inspect_unknown_topic_and_salary_trigger_needs_call(tmp_path: Path) -> None:
    app = create_app(make_test_settings(tmp_path, llm_api_key=""))
    client = TestClient(app)

    res_rust = client.post(
        "/api/inspect/custom",
        json={"question": "Есть ли у вас опыт программирования драйверов ядра Linux на Rust?"},
    )
    assert res_rust.status_code == 200
    assert res_rust.json()["status"] == "needs_call"
    assert res_rust.json()["stamp"] == "ПОДЛЕЖИТ ОБСУЖДЕНИЮ НА СОЗВОНЕ"
    assert res_rust.json()["confidence"] < 0.95

    res_salary = client.post(
        "/api/inspect/custom",
        json={"question": "Какая зарплата?"},
    )
    assert res_salary.status_code == 200
    assert res_salary.json()["status"] == "needs_call"
    assert res_salary.json()["confidence"] < 0.95


def test_real_llm_mode_with_mock_transport_and_usage(tmp_path: Path) -> None:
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
                                    "answer": "Геннадий использует FastAPI, Docker Compose и PostgreSQL на VPS.",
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
    assert "super-secret" not in res.text


def test_llm_confidence_boundaries_and_unknown_fact_id(tmp_path: Path) -> None:
    responses = [
        # 0.9499 must stay strictly below 0.95 threshold without echoing unverified text
        {
            "answer": "Предположительно знает Erlang.",
            "confidence": 0.9499,
            "matched_facts": ["F5_STACK_AND_FORMAT"],
        },
        # High score with unknown/invented fact ID must downgrade to needs_call
        {
            "answer": "Уверен на 99%, что знает всё.",
            "confidence": 0.99,
            "matched_facts": ["F99_INVENTED"],
        },
        # Exact 0.95 with valid fact ID passes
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

    r1 = client.post("/api/inspect/custom", json={"question": "Знает ли Erlang и Elixir?"}).json()
    assert r1["status"] == "needs_call"
    assert r1["confidence"] < 0.95
    assert "Erlang" not in r1["answer"]

    r2 = client.post("/api/inspect/custom", json={"question": "Вопрос с вымышленным ID факта"}).json()
    assert r2["status"] == "needs_call"
    assert r2["matched_facts"] == []

    r3 = client.post("/api/inspect/custom", json={"question": "Какой основной стек Python?"}).json()
    assert r3["status"] == "cleared"
    assert r3["confidence"] == 0.95


def test_llm_provider_errors_and_bad_json_keep_conservative_cost(tmp_path: Path) -> None:
    def bad_handler(request: httpx.Request) -> httpx.Response:
        if "broken-json" in request.content.decode("utf-8"):
            return httpx.Response(
                200,
                json={"choices": [{"message": {"content": "not json { broken }"}}]},
            )
        return httpx.Response(500, json={"error": "upstream super-secret-test-key-never-leak"})

    app = create_app(make_test_settings(tmp_path), http_transport=httpx.MockTransport(bad_handler))
    client = TestClient(app)

    r_json = client.post("/api/inspect/custom", json={"question": "Тест broken-json ответа от модели"})
    assert r_json.status_code == 200
    d_json = r_json.json()
    assert d_json["status"] == "needs_call"
    assert d_json["mode"] == "llm_error_fallback"
    assert d_json["cost_usd"] > 0.0
    assert "super-secret" not in r_json.text

    r_500 = client.post("/api/inspect/custom", json={"question": "Тест падения 500 внешнего API"})
    assert r_500.status_code == 200
    assert r_500.json()["status"] == "needs_call"
    assert r_500.json()["mode"] == "llm_error_fallback"
    assert r_500.json()["budget"]["calls_today"] == 2
    assert r_500.json()["budget"]["cost_today_usd"] > 0.0
    assert "super-secret" not in r_500.text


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


def test_kill_switch_triggers_demurrage(tmp_path: Path) -> None:
    app = create_app(make_test_settings(tmp_path, kill_switch=True))
    client = TestClient(app)

    res = client.post(
        "/api/inspect/custom",
        json={"question": "Расскажите про опыт в логистике и Python"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "demurrage"
    assert data["stamp"] == "ДЕМЕРЕДЖ"
    assert data["budget"]["demurrage_active"] is True
    assert "super-secret" not in res.text


def test_daily_call_limit_triggers_demurrage(tmp_path: Path) -> None:
    app = create_app(make_test_settings(tmp_path, llm_api_key="", daily_max_calls=1))
    client = TestClient(app)

    first = client.post("/api/inspect/custom", json={"question": "Опыт Python и Docker?"})
    assert first.status_code == 200
    assert first.json()["status"] == "cleared"

    second = client.post("/api/inspect/custom", json={"question": "Опыт FastAPI и VPS?"})
    assert second.status_code == 200
    assert second.json()["status"] == "demurrage"
    assert second.json()["stamp"] == "ДЕМЕРЕДЖ"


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

    # Same real IP hits hourly limit
    r1_again = client.post(
        "/api/inspect/custom",
        headers={"X-Real-IP": "198.51.100.10"},
        json={"question": "Опыт FastAPI и VPS?"},
    )
    assert r1_again.status_code == 200
    assert r1_again.json()["status"] == "rate_limited"

    # Different real IP behind same loopback/Nginx proxy has its own quota
    r2 = client.post(
        "/api/inspect/custom",
        headers={"X-Real-IP": "198.51.100.20"},
        json={"question": "Опыт FastAPI и VPS?"},
    )
    assert r2.status_code == 200
    assert r2.json()["status"] == "cleared"

    # Public direct peer IP cannot spoof X-Real-IP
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


def test_telemetry_validation_and_bl_issued_idempotency(tmp_path: Path) -> None:
    app = create_app(make_test_settings(tmp_path))
    client = TestClient(app)

    assert client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-001", "event_type": "clause_inspected", "clause_id": "clause-3"},
    ).status_code == 200

    assert client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-001", "event_type": "defects_completed", "score": 5, "max_score": 6},
    ).status_code == 200

    # Invalid score > max_score or invalid clause_id must be rejected
    assert client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-001", "event_type": "defects_completed", "score": 7, "max_score": 6},
    ).status_code == 422
    assert client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-001", "event_type": "clause_inspected", "clause_id": "clause-99"},
    ).status_code == 422

    # Repeated bl_issued for same session_id is idempotent
    assert client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-001", "event_type": "bl_issued", "verdict": "clean"},
    ).status_code == 200
    assert client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-001", "event_type": "bl_issued", "verdict": "clean"},
    ).status_code == 200

    stats = client.get("/api/stats").json()
    assert stats["total_inspections"] == 1
    assert stats["top_clause"] == "clause-3"
    assert stats["defects_games_completed"] == 1
    assert stats["defects_avg_score"] == 5.0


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
