# AI_WORKLOG.md — Журнал разработки проекта «Чистый коносамент»

Фактический журнал работы над тестовым заданием для MOX Creative Studio (`AI-first Developer`).  
Фиксируем только реальные этапы, время, промпты, ошибки AI, ручные правки и способы проверки — строго по этому приложению.

---

## Сводка этапов

| Этап | Дата | Время | Модели и инструменты | Статус |
|---|---|---|---|---|
| 0. Концепция, макет и выбор стека | 04.12.2026 | ~2 ч | Antigravity, Gemini, Claude Opus | Завершён |
| 1. Репозиторий, правила и архитектура | 04.12.2026 | ~0.5 ч | Antigravity | Завершён |
| 2. Backend FastAPI + SQLite + тесты | 04.12.2026 | ~1 ч | Antigravity, Python 3.12, pytest | Завершён |
| 3. Frontend (`React + TS`) и интеграция | 04.12.2026 | ~0.5 ч | Antigravity, React 19, Vite, Nginx | Завершён |
| 4. Деплой на VPS, аудит и тесты с телефона | — | — | — | В планах |

*Токены:* на этапе текстового брейншторма в разных чатах единый подсчёт не вёлся; на этапе работы с кодом объём вызовов и стоимость фиксируются в SQLite-журнале `Budget Guard`.

---

## Этап 0. Концепция и архитектура (04.12.2026, ~2 ч)

- **Ключевые промпты:** разбор скрытых фильтров ТЗ MOX; поиск нешаблонной концепции под реальный профиль; проработка визуала бланка, 6 штампов и текстов без воды.
- **Роли:** AI предложил несколько механик («Адвокат дьявола», «Найди ошибку AI», «Чистый коносамент», детали бланка и штампов); человек отобрал метафору «Чистый коносамент», задал реальные факты биографии и жёстко ограничил объём под 5 дней.
- **Ошибки / слабые предложения AI и что изменили руками:**
  1. Отвергнуты типовые шаблоны LLM («терминал хакера», «RPG-резюме», «чат с AI-клоном»).
  2. Отвергнут визуальный граф на `@xyflow/react` (плохой UX на экране телефона `375px`, лишняя сложность).
  3. Предложенный Claude Opus облачный стек *Netlify AI Gateway + Drizzle* заменён на **Python (FastAPI) + SQLite + Docker** на собственном VPS (профильный стек и полный контроль над секретами).
  4. Сжат перегруженный скоуп: ядром оставили игру «Найди дефект» + живой запрос с `Budget Guard`, остальные проверки сделали компактными (прохождение за 2–4 минуты).
- **Проверка:** сверка архитектуры со всеми 8 пунктами обязательных требований ТЗ.

---

## Этап 1. Репозиторий и правила (04.12.2026, ~0.5 ч)

- **Что сделано:** инициализирован Git (`main`), настроены `.gitignore` и `.env.example`, описаны правила для агентов ([`.agent/AGENTS.md`](.agent/AGENTS.md)), архитектура и API-контракт ([`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)).
- **Деталь среды / ручная правка:** для контейнера `MOXU 202612` математически посчитана реальная контрольная цифра по стандарту ISO 6346 (`MOXU 202612 0`). Также на Windows `python` по PATH вёл в сторонний venv без `pip`, поэтому для проекта создано отдельное окружение на Python 3.12 (`backend/.venv`).

---

## Этап 2. Backend FastAPI + Budget Guard + база фактов (04.12.2026, ~1 ч)

- **Ключевые промпты:** сборка API по контракту из `ARCHITECTURE.md` с учётом токенов, `kill switch` («ДЕМЕРЕДЖ»), порога уверенности 95% и запретом на секреты во фронтенде.
- **Что сделано:**
  - [`backend/app/main.py`](backend/app/main.py) — 5 эндпоинтов (`/api/health`, `/api/budget`, `/api/inspect/custom`, `/api/telemetry/event`, `/api/stats`) и [`Dockerfile`](backend/Dockerfile).
  - [`backend/app/budget_guard.py`](backend/app/budget_guard.py) — подсчёт токенов/стоимости, дневные лимиты и `kill switch`.
  - [`backend/app/facts_kb.py`](backend/app/facts_kb.py) и [`backend/app/inspector_ai.py`](backend/app/inspector_ai.py) — база фактов + вызов LLM по ключу из `.env` + fallback при отсутствии ключа + эскалация в `ПОДЛЕЖИТ ОБСУЖДЕНИЮ НА СОЗВОНЕ` при уверенности `< 0.95`.
  - [`backend/app/storage.py`](backend/app/storage.py) — SQLite-лог вызовов, rate limit по IP и статистика прохождения.
- **Проверка:** написан [`backend/tests/test_api.py`](backend/tests/test_api.py), прогнан `pytest` — **7 из 7 тестов пройдены за 1.82 с** (здоровье API, порог 95%, срабатывание `ДЕМЕРЕДЖ` по лимиту и `kill switch`, статистика, валидация, отсутствие утечек секретов).

---

## Этап 3. Frontend (`React 19 + TS + Vite`) и Docker Compose (04.12.2026, ~0.5 ч)

- **Ключевые промпты:** сборка морского бланка «Чистый коносамент» (`#F2EBDD`, `IBM Plex Mono`), 6 динамических штампов, 5 интерактивных оговорок, игры «Найди дефект груза», «Судового журнала», «Грузового манифеста», 3 оригиналов (`1/3–3/3`) и `docker-compose.yml`.
- **Что сделано:**
  - Каркас и стили бланка: [`frontend/src/styles/maritime.css`](frontend/src/styles/maritime.css), [`frontend/src/components/BillHeader.tsx`](frontend/src/components/BillHeader.tsx) (гильош-рамка, флаги `M-O-X`, контейнер `MOXU 202612 0`), [`frontend/src/components/TerminalHeader.tsx`](frontend/src/components/TerminalHeader.tsx) (липкий `Budget Guard`) и [`frontend/src/components/StampBadge.tsx`](frontend/src/components/StampBadge.tsx).
  - Интерактив 5 оговорок: [`frontend/src/features/clauses/Clause1Production.tsx`](frontend/src/features/clauses/Clause1Production.tsx) .. [`Clause5CustomAI.tsx`](frontend/src/features/clauses/Clause5CustomAI.tsx), 6 раундов игры дефектов в [`frontend/src/data/defects.ts`](frontend/src/data/defects.ts), а также разделы `ShipLogView`, `CargoManifestView` и `CertificateView`.
  - Контейнеризация: [`frontend/Dockerfile`](frontend/Dockerfile), [`frontend/nginx.conf`](frontend/nginx.conf) (прокси `/api/` на `backend:8000`) и [`docker-compose.yml`](docker-compose.yml).
- **Реальные ошибки и правки после прогона:**
  1. На первом `tsc -b` отсутствовал `vite-env.d.ts` — добавлен [`frontend/src/vite-env.d.ts`](frontend/src/vite-env.d.ts).
  2. При живой браузерной проверке вскрылись 4 дефекта UX: конфликт специфичности `.nav-tab:hover` и `.nav-tab--active` (тёмный текст на тёмном фоне при наведении на активную вкладку), опечатка в штампе «СОДЕРЖИМОЕ СООТВЕТСТВУЕТ», сброс прогресса игры дефектов при переключении вкладок (состояние поднято в `App.tsx`) и перенос `VITE_OPENAI_API_KEY` по середине слова на ширине `375px`. Все 4 пункта исправлены и повторно проверены.
  3. По замечанию автора из `facts_kb.py`, документации и UI полностью убраны упоминания действующего юр. лица и стороннего коммерческого бренда/домена (оставлена обезличенная продакшн-архитектура и B2B-кейс).
  4. По результатам кросс-сверки контента: в `backend/app/storage.py` включены `PRAGMA journal_mode = WAL` и `busy_timeout = 5000`; в Оговорке №2 внедрён 4-шаговый диалог брифа клиента; в Оговорке №3 выбор ответа переведён на клик прямо по строке кода (`<= 44` символов, добавлены кейсы `idempotency_key` и fail-open в `Budget Guard`); в `maritime.css` строки кода на `375px` переведены на однострочный рендер внутри контейнера без переносов с отступами.
  5. Добавлены полные реквизиты бланка B/L (`Notify Party`, `Port of Loading/Discharge`, `Description of Goods`, `Gross Weight`, `Freight payable at`), срываемая пломба контейнера (`SEAL № MOX-202612`), кликабельная навигация по флагам `M-O-X`, анимация удара штампов с `mix-blend-mode: multiply` и UTC-метками, красное зачёркивание снятых оговорок, волокна бумаги, водяной знак `ORIGINAL`, линия отрыва и SVG-подпись; в `CertificateView.tsx` добавлен `flexWrap: 'wrap'` в шапке карточек `ОРИГИНАЛ 1/3–3/3` после браузерной проверки на `1280×800`.
- **Проверка:** `npm run build` (`tsc -b && vite build`), `docker compose config -q`, `pytest` (`7 passed`), а также живой браузерный прогон на `1280×800` и `375×812` (0 консольных ошибок, 0 проваленных сетевых запросов, отсутствие горизонтального скролла на `375px`).
