"""Unit and API contract tests for Clean Bill of Lading backend."""

from pathlib import Path
from fastapi.testclient import TestClient

from app.config import Settings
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
    assert "super-secret" not in res.text


def test_custom_inspect_unknown_topic_triggers_needs_call(tmp_path: Path) -> None:
    app = create_app(make_test_settings(tmp_path, llm_api_key=""))
    client = TestClient(app)

    res = client.post(
        "/api/inspect/custom",
        json={"question": "Есть ли у вас опыт программирования драйверов ядра Linux на Rust?"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "needs_call"
    assert data["stamp"] == "ПОДЛЕЖИТ ОБСУЖДЕНИЮ НА СОЗВОНЕ"
    assert data["confidence"] < 0.95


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


def test_telemetry_and_stats(tmp_path: Path) -> None:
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

    assert client.post(
        "/api/telemetry/event",
        json={"session_id": "sess-001", "event_type": "bl_issued", "verdict": "clean"},
    ).status_code == 200

    stats = client.get("/api/stats").json()
    assert stats["total_inspections"] == 1
    assert stats["top_clause"] == "clause-3"
    assert stats["defects_games_completed"] == 1
    assert stats["defects_avg_score"] == 5.0


def test_validation_rejects_short_question(tmp_path: Path) -> None:
    app = create_app(make_test_settings(tmp_path))
    client = TestClient(app)

    res = client.post("/api/inspect/custom", json={"question": "hi"})
    assert res.status_code == 422
