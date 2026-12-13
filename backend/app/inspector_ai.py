"""Server-side custom objection inspector with atomic Budget Guard and 95% confidence gate."""

import asyncio
from datetime import datetime, timedelta, timezone
import hashlib
import json
import math
import re
from typing import Any

import httpx

from app.budget_guard import (
    BudgetSnapshot,
    check_budget,
    estimate_cost_usd,
    estimate_reserve_cost_usd,
    estimate_tokens,
    estimate_upper_bound_input_tokens,
    evaluate_budget_snapshot,
    is_known_paid_model,
)
from app.config import Settings
from app.facts_kb import (
    VALID_FACT_IDS,
    build_facts_prompt_block,
    compose_verified_answer,
    is_grounded_llm_answer,
    is_question_covered_by_facts,
    match_facts_deterministically,
)
from app.storage import Storage

SYSTEM_PROMPT_TEMPLATE = """Ты — проверяющий инспекторский модуль ИДК на сайте-портфолио «Чистый коносамент» AI-first разработчика Геннадия Шендеровского.
Отвечай на возражение или вопрос рекрутера/клиента ТОЛЬКО на основе приведённых ниже проверенных фактов.

Жёсткие правила:
1. Ничего не выдумывай, не добавляй чужих брендов, технологий, возрастов, сумм, сроков и новых чисел, которых нет в фактах ниже.
2. Если вопрос покрывается фактами, ответь кратко и по-деловому на русском языке (2-4 предложения) ровно по сути заданного вопроса — без копирования лишних абзацев.
3. Оцени уверенность (confidence от 0.0 до 1.0), что ответ полностью опирается на факты ниже.
   Если в фактах нет запрошенных данных (например: редкий фреймворк, пиковый RPS/нагрузочные замеры, зарплата, сроки, детали вне базы), ставь confidence ниже 0.90 и в поле answer кратко назови, каких именно сведений нет в базе фактов и что этот пункт выносится на созвон.
4. Верни СТРОГО валидный JSON без markdown-обёрток вида:
   {"answer": "...", "confidence": 0.96, "matched_facts": ["F1_EXPERIENCE_HONESTY"]}

ПРОВЕРЕННЫЕ ФАКТЫ:
{facts}
"""

FENCE_RE = re.compile(r"^\s*```(?:json)?\s*(.*?)\s*```\s*$", re.DOTALL | re.IGNORECASE)
MAX_OUTPUT_TOKENS = 350


def hash_ip(ip: str) -> str:
    return hashlib.sha256(ip.encode("utf-8")).hexdigest()[:16]


def _extract_json_payload(raw_text: str) -> tuple[str, float, list[str]]:
    cleaned = raw_text.strip()
    fence_match = FENCE_RE.match(cleaned)
    if fence_match:
        cleaned = fence_match.group(1).strip()

    data = json.loads(cleaned)
    if not isinstance(data, dict):
        raise ValueError("LLM JSON payload must be an object")

    raw_answer = data.get("answer")
    if not isinstance(raw_answer, str) or not raw_answer.strip():
        raise ValueError("LLM JSON missing non-empty 'answer'")

    raw_conf = data.get("confidence")
    if isinstance(raw_conf, bool) or not isinstance(raw_conf, (int, float)):
        raise ValueError("LLM JSON 'confidence' must be numeric")
    confidence = float(raw_conf)
    if not math.isfinite(confidence) or confidence < 0.0 or confidence > 1.0:
        raise ValueError("LLM JSON 'confidence' out of [0.0, 1.0]")

    raw_matched = data.get("matched_facts")
    if raw_matched is None:
        matched_list: list[str] = []
    elif isinstance(raw_matched, list) and all(isinstance(item, str) for item in raw_matched):
        matched_list = [item.strip() for item in raw_matched if item.strip()]
    else:
        raise ValueError("LLM JSON 'matched_facts' must be a list of strings")

    return raw_answer.strip(), confidence, matched_list


def _build_system_prompt() -> str:
    return SYSTEM_PROMPT_TEMPLATE.replace("{facts}", build_facts_prompt_block())


async def _call_llm_api(
    settings: Settings,
    question: str,
    system_prompt: str,
    http_transport: httpx.AsyncBaseTransport | None = None,
) -> tuple[str, float, list[str], int, int]:
    headers = {
        "Authorization": f"Bearer {settings.llm_api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": settings.llm_model,
        "temperature": 0.1,
        "max_tokens": MAX_OUTPUT_TOKENS,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": question},
        ],
    }

    base_url = settings.llm_base_url.rstrip("/")
    url = base_url if base_url.endswith("/chat/completions") else f"{base_url}/chat/completions"
    client_kwargs: dict[str, Any] = {"timeout": 15.0}
    if http_transport is not None:
        client_kwargs["transport"] = http_transport

    async with httpx.AsyncClient(**client_kwargs) as client:
        response = await client.post(url, headers=headers, json=payload)
        response.raise_for_status()
        body = response.json()

    if not isinstance(body, dict):
        raise ValueError("LLM response body must be a JSON object")

    choices = body.get("choices")
    if not isinstance(choices, list) or not choices:
        raise ValueError("LLM response missing choices")
    first_choice = choices[0]
    if not isinstance(first_choice, dict):
        raise ValueError("LLM choice must be an object")
    message = first_choice.get("message")
    if not isinstance(message, dict):
        raise ValueError("LLM message must be an object")
    content = message.get("content")
    if not isinstance(content, str) or not content.strip():
        raise ValueError("LLM response missing message content")

    answer, confidence, matched_facts = _extract_json_payload(content)

    usage = body.get("usage")
    usage_dict = usage if isinstance(usage, dict) else {}
    raw_in = usage_dict.get("prompt_tokens")
    raw_out = usage_dict.get("completion_tokens")
    in_tokens = (
        int(raw_in)
        if isinstance(raw_in, int) and not isinstance(raw_in, bool) and raw_in >= 0
        else estimate_upper_bound_input_tokens(system_prompt, question)
    )
    out_tokens = (
        int(raw_out)
        if isinstance(raw_out, int) and not isinstance(raw_out, bool) and raw_out >= 0
        else MAX_OUTPUT_TOKENS
    )
    return answer, confidence, matched_facts, in_tokens, out_tokens


def _snapshot_from_usage(
    settings: Settings,
    usage: dict[str, float | int],
    *,
    pending_cost_usd: float = 0.0,
) -> BudgetSnapshot:
    return evaluate_budget_snapshot(
        settings,
        calls_today=int(usage["calls_today"]),
        tokens_today=int(usage["tokens_today"]),
        cost_today=float(usage["cost_today_usd"]),
        pending_cost_usd=pending_cost_usd,
    )


async def inspect_custom_objection(
    *,
    settings: Settings,
    storage: Storage,
    question: str,
    client_ip: str,
    http_transport: httpx.AsyncBaseTransport | None = None,
) -> dict[str, Any]:
    """Evaluate a custom inspector objection with atomic Budget Guard and 95% confidence gate."""
    ip_h = hash_ip(client_ip)
    one_hour_ago = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()

    has_real_key = bool(settings.llm_api_key and settings.llm_api_key != "your_api_key_here")
    if has_real_key and not is_known_paid_model(settings.llm_model):
        current_budget = await asyncio.to_thread(check_budget, settings, storage)
        snap = current_budget.to_dict()
        snap["allowed"] = False
        snap["demurrage_active"] = True
        snap["reason"] = f"Модель {settings.llm_model!r} отсутствует в таблице тарифов Budget Guard."
        return {
            "status": "demurrage",
            "stamp": "ДЕМЕРЕДЖ",
            "stamp_sub": "заблокирован платный вызов модели без утверждённого тарифа",
            "answer": snap["reason"],
            "confidence": 0.0,
            "matched_facts": [],
            "tokens_used": 0,
            "cost_usd": 0.0,
            "mode": "budget_guard",
            "budget": snap,
        }

    system_prompt = _build_system_prompt() if has_real_key else ""
    reserve_in_tokens = (
        estimate_upper_bound_input_tokens(system_prompt, question)
        if has_real_key
        else estimate_tokens(question)
    )
    reserve_out_tokens = MAX_OUTPUT_TOKENS if has_real_key else 0
    reserve_model = settings.llm_model if has_real_key else "local-facts-guard"
    reserve_mode = "llm" if has_real_key else "facts_guard_fallback"
    reserve_cost = (
        estimate_reserve_cost_usd(settings.llm_model, reserve_in_tokens, MAX_OUTPUT_TOKENS)
        if has_real_key
        else 0.0
    )

    gate_status, reserved_row_id, usage_snapshot = await asyncio.to_thread(
        storage.reserve_llm_call,
        ip_hash=ip_h,
        since_iso=one_hour_ago,
        ip_hourly_limit=settings.ip_hourly_limit,
        daily_max_calls=settings.daily_max_calls,
        daily_budget_usd=settings.daily_budget_usd,
        kill_switch=settings.kill_switch,
        model=reserve_model,
        mode=reserve_mode,
        reserve_input_tokens=reserve_in_tokens,
        reserve_output_tokens=reserve_out_tokens,
        reserve_cost_usd=reserve_cost,
    )

    if gate_status == "rate_limited":
        budget_snap = _snapshot_from_usage(settings, usage_snapshot)
        return {
            "status": "rate_limited",
            "stamp": "ДЕМЕРЕДЖ",
            "stamp_sub": f"сработало ограничение частоты запросов ({settings.ip_hourly_limit}/час)",
            "answer": "Слишком много запросов с одного адреса за последний час. Попробуйте позже или свяжитесь напрямую.",
            "confidence": 0.0,
            "matched_facts": [],
            "tokens_used": 0,
            "cost_usd": 0.0,
            "mode": "rate_limit_guard",
            "budget": budget_snap.to_dict(),
        }

    if gate_status == "demurrage" or reserved_row_id is None:
        budget_snap = _snapshot_from_usage(settings, usage_snapshot, pending_cost_usd=reserve_cost)
        return {
            "status": "demurrage",
            "stamp": "ДЕМЕРЕДЖ",
            "stamp_sub": "лимит токенов на сегодня исчерпан · kill switch сработал · приходите завтра или звоните",
            "answer": f"Сработал предохранитель бюджета: {budget_snap.reason}",
            "confidence": 0.0,
            "matched_facts": [],
            "tokens_used": 0,
            "cost_usd": 0.0,
            "mode": "budget_guard",
            "budget": budget_snap.to_dict(),
        }

    if has_real_key:
        try:
            raw_answer, raw_confidence, raw_matched, in_tok, out_tok = await _call_llm_api(
                settings,
                question,
                system_prompt,
                http_transport=http_transport,
            )
            valid_matched = [fid for fid in raw_matched if fid in VALID_FACT_IDS]
            has_unknown_fact = any(fid not in VALID_FACT_IDS for fid in raw_matched)
            mode = "llm"
            model_used = settings.llm_model
            cost_usd = estimate_cost_usd(model_used, in_tok, out_tok)

            if (
                raw_confidence >= settings.confidence_threshold
                and valid_matched
                and not has_unknown_fact
                and is_question_covered_by_facts(question)
            ):
                confidence = raw_confidence
                matched_facts = valid_matched
                if is_grounded_llm_answer(raw_answer, valid_matched, question, is_cleared=True):
                    answer = raw_answer.strip()
                else:
                    # Guard against ungrounded numbers/brands or prompt injection in LLM output.
                    answer = compose_verified_answer(valid_matched)
            else:
                confidence = min(raw_confidence, 0.85)
                matched_facts = valid_matched
                if is_grounded_llm_answer(raw_answer, valid_matched, question, is_cleared=False):
                    answer = raw_answer.strip()
                else:
                    answer = (
                        "Уверенность ответа по зафиксированной базе фактов ниже порога 95% или вопрос "
                        "требует уточнений за рамками коносамента. Чтобы не выдумывать, выношу этот пункт на созвон."
                    )
        except (httpx.HTTPError, json.JSONDecodeError, ValueError, KeyError, TypeError, AttributeError):
            in_tok = reserve_in_tokens
            out_tok = reserve_out_tokens
            cost_usd = reserve_cost
            mode = "llm_error_fallback"
            model_used = settings.llm_model
            confidence = 0.0
            matched_facts = []
            answer = (
                "Внешний AI-провайдер временно недоступен или вернул некорректный формат ответа. "
                "Чтобы не додумывать, выношу этот вопрос на созвон."
            )
    else:
        answer, confidence, matched_facts = match_facts_deterministically(question)
        in_tok = estimate_tokens(question)
        out_tok = estimate_tokens(answer)
        cost_usd = 0.0
        mode = "facts_guard_fallback"
        model_used = "local-facts-guard"

    total_tokens = in_tok + out_tok

    if confidence >= settings.confidence_threshold and matched_facts:
        status = "cleared"
        stamp = "ФРАХТ ОПЛАЧЕН"
        stamp_sub = f"FREIGHT PREPAID · {total_tokens} токенов · ${cost_usd:.5f}"
    else:
        status = "needs_call"
        stamp = "ПОДЛЕЖИТ ОБСУЖДЕНИЮ НА СОЗВОНЕ"
        stamp_sub = f"subject to call · уверенность {int(round(confidence * 100))}% (ниже 95%)"

    await asyncio.to_thread(
        storage.finalize_llm_call,
        reserved_row_id,
        model=model_used,
        mode=mode,
        input_tokens=in_tok,
        output_tokens=out_tok,
        cost_usd=cost_usd,
        confidence=confidence,
        status=status,
    )

    budget_after = await asyncio.to_thread(check_budget, settings, storage)
    return {
        "status": status,
        "stamp": stamp,
        "stamp_sub": stamp_sub,
        "answer": answer,
        "confidence": round(confidence, 3),
        "matched_facts": matched_facts,
        "tokens_used": total_tokens,
        "cost_usd": cost_usd,
        "mode": mode,
        "model": model_used,
        "budget": budget_after.to_dict(),
    }
