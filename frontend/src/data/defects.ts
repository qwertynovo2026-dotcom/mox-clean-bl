import type { DefectRound } from '../types/inspection';

export const DEFECT_ROUNDS: DefectRound[] = [
  {
    id: 'def-1-frontend-key',
    index: 1,
    sourceTag: 'Фронтенд · Безопасность клиента',
    title: '«Ключи от склада в кабине»',
    context: 'Вызов LLM прямо из React без серверного прокси. Нажмите на дефектную строку:',
    codeLines: [
      { num: 1, code: 'const k = import.meta.env.VITE_LLM_KEY;' },
      { num: 2, code: '' },
      { num: 3, code: 'export async function ask(q: string) {' },
      { num: 4, code: '  const r = await fetch(LLM_URL, {' },
      { num: 5, code: '    method: "POST",' },
      { num: 6, code: '    headers: { "X-Api-Key": k },' },
      { num: 7, code: '    body: JSON.stringify({ q }),' },
      { num: 8, code: '  });' },
      { num: 9, code: '  return r.json();' },
      { num: 10, code: '}' },
    ],
    defectLine: 1,
    aiTrapReason:
      'Строка 1: Vite вшивает всё с префиксом VITE_ в публичный JS-бандл, поэтому ключ виден любому в DevTools → Sources.',
    controlFix:
      'Браузер обращается к своему /api/inspect/custom, а ключ хранится только в .env на сервере.',
  },
  {
    id: 'def-2-sql-injection',
    index: 2,
    sourceTag: 'FastAPI · Ставки перевозчиков',
    title: '«Накладная, вписанная от руки»',
    context: 'Поиск ставок по коду порта из query-параметра. Нажмите на дефектную строку:',
    codeLines: [
      { num: 1, code: '@app.get("/bids")' },
      { num: 2, code: 'def bids(port: str, db=Depends(get_db)):' },
      { num: 3, code: '    sql = (' },
      { num: 4, code: '        "SELECT * FROM bids "' },
      { num: 5, code: '        f"WHERE port = \'{port}\'"' },
      { num: 6, code: '    )' },
      { num: 7, code: '    rows = db.execute(sql).fetchall()' },
      { num: 8, code: '    return [dict(r) for r in rows]' },
    ],
    defectLine: 5,
    aiTrapReason:
      "Строка 5: при port = ' OR '1'='1 запрос отдаёт все ставки и закрытые тарифы из базы.",
    controlFix:
      'Использовать параметризованный запрос: WHERE port = ? и db.execute(sql, (port,)).',
  },
  {
    id: 'def-3-webhook-sig',
    index: 3,
    sourceTag: 'Продакшн-кейс · Вебхук оплаты',
    title: '«Пломба есть, номер не сверили»',
    context: 'Приём вебхука платёжной системы или CRM. Нажмите на дефектную строку:',
    codeLines: [
      { num: 1, code: '@app.post("/webhook/payment")' },
      { num: 2, code: 'async def payment(req: Request):' },
      { num: 3, code: '    sig = req.headers.get("X-Signature")' },
      { num: 4, code: '    body = await req.json()' },
      { num: 5, code: '    if sig and body["paid"] is True:' },
      { num: 6, code: '        await mark_paid(body["order_id"])' },
      { num: 7, code: '    return {"ok": True}' },
    ],
    defectLine: 5,
    aiTrapReason:
      'Строка 5: код проверяет только то, что заголовок sig не пустой, но не сверяет подпись — подойдёт любая строка из curl.',
    controlFix:
      'Вычислить HMAC-SHA256 от сырого тела await req.body() с секретом и сравнить через hmac.compare_digest.',
  },
  {
    id: 'def-4-idempotency',
    index: 4,
    sourceTag: 'Продакшн-кейс · Надёжность платежей',
    title: '«Двойной коносамент»',
    context: 'Списание с автоматическими повторами при таймауте. Нажмите на дефектную строку:',
    codeLines: [
      { num: 1, code: 'async def charge(oid: str, sum_: int):' },
      { num: 2, code: '    for i in range(3):' },
      { num: 3, code: '        try:' },
      { num: 4, code: '            return await psp.charge(' },
      { num: 5, code: '                amount=sum_,' },
      { num: 6, code: '                idem_key=str(uuid4()),' },
      { num: 7, code: '            )' },
      { num: 8, code: '        except httpx.TimeoutException:' },
      { num: 9, code: '            await asyncio.sleep(2 ** i)' },
    ],
    defectLine: 6,
    aiTrapReason:
      'Строка 6: ключ идемпотентности генерируется заново на каждой попытке. Если платёж прошёл, а ответ не дошёл из-за таймаута, повтор спишет деньги второй раз.',
    controlFix:
      'Вычислить один детерминированный ключ до цикла: f"charge:{oid}".',
  },
  {
    id: 'def-5-budget-fail-open',
    index: 5,
    sourceTag: 'Budget Guard · Дневной лимит AI',
    title: '«Аварийный клапан, который не закрывается»',
    context: 'Защита от перерасхода токенов (связана со штампом ДЕМЕРЕДЖ). Нажмите на дефектную строку:',
    codeLines: [
      { num: 1, code: 'def guard(cost: float) -> None:' },
      { num: 2, code: '    try:' },
      { num: 3, code: '        spent = db.execute(' },
      { num: 4, code: '            "SELECT SUM(cost) FROM usage "' },
      { num: 5, code: '            "WHERE day = date(\'now\')"' },
      { num: 6, code: '        ).fetchone()[0] or 0' },
      { num: 7, code: '        if spent + cost > DAILY_LIMIT:' },
      { num: 8, code: '            raise BudgetExceeded()' },
      { num: 9, code: '    except Exception:' },
      { num: 10, code: '        log.warning("guard check failed")' },
    ],
    defectLine: 9,
    aiTrapReason:
      'Строка 9: except Exception перехватывает сам BudgetExceeded, поэтому лимит не срабатывает никогда. А при падении БД проверка молча пропускает запрос (fail-open).',
    controlFix:
      'Ловить только sqlite3.Error с блокировкой (fail-closed) и штампом ДЕМЕРЕДЖ, а BudgetExceeded пропускать наверх.',
    demurrageLink: true,
  },
  {
    id: 'def-6-real-repo-bug',
    index: 6,
    sourceTag: 'mox-clean-bl · Реальный P0-баг этого проекта',
    title: '«Зелёные тесты, сломанный прод»',
    context: '7 из 7 тестов с пустым ключом проходили, а вызов LLM падал в fallback. Нажмите на дефектную строку:',
    codeLines: [
      { num: 1, code: 'PROMPT = (' },
      { num: 2, code: '  \'Верни {"answer": "...", "conf": 0.96}\'' },
      { num: 3, code: '  \' Факты: {facts}\'' },
      { num: 4, code: ')' },
      { num: 5, code: 'msg = PROMPT.format(facts=kb)' },
      { num: 6, code: '# 7/7 тестов с пустым ключом прошли!' },
    ],
    defectLine: 5,
    altDefectLines: [2],
    aiTrapReason:
      'Строки 2 и 5: скобки JSON-примера не экранированы, поэтому .format(facts=kb) бросает KeyError(\'"answer"\') до запроса в LLM, а общий except Exception скрывал падение за локальным fallback.',
    controlFix:
      'Подставлять факты через PROMPT.replace("{facts}", kb) и покрывать ветку с ключом через httpx.MockTransport.',
  },
];
