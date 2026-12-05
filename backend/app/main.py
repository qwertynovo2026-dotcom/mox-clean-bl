"""FastAPI entrypoint for the Clean Bill of Lading backend."""

import asyncio
import ipaddress
import sqlite3
from typing import Annotated, Literal

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import httpx
from pydantic import BaseModel, Field, StringConstraints, model_validator

from app.budget_guard import check_budget
from app.config import Settings, load_settings
from app.inspector_ai import inspect_custom_objection
from app.storage import Storage


class CustomInspectRequest(BaseModel):
    question: Annotated[
        str,
        StringConstraints(strip_whitespace=True, min_length=5, max_length=500),
    ] = Field(..., description="Возражение или вопрос инспектора")


class TelemetryEventRequest(BaseModel):
    session_id: Annotated[str, StringConstraints(strip_whitespace=True, min_length=4, max_length=64)]
    event_type: Literal["clause_inspected", "defects_completed", "bl_issued"]
    clause_id: Literal["clause-1", "clause-2", "clause-3", "clause-4", "clause-5"] | None = None
    score: int | None = Field(default=None, ge=0, le=20)
    max_score: int | None = Field(default=None, ge=1, le=20)
    verdict: Literal["clean", "with_reservations"] | None = None

    @model_validator(mode="after")
    def validate_event_fields(self) -> "TelemetryEventRequest":
        if self.score is not None and self.max_score is not None and self.score > self.max_score:
            raise ValueError("score cannot exceed max_score")
        if self.event_type == "clause_inspected" and self.clause_id is None:
            raise ValueError("clause_id is required for clause_inspected")
        if self.event_type == "defects_completed" and (self.score is None or self.max_score is None):
            raise ValueError("score and max_score are required for defects_completed")
        if self.event_type == "bl_issued" and self.verdict is None:
            raise ValueError("verdict is required for bl_issued")
        return self


class BudgetResponse(BaseModel):
    allowed: bool
    kill_switch: bool
    demurrage_active: bool
    reason: str
    calls_today: int
    daily_max_calls: int
    tokens_today: int
    cost_today_usd: float
    daily_budget_usd: float


class HealthResponse(BaseModel):
    ok: bool
    service: str
    container_no: str
    demurrage_active: bool


class CustomInspectResponse(BaseModel):
    status: Literal["cleared", "needs_call", "demurrage", "rate_limited"]
    stamp: str
    stamp_sub: str
    answer: str
    confidence: float
    matched_facts: list[str]
    tokens_used: int
    cost_usd: float
    mode: str
    budget: BudgetResponse


class TelemetryResponse(BaseModel):
    ok: bool


class StatsResponse(BaseModel):
    total_inspections: int
    top_clause: str | None
    clause_counts: dict[str, int]
    defects_games_completed: int
    defects_avg_score: float
    custom_queries_total: int
    custom_escalated_to_call: int
    verdicts: dict[str, int]


TRUSTED_PROXY_NETS = (
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("::1/128"),
    ipaddress.ip_network("fc00::/7"),
)


def _is_trusted_proxy(peer_ip: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    return any(peer_ip in net for net in TRUSTED_PROXY_NETS)


def _extract_client_ip(request: Request) -> str:
    peer_host = request.client.host if request.client else "127.0.0.1"
    try:
        peer_ip = ipaddress.ip_address(peer_host)
    except ValueError:
        return peer_host

    # Trust X-Real-IP only when direct peer is loopback or private Docker/local proxy network.
    if _is_trusted_proxy(peer_ip):
        real_ip_header = request.headers.get("X-Real-IP", "").strip()
        if real_ip_header:
            try:
                return str(ipaddress.ip_address(real_ip_header))
            except ValueError:
                pass
    return str(peer_ip)


def create_app(
    custom_settings: Settings | None = None,
    http_transport: httpx.AsyncBaseTransport | None = None,
) -> FastAPI:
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
    app.state.http_transport = http_transport

    @app.exception_handler(sqlite3.Error)
    async def handle_sqlite_error(_request: Request, _exc: sqlite3.Error) -> JSONResponse:
        return JSONResponse(
            status_code=503,
            content={"detail": "Хранилище временно недоступно. Повторите запрос позже."},
        )

    @app.get("/api/health", response_model=HealthResponse)
    async def health() -> dict:
        budget = await asyncio.to_thread(check_budget, app.state.settings, app.state.storage)
        return {
            "ok": True,
            "service": "clean-bill-of-lading",
            "container_no": "MOXU 202612 0",
            "demurrage_active": budget.demurrage_active,
        }

    @app.get("/api/budget", response_model=BudgetResponse)
    async def get_budget() -> dict:
        budget = await asyncio.to_thread(check_budget, app.state.settings, app.state.storage)
        return budget.to_dict()

    @app.post("/api/inspect/custom", response_model=CustomInspectResponse)
    async def inspect_custom(payload: CustomInspectRequest, request: Request) -> dict:
        client_ip = _extract_client_ip(request)
        return await inspect_custom_objection(
            settings=app.state.settings,
            storage=app.state.storage,
            question=payload.question,
            client_ip=client_ip,
            http_transport=app.state.http_transport,
        )

    @app.post("/api/telemetry/event", response_model=TelemetryResponse)
    async def post_telemetry(payload: TelemetryEventRequest) -> dict:
        await asyncio.to_thread(
            app.state.storage.record_event,
            session_id=payload.session_id,
            event_type=payload.event_type,
            clause_id=payload.clause_id,
            score=payload.score,
            max_score=payload.max_score,
            verdict=payload.verdict,
        )
        return {"ok": True}

    @app.get("/api/stats", response_model=StatsResponse)
    async def get_stats() -> dict:
        return await asyncio.to_thread(app.state.storage.get_stats)

    return app


app = create_app()
