"""FastAPI entrypoint for the Clean Bill of Lading backend."""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.budget_guard import check_budget
from app.config import Settings, load_settings
from app.inspector_ai import inspect_custom_objection
from app.storage import Storage


class CustomInspectRequest(BaseModel):
    question: str = Field(..., min_length=5, max_length=500, description="Возражение или вопрос инспектора")


class TelemetryEventRequest(BaseModel):
    session_id: str = Field(..., min_length=4, max_length=64)
    event_type: str = Field(..., pattern=r"^(clause_inspected|defects_completed|bl_issued)$")
    clause_id: str | None = Field(default=None, max_length=32)
    score: int | None = Field(default=None, ge=0, le=20)
    max_score: int | None = Field(default=None, ge=1, le=20)
    verdict: str | None = Field(default=None, max_length=64)


def create_app(custom_settings: Settings | None = None) -> FastAPI:
    settings = custom_settings or load_settings()
    storage = Storage(settings.db_path)

    app = FastAPI(
        title="Clean Bill of Lading API",
        version="1.0.0",
        docs_url="/api/docs",
        openapi_url="/api/openapi.json",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )

    app.state.settings = settings
    app.state.storage = storage

    @app.get("/api/health")
    def health() -> dict:
        budget = check_budget(app.state.settings, app.state.storage)
        return {
            "ok": True,
            "service": "clean-bill-of-lading",
            "container_no": "MOXU 202612 0",
            "demurrage_active": budget.demurrage_active,
        }

    @app.get("/api/budget")
    def get_budget() -> dict:
        return check_budget(app.state.settings, app.state.storage).to_dict()

    @app.post("/api/inspect/custom")
    async def inspect_custom(payload: CustomInspectRequest, request: Request) -> dict:
        client_ip = request.client.host if request.client else "127.0.0.1"
        return await inspect_custom_objection(
            settings=app.state.settings,
            storage=app.state.storage,
            question=payload.question.strip(),
            client_ip=client_ip,
        )

    @app.post("/api/telemetry/event")
    def post_telemetry(payload: TelemetryEventRequest) -> dict:
        app.state.storage.record_event(
            session_id=payload.session_id,
            event_type=payload.event_type,
            clause_id=payload.clause_id,
            score=payload.score,
            max_score=payload.max_score,
            verdict=payload.verdict,
        )
        return {"ok": True}

    @app.get("/api/stats")
    def get_stats() -> dict:
        return app.state.storage.get_stats()

    return app


app = create_app()
