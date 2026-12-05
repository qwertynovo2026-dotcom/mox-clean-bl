"""Server-side custom objection inspector with Budget Guard and 95% confidence gate."""

from datetime import datetime, timedelta, timezone
import hashlib
import json
import re
from typing import Any

import httpx

from app.budget_guard import check_budget, estimate_cost_usd, estimate_tokens
from app.config import Settings
from app.facts_kb import build_facts_prompt_block, match_facts_deterministically
from app.storage import Storage

SYSTEM_PROMPT_TEMPLATE = """Ты — проверяющий инспекторский модуль на сайте-коносаменте кандидата Геннадия Шендеровского для студии MOX.
Отвечай на возражение или вопрос рекрутера ТОЛЬКО на основе приведённых ниже проверенных фактов.

Жёсткие правила:
1. Ничего не выдумывай, не приукрашивай и не приписывай опыт, которого нет в фактах.
2. Отвечай кратко, по-деловому на русском языке (2-4 предложения).
3. Оцени свою уверенность (confidence от 0.0 до 1.0), что ответ полностью опирается на факты ниже.
   Если вопрос требует данных, которых нет в фактах (например: знание редкого фреймворка, личные предпочтения, тестовые сроки, детали, которых нет в базе), ставь confidence ниже 0.90 и прямо напиши, что это нужно обсудить на созвоне.
4. Верни СТРОГО валидный JSON без markdown-обёрток вида:
   {"answer": "...", "confidence": 0.96, "matched_facts": ["F1_..."]}

ПРОВЕРЕННЫЕ ФАКТЫ:
{facts}
"""

JSON_BLOCK_RE = re.compile(r"\{.*\}", re.DOTALL)


def hash_ip(ip: str) -> str:
    return hashlib.sha256(ip.encode("utf-8")).hexdigest()[:16]


def _extract_json_payload(raw_text: str) -> dict[str, Any]:
    match = JSON_BLOCK_RE.search(raw_text.strip())
    if not match:
        raise ValueError("LLM response did not contain JSON object")
    data = json.loads(match.group(0))
    if not isinstance(data, dict) or "answer" not in data or "confidence" not in data:
        raise ValueError("LLM JSON missing required fields")
    return data


async def _call_llm_api(settings: Settings, question: str) -> tuple[str, float, list[str], int, int]:
    system_prompt = SYSTEM_PROMPT_TEMPLATE.format(facts=build_facts_prompt_block())
    headers = {
        "Authorization": f"Bearer {settings.llm_api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": settings.llm_model,
        "temperature": 0.1,
        "max_tokens": 350,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": question},
        ],
    }

    url = f"{settings.llm_base_url}/chat/completions"
    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.post(url, headers=headers, json=payload)
        response.raise_for_status()
        body = response.json()

    content = body["choices"][0]["message"]["content"]
    parsed = _extract_json_payload(content)
    usage = body.get("usage") or {}
    in_tokens = int(usage.get("prompt_tokens") or estimate_tokens(system_prompt + question))
    out_tokens = int(usage.get("completion_tokens") or estimate_tokens(content))
    confidence = max(0.0, min(1.0, float(parsed["confidence"])))
    matched = parsed.get("matched_facts") or []
    return str(parsed["answer"]).strip(), confidence, [str(x) for x in matched], in_tokens, out_tokens


async def inspect_custom_objection(
    *,
    settings: Settings,
    storage: Storage,
    question: str,
    client_ip: str,
) -> dict[str, Any]:
    """Evaluate a custom inspector objection with rate limits, Budget Guard, and 95% confidence gate."""
    ip_h = hash_ip(client_ip)

    # 1. Per-IP hourly anti-spam guard
    one_hour_ago = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
    recent_calls = storage.count_recent_ip_calls(ip_h, one_hour_ago)
    if recent_calls >= settings.ip_hourly_limit:
        budget_snap = check_budget(settings, storage)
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

    # 2. Budget Guard / Kill Switch check
    budget_before = check_budget(settings, storage)
    if not budget_before.allowed:
        return {
            "status": "demurrage",
            "stamp": "ДЕМЕРЕДЖ",
            "stamp_sub": "лимит токенов на сегодня исчерпан · kill switch сработал · приходите завтра или звоните",
            "answer": f"Сработал предохранитель бюджета: {budget_before.reason}",
            "confidence": 0.0,
            "matched_facts": [],
            "tokens_used": 0,
            "cost_usd": 0.0,
            "mode": "budget_guard",
            "budget": budget_before.to_dict(),
        }

    # 3. Call LLM if API key is configured, otherwise deterministic facts-base fallback
    has_real_key = bool(settings.llm_api_key and settings.llm_api_key != "your_api_key_here")
    mode = "llm"
    model_used = settings.llm_model

    if has_real_key:
        try:
            answer, confidence, matched_facts, in_tok, out_tok = await _call_llm_api(settings, question)
        except Exception:
            answer, confidence, matched_facts = match_facts_deterministically(question)
            in_tok = estimate_tokens(question)
            out_tok = estimate_tokens(answer)
            mode = "facts_guard_fallback"
            model_used = "local-facts-guard"
    else:
        answer, confidence, matched_facts = match_facts_deterministically(question)
        in_tok = estimate_tokens(question)
        out_tok = estimate_tokens(answer)
        mode = "facts_guard_fallback"
        model_used = "local-facts-guard"

    cost_usd = estimate_cost_usd(model_used, in_tok, out_tok)
    total_tokens = in_tok + out_tok

    # 4. Enforce 95% confidence gate (Human-in-the-Loop)
    if confidence >= settings.confidence_threshold:
        status = "cleared"
        stamp = "ФРАХТ ОПЛАЧЕН"
        stamp_sub = f"FREIGHT PREPAID · {total_tokens} токенов · ${cost_usd:.5f}"
    else:
        status = "needs_call"
        stamp = "ПОДЛЕЖИТ ОБСУЖДЕНИЮ НА СОЗВОНЕ"
        stamp_sub = f"subject to call · уверенность {int(round(confidence * 100))}% (ниже 95%)"
        if has_real_key:
            answer = (
                f"Уверенность ответа по базе фактов ниже порога 95% ({int(round(confidence * 100))}%). "
                "Чтобы не выдумывать, выношу этот пункт на созвон. Предварительно: " + answer
            )

    storage.log_llm_call(
        ip_hash=ip_h,
        model=model_used,
        mode=mode,
        input_tokens=in_tok,
        output_tokens=out_tok,
        cost_usd=cost_usd,
        confidence=confidence,
        status=status,
    )

    budget_after = check_budget(settings, storage)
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
        "budget": budget_after.to_dict(),
    }
